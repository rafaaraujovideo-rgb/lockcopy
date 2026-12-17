import { toast } from "sonner";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";
import { useWorkspace } from "@/lib/workspace";
import { useSession } from "@/lib/session";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { friendlyError } from "@/lib/lockcopy";
import { changeTeamRole, getTeamState, inviteMember, resendInvite } from "@/lib/team.functions";
import { canManagePerson, canManageTeam, inviteCanResend, pendingSeats } from "@/lib/team";
import { Btn, Card, inputClass } from "@/components/ui-bits";

export const Route = createFileRoute("/app/team")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Team — Lockcopy" },
    { name: "description", content: "Invite colleagues and manage access to your agency workspace." },
    { property: "og:title", content: "Team — Lockcopy" },
    { property: "og:description", content: "Manage your agency team and pending invitations." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Team,
});

type Confirm = { kind: "member" | "invite" | "role"; id: string; email: string; role?: "member" | "admin" };

function Team() {
  const ws = useWorkspace();
  const qc = useQueryClient();
  const { session } = useSession();
  const org = ws.data?.org;
  const myId = session?.user.id;
  const actor = ws.data?.role;
  const limit = ws.data?.limits?.users_limit ?? 1;
  const manager = canManageTeam(actor);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [notice, setNotice] = useState("");
  const readTeam = useServerFn(getTeamState);
  const send = useServerFn(inviteMember);
  const resend = useServerFn(resendInvite);
  const changeRole = useServerFn(changeTeamRole);
  const team = useQuery({ queryKey: ["team", org?.id, myId], enabled: !!org && !!myId, queryFn: () => readTeam({ data: { orgId: org!.id } }) });
  const refresh = () => Promise.all(["team", "seats", "workspace", "requests", "request"].map((key) => qc.invalidateQueries({ queryKey: [key] })));
  const mutation = useMutation({
    mutationFn: async (action: { kind: "send" | "resend" | "confirm"; id?: string }) => {
      if (!org) throw new Error("Agency unavailable.");
      setNotice("");
      if (action.kind === "send" || action.kind === "resend") {
        const result = action.kind === "send"
          ? await send({ data: { orgId: org.id, email, role: actor === "owner" ? role : "member" } })
          : await resend({ data: { orgId: org.id, inviteId: action.id! } });
        if (action.kind === "send") setEmail("");
        if (result.emailed) {
          setNotice(action.kind === "send" ? "Invite sent." : "Invite resent. The link is valid for another 14 days.");
          toast.success(action.kind === "send" ? "Invite sent" : "Invite resent");
        } else {
          setNotice(`Invite saved, but the email could not be sent. Use Copy link to share it directly: ${result.link}`);
          toast.error("Email not sent. Use Copy link.");
        }
      } else if (confirm) {
        if (confirm.kind === "role") {
          await changeRole({ data: { orgId: org.id, userId: confirm.id, role: confirm.role! } });
        } else {
          const sb = getSupabase() as unknown as { from: (t: string) => any };
          const result = confirm.kind === "member"
            ? await sb.from("org_members").delete().eq("org_id", org.id).eq("user_id", confirm.id).select("id")
            : await sb.from("org_invites").delete().eq("org_id", org.id).eq("id", confirm.id).select("id");
          if (result.error) throw new Error(result.error.message);
          if (!result.data?.length) throw new Error("Nothing changed. Your access may have changed; refresh and try again.");
        }
        toast.success(confirm.kind === "role" ? "Role updated" : confirm.kind === "member" ? "Member removed" : "Invite revoked");
        setConfirm(null);
      }
    },
    onSuccess: refresh,
    onError: (error) => { toast.error(friendlyError(error)); void refresh(); },
  });
  if (!org) return null;
  const members = team.data?.members ?? [];
  const invites = team.data?.invites ?? [];
  const pending = pendingSeats(invites);
  const used = team.data?.seatsUsed ?? members.length + pending;
  const full = used >= limit;
  const enabled = team.data?.available === true;
  const initials = (value: string) => value.split("@")[0]?.split(/[._-]/).filter(Boolean).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("") || "?";
  const copy = async (token: string) => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/join/${token}`); toast.success("Invite link copied"); }
    catch { toast.error("Couldn't copy the link"); }
  };
  return (
    <div className="max-w-3xl space-y-5">
      <div><h1 className="font-display text-title">Team</h1><p className="mt-1 text-sm text-muted-foreground">One agency workspace. Separate accounts for everyone.</p></div>
      {team.isLoading ? <Card><p aria-busy="true">Loading team…</p></Card> : team.error ? <Card><p role="alert" className="text-sm text-destructive">{friendlyError(team.error)}</p><Btn variant="outline" onClick={() => team.refetch()}>Try again</Btn></Card> : (
        <>
          {!enabled && <Card><p role="status" className="text-sm">Team upgrades need the agency's database update. Ask the owner to apply the two team updates before sending invites.</p></Card>}
          <Card className="space-y-2">
            <div className="flex items-baseline justify-between text-sm"><span className="font-medium">Seats</span><span className="tabular-nums text-muted-foreground">{used} / {limit}</span></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Seats used" aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit}><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, used / Math.max(1, limit) * 100)}%` }} /></div>
            <p className="text-xs text-muted-foreground">{members.length} joined{manager && ` · ${pending} pending`}. The owner counts as one seat.{manager && " Pending invites reserve a seat for 14 days."}</p>
          </Card>
          {manager && enabled && <Card className="space-y-3">
            <h2 className="text-sm font-medium">Invite a teammate</h2>
            {limit <= 1 ? <p className="text-sm text-muted-foreground">Solo includes the owner only. <Link to="/app/billing" className="underline underline-offset-4">Choose Agency</Link> for 5 users in total.</p> : <form onSubmit={(e) => { e.preventDefault(); mutation.mutate({ kind: "send" }); }} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
              <input aria-label="Teammate email" className={inputClass} type="email" placeholder="colleague@studio.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={full || mutation.isPending} />
              {actor === "owner" && <select aria-label="Invite role" className={inputClass} value={role} onChange={(e) => setRole(e.target.value === "admin" ? "admin" : "member")} disabled={full || mutation.isPending}><option value="member">Member</option><option value="admin">Admin</option></select>}
              <Btn type="submit" disabled={full || mutation.isPending}>{mutation.isPending && mutation.variables?.kind === "send" ? "Sending…" : "Send invite"}</Btn>
            </form>}
            {full && limit > 1 && <p className="text-xs text-muted-foreground">All seats are reserved. Remove a member or revoke an invite to free a seat.</p>}
            {notice && <p role="status" className="break-all text-sm">{notice}</p>}
          </Card>}
          {mutation.error && <p role="alert" className="text-sm text-destructive">{friendlyError(mutation.error)}</p>}
          <Card className="divide-y divide-border p-0">
            {members.map((m) => <div key={m.user_id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium">{initials(m.email)}</span>
              <div className="min-w-0"><p className="truncate text-sm" title={m.email}>{m.email}{m.user_id === myId && <span className="ml-1 text-muted-foreground">(you)</span>}</p><p className="text-xs text-muted-foreground">Joined {new Date(m.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p></div>
              <div className="col-span-2 flex items-center justify-end gap-2 sm:col-span-1">
                {actor === "owner" && m.role !== "owner" && enabled ? <select aria-label={`Role for ${m.email}`} className={inputClass + " w-auto text-xs"} value={m.role} disabled={mutation.isPending} onChange={(e) => setConfirm({ kind: "role", id: m.user_id, email: m.email, role: e.target.value === "admin" ? "admin" : "member" })}><option value="member">Member</option><option value="admin">Admin</option></select> : <span className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">{m.role === "owner" ? "Owner" : m.role === "admin" ? "Admin" : "Member"}</span>}
                {enabled && canManagePerson(actor, m.role) && <Btn variant="ghost" disabled={mutation.isPending} aria-label={`Remove ${m.email}`} onClick={() => setConfirm({ kind: "member", id: m.user_id, email: m.email })}>Remove</Btn>}
              </div>
            </div>)}
          </Card>
          {manager && invites.length > 0 && <section className="space-y-2"><h2 className="text-sm font-medium">Invitations</h2><Card className="divide-y divide-border p-0">
            {invites.map((i) => {
              const expired = Date.parse(i.expires_at) <= Date.now();
              const editable = canManagePerson(actor, i.role);
              return <div key={i.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0"><p className="truncate text-sm" title={i.email}>{i.email}</p><p className="text-xs text-muted-foreground">{i.role === "admin" ? "Admin" : "Member"} · {expired ? "Expired · no seat reserved" : `Pending · expires ${new Date(i.expires_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}</p></div>
                {editable && <div className="flex flex-wrap justify-end gap-1">
                  <Btn variant="ghost" aria-label={`Resend invite to ${i.email}`} disabled={mutation.isPending} title={!inviteCanResend(i) ? "Wait a minute before resending" : "Renew for 14 days and send again"} onClick={() => mutation.mutate({ kind: "resend", id: i.id })}>{mutation.isPending && mutation.variables?.id === i.id ? "Sending…" : "Resend"}</Btn>
                  {!expired && <Btn variant="ghost" aria-label={`Copy invite link for ${i.email}`} onClick={() => copy(i.token)}>Copy link</Btn>}
                  <Btn variant="ghost" disabled={mutation.isPending} aria-label={`Revoke invite for ${i.email}`} onClick={() => setConfirm({ kind: "invite", id: i.id, email: i.email })}>Revoke</Btn>
                </div>}
              </div>;
            })}
          </Card></section>}
          <div className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
            <p><strong className="font-medium text-foreground">Owner</strong> manages billing, roles and the team. <strong className="font-medium text-foreground">Admin</strong> invites and removes members, without billing access. <strong className="font-medium text-foreground">Member</strong> creates, reviews and exports requests.</p>
            <p className="mt-1">Everyone sees the agency's requests. Assigning a request identifies its responsible teammate; it does not restrict access.</p>
          </div>
        </>
      )}
      <AlertDialog open={!!confirm} onOpenChange={(open) => { if (!open && !mutation.isPending) setConfirm(null); }}>
        <AlertDialogContent><AlertDialogHeader>
          <AlertDialogTitle>{confirm?.kind === "role" ? `Change role to ${confirm.role === "admin" ? "Admin" : "Member"}?` : confirm?.kind === "member" ? "Remove this member?" : "Revoke this invite?"}</AlertDialogTitle>
          <AlertDialogDescription>{confirm?.kind === "role" ? `${confirm.email} ${confirm.role === "admin" ? "will be able to invite and remove members, but cannot access billing or change roles." : "will no longer be able to manage the team. Their requests remain accessible."}` : confirm?.kind === "member" ? `${confirm.email} will lose access to the agency. Their assigned requests will become unassigned; no client content will be deleted.` : `The invite for ${confirm?.email} will stop working and its reserved seat will be freed.`}</AlertDialogDescription>
        </AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>Cancel</AlertDialogCancel><AlertDialogAction disabled={mutation.isPending} onClick={(e) => { e.preventDefault(); mutation.mutate({ kind: "confirm" }); }}>{mutation.isPending ? "Saving…" : confirm?.kind === "role" ? "Change role" : confirm?.kind === "member" ? "Remove" : "Revoke"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
