import { toast } from "sonner";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import { getSupabase } from "@/lib/supabase-browser";
import { duplicateRequest, getRequestDetail, reviewField, sendReminder, setRequestLink } from "@/lib/api.functions";
import { answerLabel, eventText, fmtDate, fmtMb, friendlyError, isFileField, requestLinkState } from "@/lib/lockcopy";
import { framerJson, webflowCsv, zipEntries, zipTextEntries, type ExportInput } from "@/lib/exports";
import { workspaceKey } from "@/lib/workspace";
import { nextReminderDate } from "@/lib/reminders";
import { Badge, Btn, Card, download, inputClass } from "@/components/ui-bits";
import { Bell, Check, Send, User } from "lucide-react";
import { WebflowPublish } from "@/components/webflow-publish";
import { RequestAssignee } from "@/components/request-assignee";

export const Route = createFileRoute("/app/requests/$id")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Review request — Lockcopy" },
      { name: "description", content: "Review, approve and export the content sent by the client." },
      { property: "og:title", content: "Review request — Lockcopy" },
      { property: "og:description", content: "Review, approve and export the client's content." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RequestPage,
});

type Detail = Awaited<ReturnType<typeof getRequestDetail>>;

const BUCKET = "client-uploads";

// Authenticated download: storage rules check membership on every request,
// so no shareable link exists that outlives a member's removal.
async function downloadFile(path: string): Promise<Blob> {
  const { data, error } = await getSupabase().storage.from(BUCKET).download(path);
  if (error || !data) throw new Error(error?.message ?? "File unavailable.");
  return data;
}

function RequestPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["request", id], queryFn: () => getRequestDetail({ data: { requestId: id } }) });
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");
  const [only, setOnly] = useState<"all" | "review" | "questions">("all");
  const hasQ = (fid: string) => !!(subs.get(fid) as { client_note?: string | null } | undefined)?.client_note;
  const shows = (fid: string) => only === "all" || (only === "review" ? subs.get(fid)?.status === "submitted" : hasQ(fid));
  useEffect(() => setOrigin(window.location.origin), []);
  // J from anywhere on the page jumps to the first answer waiting for review.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target !== document.body || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== "j" && e.key !== "J") return;
      const rows = [...document.querySelectorAll<HTMLElement>("[data-review-row]")];
      const target = rows.find((x) => x.dataset["reviewRow"] === "sent") ?? rows[0];
      if (target) { e.preventDefault(); target.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const d = q.data;
  const exp = useMemo<ExportInput | null>(() => (d ? toExport(d) : null), [d]);

  if (q.isLoading) return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading request">
      <div className="space-y-2"><div className="h-3 w-20 animate-pulse rounded bg-muted" /><div className="h-8 w-64 max-w-full animate-pulse rounded-md bg-muted" /></div>
      {[0, 1].map((i) => (
        <div key={i} className="rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          {[0, 1, 2].map((j) => (
            <div key={j} className="mt-4 space-y-2 border-t border-border pt-3">
              <div className="flex justify-between"><div className="h-3.5 w-40 animate-pulse rounded bg-muted" /><div className="h-4 w-16 animate-pulse rounded-md bg-muted" /></div>
              <div className="h-3 w-3/4 animate-pulse rounded bg-muted/70" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
  if (q.error || !d || !exp) return <Card><p className="text-sm text-destructive">{q.error ? friendlyError(q.error) : "Request not found."}</p><Link to="/app" className="mt-2 inline-block text-sm text-muted-foreground hover:underline">← Requests</Link></Card>;

  const r = d.request;
  const subs = new Map(d.submissions.map((s) => [s.field_id, s]));
  const total = d.fields.length;
  const done = d.submissions.filter((s) => s.status === "submitted" || s.status === "approved").length;
  const link = `${origin}/c/${r.token}`;
  const ls = requestLinkState(r);
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["request", id] }), qc.invalidateQueries({ queryKey: ["requests"] }), qc.invalidateQueries({ queryKey: workspaceKey })]);

  const run = async (key: string, fn: () => Promise<unknown>, ok?: string) => {
    setBusy(key);
    setMsg("");
    try {
      await fn();
      if (ok) { setMsg(ok); toast.success(ok); }
      await refresh();
    } catch (e) {
      setMsg(friendlyError(e)); toast.error(friendlyError(e));
    } finally {
      setBusy("");
    }
  };

  const zip = () =>
    run("zip", async () => {
      const entries = zipEntries(exp);
      const texts = zipTextEntries(exp);
      if (!entries.length && !texts.length) throw new Error("There is no content in this request yet.");
      const { zipSync, strToU8 } = await import("fflate");
      const files: Record<string, Uint8Array> = {};
      for (const t of texts) files[t.zipPath] = strToU8(t.content);
      for (const e of entries) {
        const blob = await downloadFile(e.storagePath).catch(() => {
          throw new Error(`Could not download ${e.zipPath}.`);
        });
        files[e.zipPath] = new Uint8Array(await blob.arrayBuffer());
      }
      const blob = new Blob([zipSync(files, { level: 0 }) as Uint8Array<ArrayBuffer>], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${r.client_name}-content.zip`;
      a.click();
      URL.revokeObjectURL(url);
    });

  const linkCard = (
        <Card className="space-y-2">
          <div className="flex items-center justify-between"><p className="text-sm font-medium">Client link</p><Badge s={ls} /></div>
          <p className="break-all rounded bg-muted p-2 text-xs">{link}</p>
          <p className="text-xs text-muted-foreground">Expires on {fmtDate(r.expires_at)}</p>
          {ls === "active" && done < total && (() => {
            const next = nextReminderDate(r, new Date().toISOString().slice(0, 10));
            return <p className="text-xs text-muted-foreground">{next ? <>Next automatic reminder: <span className="tabular-nums text-foreground">{fmtDate(next)}</span></> : r.due_date ? "No automatic reminders left." : "Set a deadline to turn on automatic reminders."}</p>;
          })()}
          <div className="flex gap-2">
            <Btn variant="outline" className="flex-1" disabled={ls !== "active"} onClick={() => { navigator.clipboard.writeText(link); setCopied(true); }}>{copied ? "Copied" : "Copy"}</Btn>
            <a href={`/c/${r.token}`} target="_blank" rel="noreferrer" className="btn-primary inline-flex flex-1 items-center justify-center rounded-md px-3 py-2 text-sm font-medium">Preview as client</a>
          </div>
          {ls === "active" ? (
            <>
              <Btn variant="outline" className="w-full" disabled={!!busy} onClick={() => run("rem", async () => { const res = await sendReminder({ data: { requestId: r.id } }); const t = res.queued ? "Reminder sent to the client." : "Nothing missing, so no reminder was sent."; setMsg(t); toast.success(t); })}>Send reminder</Btn>
              <Btn variant="ghost" className="w-full text-destructive" disabled={!!busy} onClick={() => run("link", () => setRequestLink({ data: { requestId: r.id, revoke: true } }), "Link switched off.")}>Switch off link</Btn>
            </>
          ) : (
            <Btn variant="outline" className="w-full" disabled={!!busy} onClick={() => run("link", () => setRequestLink({ data: { requestId: r.id, revoke: false } }), "Link reactivated.")}>Reactivate link</Btn>
          )}
          {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
        </Card>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <div>
          <Link to="/app" className="text-sm text-muted-foreground hover:underline">← Requests</Link>
          <h1 className="font-display text-title">{r.client_name}</h1>
          <p className="mt-1 text-xs tabular-nums text-muted-foreground">{r.title} · {done}/{total} fields · {r.due_date ? `due ${fmtDate(r.due_date)}` : "no deadline"}</p>
          <div className="mt-3"><RequestAssignee requestId={r.id} orgId={r.org_id} /></div>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} /></div>
            <span className="text-xs tabular-nums text-muted-foreground">{total ? Math.round((done / total) * 100) : 0}% done</span>
          </div>
        </div>
        <div className="lg:hidden">{linkCard}</div>
        {(() => {
          const toReview = d.submissions.filter((x) => x.status === "submitted").length;
          const questions = d.fields.filter((f) => hasQ(f.id)).length;
          return (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-md border border-border p-0.5 text-xs" role="tablist" aria-label="Show fields">
                {([["all", `All fields ${total}`], ["review", `To review ${toReview}`], ["questions", `Questions ${questions}`]] as const).map(([k, label]) => (
                  <button key={k} type="button" role="tab" aria-selected={only === k} onClick={() => setOnly(k)} className={"rounded px-3 py-1 font-medium transition-colors " + (only === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{label}</button>
                ))}
              </div>
              {questions > 0 && only !== "questions" && <button type="button" onClick={() => setOnly("questions")} className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">{questions === 1 ? "The client asked 1 question" : `The client asked ${questions} questions`} →</button>}
            </div>
          );
        })()}
        {toReviewCount(d) > 0 && <p className="hidden text-xs text-muted-foreground lg:block">Keyboard: <Kbd k="J" /> <Kbd k="K" /> move between answers · <Kbd k="A" /> approve · <Kbd k="R" /> request change</p>}
        {only === "questions" && !d.fields.some((f) => hasQ(f.id)) && (
          <Card><p className="text-sm font-medium">No questions from the client</p><p className="mt-1 text-xs text-muted-foreground">Questions the client asks about a field will show up here.</p></Card>
        )}
        {only === "review" && !d.submissions.some((x) => x.status === "submitted") && (
          <Card><p className="text-sm font-medium">Nothing to review right now</p><p className="mt-1 text-xs text-muted-foreground">New answers from the client will show up here.</p></Card>
        )}
        {d.sections.filter((s) => d.fields.some((f) => f.section_id === s.id && shows(f.id))).map((s) => (
          <Card key={s.id}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="font-display text-section">{s.title}</h2>
              {(() => {
                const pending = d.fields.filter((f) => f.section_id === s.id && subs.get(f.id)?.status === "submitted");
                const approvedText = d.fields
                  .filter((f) => f.section_id === s.id && !isFileField(f.field_type) && subs.get(f.id)?.status === "approved" && subs.get(f.id)?.value_text)
                  .map((f) => `${f.label}\n${subs.get(f.id)?.value_text ?? ""}`)
                  .join("\n\n");
                const copyBtn = (
                  <Btn variant="outline" className="px-3 py-1 text-xs" disabled={!approvedText} onClick={async () => {
                    try { await navigator.clipboard.writeText(approvedText); toast.success(`${s.title} copied.`); }
                    catch { toast.error("Could not copy. Check your browser's clipboard permission."); }
                  }} title={approvedText ? "Copies each approved answer under its question. To paste into a CMS field, use Copy on that question." : "Approve at least one text answer on this page to copy it."}>Copy page (with labels)</Btn>
                );
                return pending.length > 0 ? (
                  <span className="flex flex-wrap justify-end gap-2">{copyBtn}<Btn variant="outline" className="px-3 py-1 text-xs" disabled={!!busy} onClick={() => run(`all-${s.id}`, async () => { await Promise.all(pending.map((f) => reviewField({ data: { fieldId: f.id, decision: "approve", note: "" } }))); }, `${pending.length} fields approved.`)}>
                    {busy === `all-${s.id}` ? "Approving…" : `Approve all (${pending.length})`}
                  </Btn></span>
                ) : copyBtn;
              })()}
            </div>
            {d.fields.filter((f) => f.section_id === s.id && shows(f.id)).map((f) => (
              <FieldReview key={f.id} field={f} sub={subs.get(f.id)} files={d.files.filter((x) => x.field_id === f.id)} onDone={refresh} />
            ))}
          </Card>
        ))}
      </div>

      <aside className="space-y-4">
        <div className="hidden lg:block">{linkCard}</div>
        <Card className="space-y-2">
          <p className="text-sm font-medium">Export</p>
          <Btn variant="outline" className="w-full" disabled={!!busy} onClick={zip}>{busy === "zip" ? "Preparing ZIP…" : "ZIP per page"}</Btn>
          <Btn variant="outline" className="w-full" onClick={() => download(`${r.client_name}-webflow.csv`, webflowCsv(exp), "text/csv")}>CSV for Webflow</Btn>
          <Btn variant="outline" className="w-full" onClick={() => download(`${r.client_name}-framer.json`, framerJson(exp), "application/json")}>JSON for Framer</Btn>
          <p className="text-xs text-muted-foreground">Ready to import into Webflow CMS or Framer, organized by page.</p>
          <WebflowPublish exp={exp} approved={new Set(d.submissions.filter((x) => x.status === "approved").map((x) => x.field_id))} />
        </Card>
        <DuplicateCard requestId={r.id} />
        <Card>
          <p className="mb-2 text-sm font-medium">History</p>
          <ol className="space-y-2 text-xs">
            {d.events.slice(0, 50).map((e, i, arr) => {
              const Icon = e.actor === "client" ? Send : e.actor === "agency" ? (/approv/i.test(e.kind) ? Check : User) : Bell;
              return (
                <li key={e.id} className="relative flex gap-2.5 pb-1">
                  {i < arr.length - 1 && <span aria-hidden className="absolute left-[9px] top-5 h-[calc(100%-0.25rem)] w-px bg-border" />}
                  <span className={`relative z-10 mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border border-border ${e.actor === "client" ? "bg-accent text-accent-foreground" : "bg-card text-muted-foreground"}`}><Icon className="h-2.5 w-2.5" /></span>
                  <span className="min-w-0">
                    <span className="font-medium">{e.actor === "client" ? "Client" : e.actor === "agency" ? "Agency" : "System"}</span> — {eventText(e.kind, e.detail)}
                    <span className="block text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </Card>
      </aside>
    </div>
  );
}

function toReviewCount(d: Detail) { return d.submissions.filter((x) => x.status === "submitted").length; }

function toExport(d: Detail): ExportInput {
  return {
    title: d.request.title,
    client: d.request.client_name,
    sections: d.sections.map((s) => ({ id: s.id, title: s.title, fields: d.fields.filter((f) => f.section_id === s.id) })),
    text: Object.fromEntries(d.submissions.map((s) => [s.field_id, s.value_text])),
    files: d.files,
  };
}

function FieldReview({ field, sub, files, onDone }: { field: Detail["fields"][number]; sub: Detail["submissions"][number] | undefined; files: Detail["files"]; onDone: () => Promise<unknown> }) {
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const status = answerLabel(sub?.status);

  const [copied, setCopied] = useState(false);
  const decide = async (decision: "approve" | "adjust") => {
    setBusy(true);
    setError("");
    try {
      await reviewField({ data: { fieldId: field.id, decision, note } });
      setAsking(false);
      setNote("");
      await onDone();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const open = async (path: string) => {
    try {
      const win = window.open("", "_blank");
      const url = URL.createObjectURL(await downloadFile(path));
      if (win) win.location.href = url;
      else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  return (
    <div
      tabIndex={0}
      data-review-row={status}
      aria-label={field.label}
      aria-keyshortcuts={status === "sent" && !asking ? "J K A R" : "J K"}
      onKeyDown={(e) => {
        if (asking || e.target !== e.currentTarget || e.metaKey || e.ctrlKey || e.altKey) return;
        const step = e.key === "j" || e.key === "J" || e.key === "ArrowDown" ? 1 : e.key === "k" || e.key === "K" || e.key === "ArrowUp" ? -1 : 0;
        if (step) {
          const rows = [...document.querySelectorAll<HTMLElement>("[data-review-row]")];
          const next = rows[rows.indexOf(e.currentTarget) + step];
          if (next) { e.preventDefault(); next.focus(); next.scrollIntoView({ block: "nearest" }); }
          return;
        }
        if (status !== "sent" || busy) return;
        if (e.key === "a" || e.key === "A") { e.preventDefault(); void decide("approve"); }
        if (e.key === "r" || e.key === "R") { e.preventDefault(); setAsking(true); }
      }}
      className="-mx-2 rounded-md border-t border-border px-2 py-3 outline-hidden transition-colors focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/30"
    >
      <div className="flex items-center justify-between gap-2"><p className="min-w-0 text-xs font-medium text-muted-foreground">{field.label}</p><span className="flex shrink-0 items-center gap-2">{sub?.value_text && field.char_limit ? <span className={"text-xs tabular-nums " + (sub.value_text.length > field.char_limit ? "text-destructive" : "text-muted-foreground")} title="Characters used / limit">{sub.value_text.length}/{field.char_limit}</span> : null}{sub?.value_text && <button type="button" onClick={() => { void navigator.clipboard.writeText(sub.value_text ?? ""); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted">{copied ? "Copied" : "Copy"}</button>}<span key={status} className="inline-flex animate-in fade-in zoom-in-95 duration-300">{status === "approved" && <Check aria-hidden className="mr-1 h-3.5 w-3.5 self-center text-accent-foreground animate-in zoom-in-50 duration-500" />}<Badge s={status} /></span></span></div>
      {sub?.value_text && <p className="mt-1 whitespace-pre-wrap text-base leading-relaxed text-foreground">{sub.value_text}</p>}
      {isFileField(field.field_type) && files.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
          {files.map((x) => (
            <li key={x.id} className="flex items-center gap-2">
              <Thumb path={x.storage_path} name={x.file_name} onOpen={() => open(x.storage_path)} />
              <span><button className="underline-offset-2 hover:underline" onClick={() => open(x.storage_path)}>{x.file_name}</button> · {fmtMb(x.size_bytes)} · {x.image_status === "done" ? "WebP ready" : x.image_status === "pending" || x.image_status === "processing" ? "WebP processing" : "original only"}</span>
            </li>
          ))}
        </ul>
      )}
      {(sub as { client_note?: string | null } | undefined)?.client_note && <p className="mt-2 rounded-md border border-border bg-muted/60 p-2 text-xs"><span className="font-medium">Client asks:</span> {(sub as { client_note?: string | null }).client_note}</p>}
      {sub?.rejection_note && status === "adjust" && <p className="mt-1 text-xs text-destructive">Note: {sub.rejection_note}</p>}
      {status === "sent" && !asking && (
        <div className="mt-2 flex gap-2">
          <Btn className="px-3 py-1" disabled={busy} onClick={() => decide("approve")}>Approve<Kbd k="A" /></Btn>
          <Btn variant="outline" className="px-3 py-1" disabled={busy} onClick={() => setAsking(true)}>Request change<Kbd k="R" /></Btn>
        </div>
      )}
      {status === "approved" && !asking && (
        <button type="button" disabled={busy} onClick={() => setAsking(true)} className="mt-2 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">Unlock and ask for a change</button>
      )}
      {asking && (
        <div className="mt-2 flex gap-2">
          <input autoFocus onKeyDown={(e) => { if (e.key === "Escape") { setAsking(false); setNote(""); } }} className={inputClass} placeholder="What is missing?" value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
          <Btn disabled={!note.trim() || busy} onClick={() => decide("adjust")}>Send</Btn>
        </div>
      )}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

const IMG = /\.(png|jpe?g|webp|gif|avif)$/i;
function Thumb({ path, name, onOpen }: { path: string; name: string; onOpen: () => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!IMG.test(name)) return;
    let u = "";
    let live = true;
    downloadFile(path).then((b) => { if (live) { u = URL.createObjectURL(b); setUrl(u); } }).catch(() => undefined);
    return () => { live = false; if (u) URL.revokeObjectURL(u); };
  }, [path, name]);
  if (!url) return null;
  return <button type="button" onClick={onOpen} aria-label={`Open ${name}`} className="shrink-0"><img src={url} alt="" className="size-12 rounded border border-border object-cover" /></button>;
}

function DuplicateCard({ requestId }: { requestId: string }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [mail, setMail] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const res = await duplicateRequest({ data: { requestId, clientName: name, clientEmail: mail } });
      await Promise.all([qc.invalidateQueries({ queryKey: ["requests"] }), qc.invalidateQueries({ queryKey: workspaceKey })]);
      toast.success("Request duplicated. Share the new link with your client.");
      setOpen(false); setName(""); setMail("");
      nav({ to: "/app/requests/$id", params: { id: res.id } });
    } catch (e2) {
      setErr(friendlyError(e2));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className="space-y-2">
      <p className="text-sm font-medium">Reuse for another client</p>
      <p className="text-xs text-muted-foreground">Copies every page, field and character limit. Answers and files stay here.</p>
      {open ? (
        <form onSubmit={submit} className="space-y-2">
          <input className={inputClass} placeholder="Client name" aria-label="New client name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={160} />
          <input className={inputClass} type="email" placeholder="client@company.com" aria-label="New client email" value={mail} onChange={(e) => setMail(e.target.value)} required />
          <div className="flex gap-2">
            <Btn type="button" variant="ghost" className="flex-1" onClick={() => setOpen(false)}>Cancel</Btn>
            <Btn type="submit" className="flex-1" disabled={busy}>{busy ? "Duplicating…" : "Create copy"}</Btn>
          </div>
          {err && <p className="text-xs text-destructive">{err}</p>}
        </form>
      ) : (
        <Btn variant="outline" className="w-full" onClick={() => setOpen(true)}>Duplicate request</Btn>
      )}
    </Card>
  );
}

function Kbd({ k }: { k: string }) {
  return <kbd aria-hidden className="ml-1 hidden rounded border border-current/25 px-1 text-xs tabular-nums leading-4 opacity-70 sm:inline-block">{k}</kbd>;
}
