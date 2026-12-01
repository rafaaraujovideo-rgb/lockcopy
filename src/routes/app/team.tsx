import { toast } from "sonner";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { getSupabase } from "@/lib/supabase-browser";
import { useWorkspace } from "@/lib/workspace";
import { useSession } from "@/lib/session";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { friendlyError } from "@/lib/lockcopy";
import { inviteMember } from "@/lib/team.functions";
import { Btn, Card, inputClass } from "@/components/ui-bits";

export const Route = createFileRoute("/app/team")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Team — Lockcopy" },
      { name: "description", content: "Invite colleagues to review client content with you on Lockcopy." },
      { property: "og:title", content: "Team — Lockcopy" },
      { property: "og:description", content: "Invite colleagues to your Lockcopy agency." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Team,
});

type Member = { user_id: string; email: string; role: string; created_at: string };
type Invite = { id: string; email: string; token: string; created_at: string; expires_at: string; accepted_at: string | null };

function Team() {
  const ws = useWorkspace();
  const qc = useQueryClient();
  const org = ws.data?.org;
  const isOwner = ws.data?.role === "owner";
  const limit = ws.data?.limits?.users_limit ?? 1;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<{ kind: "member" | "invite"; id: string; email: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const { session } = useSession() as { session: { user: { id: string } } | null };
  const myId = session?.user.id;

  const sb = getSupabase() as unknown as { rpc: (f: string, a: unknown) => any; from: (t: string) => any };
  const team = useQuery({
    queryKey: ["team", org?.id],
    enabled: !!org,
    queryFn: async () => {
      const [{ data: members, error: e1 }, inv] = await Promise.all([
        sb.rpc("list_org_members", { _org: org!.id }),
        isOwner ? sb.from("org_invites").select("id, email, token, created_at, expires_at, accepted_at").eq("org_id", org!.id).is("accepted_at", null).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
      ]);
      if (e1) throw new Error(e1.message);
      return { members: (members ?? []) as Member[], invites: ((inv.data ?? []) as Invite[]).filter((i) => new Date(i.expires_at) > new Date()) };
    },
  });

  if (!org) return null;
  const used = (team.data?.members.length ?? 0) + (team.data?.invites.length ?? 0);
  const full = used >= limit;

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(""); setError("");
    try {
      const r = await inviteMember({ data: { orgId: org.id, email } });
      setEmail("");
      setMsg(r.emailed ? `Invite sent to ${email}.` : `Invite created. Send this link: ${r.link}`); toast.success(r.emailed ? "Invite sent" : "Invite created");
      await qc.invalidateQueries({ queryKey: ["team", org.id] });
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: string) => {
    const { error: err } = await sb.from("org_invites").delete().eq("id", id);
    if (err) setError(friendlyError(err));
    await qc.invalidateQueries({ queryKey: ["team", org.id] });
  };

  const remove = async (userId: string) => {
    const { error: err } = await sb.from("org_members").delete().eq("org_id", org.id).eq("user_id", userId);
    if (err) setError(friendlyError(err));
    await qc.invalidateQueries({ queryKey: ["team", org.id] });
  };

  const copy = async (id: string, token: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/join/${token}`);
      setCopied(id); toast.success("Invite link copied");
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 2000);
    } catch { toast.error("Couldn't copy the link"); }
  };

  const confirmAction = async () => {
    if (!confirm) return;
    if (confirm.kind === "member") await remove(confirm.id); else await revoke(confirm.id);
    toast.success(confirm.kind === "member" ? "Member removed" : "Invite revoked");
    setConfirm(null);
  };

  const pct = Math.min(100, Math.round((used / Math.max(limit, 1)) * 100));
  const initials = (e: string) => (e.split("@")[0] ?? "").split(/[._-]/).filter(Boolean).slice(0, 2).map((x) => x[0]!.toUpperCase()).join("") || "?";
  const daysLeft = (d: string) => Math.max(0, Math.ceil((new Date(d).getTime() - Date.now()) / 86400000));

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <div><p className="spec-label">Workspace</p><h1 className="mt-1 font-display text-title">Team</h1></div>
        <p className="mt-1 text-sm text-muted-foreground">People who can review client content with you.</p>
      </div>

      <Card className="space-y-2">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-medium">Seats</span>
          <span className="tabular-nums text-muted-foreground">{used} / {limit}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Seats used" aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit}>
          <div className={`h-full rounded-full ${full ? "bg-destructive" : "bg-primary"}`} style={{ width: `${pct}%` }} />
        </div>
        <p className="text-xs text-muted-foreground">Pending invites hold a seat until they are accepted, revoked or expire.</p>
      </Card>

      {isOwner && (
        <Card className="space-y-3">
          {limit <= 1 ? (
            <p className="text-sm text-muted-foreground">Your plan includes 1 user. <Link to="/app/billing" className="font-medium text-foreground underline underline-offset-4">Switch to Agency</Link> to invite up to 3 people.</p>
          ) : (
            <form onSubmit={invite} className="flex flex-col gap-2 sm:flex-row">
              <input className={inputClass} type="email" placeholder="colleague@studio.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={full} />
              <Btn type="submit" disabled={busy || full}>{busy ? "Sending…" : "Send invite"}</Btn>
            </form>
          )}
          {full && limit > 1 && <p className="text-xs text-muted-foreground">All seats are taken. Remove someone or revoke an invite first.</p>}
          {error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}
          {msg && <p className="break-all rounded-md bg-accent p-2 text-sm">{msg}</p>}
        </Card>
      )}

      <Card className="divide-y divide-border p-0">
        {team.isLoading && <div className="m-4 h-10 animate-pulse rounded-md bg-muted" />}
        {team.data?.members.map((m) => (
          <div key={m.user_id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-sm">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs tabular-nums font-medium">{initials(m.email)}</span>
            <div className="min-w-0">
              <p className="truncate">{m.email}{m.user_id === myId && <span className="ml-1.5 text-muted-foreground">(you)</span>}</p>
              <p className="text-xs text-muted-foreground">Joined {new Date(m.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <span className="rounded-md border border-border px-2 py-0.5 text-xs tabular-nums text-muted-foreground">{m.role === "owner" ? "Owner" : "Member"}</span>
              {isOwner && m.role !== "owner" && <Btn variant="ghost" onClick={() => setConfirm({ kind: "member", id: m.user_id, email: m.email })}>Remove</Btn>}
            </div>
          </div>
        ))}
        {team.data?.invites.map((i) => (
          <div key={i.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 py-3 text-sm sm:grid-cols-[auto_minmax(0,1fr)_auto]">
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-dashed border-border text-xs tabular-nums text-muted-foreground">{initials(i.email)}</span>
            <div className="min-w-0">
              <p className="truncate text-muted-foreground">{i.email}</p>
              <p className="text-xs text-muted-foreground">Invited · expires in {daysLeft(i.expires_at)} {daysLeft(i.expires_at) === 1 ? "day" : "days"}</p>
            </div>
            <div className="col-span-2 flex shrink-0 justify-end gap-1 sm:col-span-1">
              <Btn variant="ghost" onClick={() => copy(i.id, i.token)}>{copied === i.id ? "Copied" : "Copy link"}</Btn>
              <Btn variant="ghost" onClick={() => setConfirm({ kind: "invite", id: i.id, email: i.email })}>Revoke</Btn>
            </div>
          </div>
        ))}
      </Card>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.kind === "member" ? "Remove this member?" : "Revoke this invite?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "member"
                ? `${confirm.email} will lose access to all client requests immediately.`
                : `The invite link sent to ${confirm?.email} will stop working.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmAction} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {confirm?.kind === "member" ? "Remove" : "Revoke"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
