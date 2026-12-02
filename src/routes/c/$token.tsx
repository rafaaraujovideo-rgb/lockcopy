import { readableTextOn } from "@/lib/color";
import { Ruler, LimitCounter } from "@/components/spec";
import type React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

import { getPortalSupabase } from "@/integrations/supabase/portal-client";
import { portalAddRepeat, portalAttachWebp, portalLoad, portalRemoveRepeat, portalSectionsMeta, portalRegisterFile, portalRemoveFile, portalSave, portalSendToAgency, portalSetNote, portalNotes, type PortalField, type PortalSubmission } from "@/lib/api.functions";
import { answerLabel, fmtDate, fmtMb, friendlyError, isFileField, uploadProblem, type SubmissionStatus } from "@/lib/lockcopy";
import { Badge, Card, inputClass } from "@/components/ui-bits";
import { HScroll } from "@/components/h-scroll";

export const Route = createFileRoute("/c/$token")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Send your website content — Lockcopy" },
      { name: "description", content: "Fill in the texts and upload the files your agency asked for." },
      { property: "og:title", content: "Send your website content" },
      { property: "og:description", content: "Fill in the texts and upload the files your agency asked for." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Portal,
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Converts an image to WebP in the browser (max. 2048 px on the longest side). */
async function toWebp(file: File): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/webp", 0.82));
  } catch {
    return null;
  }
}

const isDone = (st: string | undefined) => st === "submitted" || st === "approved";

function Unavailable() {
  return (
    <div className="flex min-h-screen items-center justify-center px-5 text-center">
      <div><h1 className="font-display text-3xl font-bold">This link is no longer available</h1><p className="mt-2 text-muted-foreground">Ask your agency for a new link.</p></div>
    </div>
  );
}

function Portal() {
  const { token } = Route.useParams();
  const valid = UUID.test(token);
  const [tab, setTab] = useState(0);
  const q = useQuery({
    queryKey: ["portal", token],
    queryFn: () => portalLoad({ data: { token } }),
    enabled: valid,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const meta = useQuery({
    queryKey: ["portal-meta", token],
    queryFn: () => portalSectionsMeta({ data: { token } }).catch(() => []),
    enabled: valid,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const qc = useQueryClient();
  const [repBusy, setRepBusy] = useState(false);
  const [repError, setRepError] = useState("");
  const [sent, setSent] = useState<"idle" | "sending" | "sent">("idle");
  const [sendError, setSendError] = useState("");

  if (!valid || q.error) return <Unavailable />;
  if (!q.data) return (
    <div className="mx-auto max-w-3xl space-y-4 p-6" aria-label="Loading">
      <div className="h-8 w-1/2 animate-pulse rounded-md bg-muted" />
      <div className="h-10 animate-pulse rounded-md bg-muted/70" />
      <div className="h-64 animate-pulse rounded-lg border border-border bg-muted/50" />
    </div>
  );

  const p = q.data;
  const subs = new Map((p.submissions ?? []).map((s) => [s.field_id, s]));
  const allFields = p.sections.flatMap((s) => s.fields ?? []);
  const done = allFields.filter((f) => isDone(subs.get(f.id)?.status)).length;
  const cur = Math.min(tab, Math.max(0, p.sections.length - 1));
  const sec = p.sections[cur];
  const pct = allFields.length ? Math.round((done / allFields.length) * 100) : 0;
  const brand = /^#[0-9a-f]{6}$/i.test(p.request.brand_color ?? "") ? p.request.brand_color! : null;
  const logo = /^https:\/\//.test(p.request.logo_url ?? "") ? p.request.logo_url : null;
  const metaById = new Map((meta.data ?? []).map((m) => [m.id, m]));
  const baseId = sec ? (metaById.get(sec.id)?.repeat_of ?? (metaById.get(sec.id)?.repeatable ? sec.id : null)) : null;
  const isCopy = !!(sec && metaById.get(sec.id)?.repeat_of);
  const baseTitle = baseId ? (p.sections.find((x) => x.id === baseId)?.title ?? "page") : "";
  const repeatAction = async (fn: () => Promise<unknown>, after: (ids: string[]) => void) => {
    setRepBusy(true); setRepError("");
    try {
      const before = new Set(p.sections.map((x) => x.id));
      await fn();
      await Promise.all([qc.invalidateQueries({ queryKey: ["portal", token] }), qc.invalidateQueries({ queryKey: ["portal-meta", token] })]);
      const fresh = qc.getQueryData<typeof p>(["portal", token]);
      after((fresh?.sections ?? []).map((x) => x.id).filter((id) => !before.has(id)));
    } catch (e) { setRepError(friendlyError(e)); } finally { setRepBusy(false); }
  };
  const brandStyle = brand ? ({ "--primary": brand, "--ring": brand, "--primary-foreground": readableTextOn(brand) } as React.CSSProperties) : undefined;

  return (
    <div className="min-h-screen" style={brandStyle}>
      <header className="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-6 py-3">
          <div className="flex items-center gap-2">{logo && <img src={logo} alt={p.request.agency_name} className="h-6 max-w-[120px] object-contain" />}<p className="text-meta truncate">{p.request.agency_name} · for {p.request.client_name} · due {fmtDate(p.request.due_date)}{daysLeft(p.request.due_date)}</p></div>
          <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex">
            <h1 className="truncate text-section">{p.request.title || `Website content for ${p.request.agency_name}`}</h1>
            <div className="segmented hidden h-1.5 flex-1 rounded-full sm:block"><div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div>
            <span className="text-meta tabular-nums text-foreground">{pct}% done</span>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-6 px-6 py-8">
        <p className="text-meta">Autosaved as you type. Come back anytime with this link.</p>
        <HScroll className="border-b border-border pb-px">
        <nav aria-label="Pages" className="flex gap-1">
          {p.sections.map((s, i) => {
            const fs = s.fields ?? [];
            const d = fs.filter((f) => isDone(subs.get(f.id)?.status)).length;
            const complete = fs.length > 0 && d === fs.length;
            return (
              <button key={s.id} onClick={() => setTab(i)} className={"-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm " + (i === cur ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
                {complete && <Check className="h-3.5 w-3.5 text-seal" />}{s.title}<span className="text-xs tabular-nums text-muted-foreground">{d}/{fs.length}</span>
              </button>
            );
          })}
        </nav>
        </HScroll>
        {sec && (
          <Card key={sec.id} className="rounded-xl border-0 p-6 [box-shadow:var(--shadow-window)] sm:p-8">
            <h2 className="text-title">{sec.title}</h2>
            {sec.description && <p className="mt-1 text-body text-muted-foreground">{sec.description}</p>}
            {(sec.fields ?? []).map((f) => <FieldInput key={f.id} token={token} field={f} sub={subs.get(f.id)} />)}
            {baseId && (
              <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                <button disabled={repBusy} onClick={() => repeatAction(() => portalAddRepeat({ data: { token, sectionId: baseId } }), (ids) => { const fresh = qc.getQueryData<typeof p>(["portal", token]); const i = (fresh?.sections ?? []).findIndex((x) => x.id === ids[0]); if (i >= 0) { setTab(i); window.scrollTo(0, 0); } })} className="btn-quiet rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50">{repBusy ? "Working…" : `+ Add another ${baseTitle}`}</button>
                {isCopy && <button disabled={repBusy} onClick={() => repeatAction(() => portalRemoveRepeat({ data: { token, sectionId: sec.id } }), () => setTab(Math.max(0, cur - 1)))} className="text-sm text-muted-foreground hover:underline disabled:opacity-50">Remove this page</button>}
                {repError && <p className="w-full text-sm text-destructive">{repError}</p>}
              </div>
            )}
          </Card>
        )}
        <div className="flex justify-between gap-3">
          <button aria-label={cur > 0 ? `Previous page: ${p.sections[cur - 1]?.title ?? ""}` : "Previous page"} disabled={cur === 0} onClick={() => { setTab(cur - 1); window.scrollTo(0, 0); }} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium disabled:opacity-40">← Previous</button>
          {cur < p.sections.length - 1
            ? <button aria-label={`Next page: ${p.sections[cur + 1]?.title ?? ""}`} onClick={() => { setTab(cur + 1); window.scrollTo(0, 0); }} className="btn-primary rounded-md px-4 py-2 text-sm font-medium">Next page →</button>
            : <button
                disabled={sent !== "idle" || done === 0}
                onClick={async () => {
                  setSent("sending"); setSendError("");
                  try { await portalSendToAgency({ data: { token } }); setSent("sent"); window.scrollTo(0, 0); }
                  catch (e) { setSendError(friendlyError(e)); setSent("idle"); }
                }}
                className="btn-primary rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
                style={brand ? { background: brand } : undefined}
              >{sent === "sending" ? "Sending…" : sent === "sent" ? "Sent" : "Send to agency"}</button>}
        </div>
        {cur === p.sections.length - 1 && sent === "idle" && (
          <p className="text-right text-xs text-muted-foreground">{pct === 100 ? "Everything is filled in." : `${allFields.length - done} item(s) left. You can send now and finish later.`}</p>
        )}
        {sendError && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{sendError}</p>}
        {sent === "sent" && (
          <Card className="border-l-2 border-l-seal">
            <Check className="h-5 w-5 text-seal" />
            <p className="mt-2 text-section">Sent to {p.request.agency_name}</p>
            <p className="mt-1 text-sm text-muted-foreground">They'll go through each page and tell you here if anything needs a tweak.</p>
          </Card>
        )}
      </main>
      {p.request.show_branding !== false && <footer className="mx-auto max-w-3xl border-t border-border px-6 py-6">
        <a
          href="https://lockcopy.com/?utm_source=client_portal&utm_medium=referral&utm_campaign=powered_by"
          target="_blank"
          rel="noopener"
          className="text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
        >
          Powered by <span className="font-semibold text-foreground">Lockcopy</span> · content collection for web designers
        </a>
      </footer>}
    </div>
  );
}

function FieldInput({ token, field, sub }: { token: string; field: PortalField; sub: PortalSubmission | undefined }) {
  const qc = useQueryClient();
  const [text, setText] = useState(sub?.value_text ?? "");
  const notesQ = useQuery({ queryKey: ["portal-notes", token], queryFn: () => portalNotes({ data: { token } }), staleTime: Infinity, refetchOnWindowFocus: false });
  const savedNote = notesQ.data?.[field.id] ?? "";
  const [note, setNote] = useState<string | null>(null);
  const [noteState, setNoteState] = useState<"" | "saving" | "sent">("");
  const saveNote = async () => {
    if (note === null || note.trim() === savedNote) { if (!note?.trim() && !savedNote) setNote(null); return; }
    setNoteState("saving");
    try {
      await portalSetNote({ data: { token, fieldId: field.id, note: note.trim() } });
      qc.setQueryData(["portal-notes", token], { ...(notesQ.data ?? {}), [field.id]: note.trim() });
      setNoteState("sent");
      if (!note.trim()) setNote(null);
    } catch (e) {
      setNoteState("");
      setErrors([friendlyError(e)]);
    }
  };
  const [status, setStatus] = useState<SubmissionStatus>((sub?.status as SubmissionStatus) ?? "pending");
  const [saved, setSaved] = useState<"" | "saving…" | "saved" | "error saving">("");
  const [uploads, setUploads] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const lastSaved = useRef(sub?.value_text ?? "");
  const locked = status === "approved";

  useEffect(() => {
    if (sub?.status) setStatus(sub.status as SubmissionStatus);
  }, [sub?.status]);

  useEffect(() => {
    if (text === lastSaved.current || locked) return;
    setSaved("saving…");
    const t = setTimeout(async () => {
      try {
        const r = await portalSave({ data: { token, fieldId: field.id, text } });
        lastSaved.current = text;
        setStatus(r.status as SubmissionStatus);
        setSaved("saved");
        void qc.invalidateQueries({ queryKey: ["portal", token] });
      } catch (e) {
        setSaved("error saving");
        setErrors([friendlyError(e)]);
      }
    }, 800);
    return () => clearTimeout(t);
  }, [text, token, field.id, locked, qc]);

  const onFiles = async (list: FileList | null) => {
    if (!list) return;
    const errs: string[] = [];
    const ok: File[] = [];
    for (const file of Array.from(list)) {
      const problem = uploadProblem(file, field.allowed_mime);
      if (problem) errs.push(problem);
      else ok.push(file);
    }
    setErrors(errs);
    if (!ok.length) return;
    const supabase = getPortalSupabase();
    const { data: prefix, error: prefixError } = await supabase.rpc("portal_upload_prefix", { _token: token, _field: field.id });
    if (prefixError || !prefix) {
      setErrors((e) => [...e, "This link no longer accepts files."]);
      return;
    }
    for (const file of ok) {
      setUploads((u) => [...u, file.name]);
      try {
        const mime = file.type || "image/heic";
        const safe = file.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w.-]+/g, "_").slice(-120);
        const path = `${prefix}${Date.now()}-${safe}`;
        const { error: upErr } = await supabase.storage.from("client-uploads").upload(path, file, { contentType: mime, upsert: false });
        if (upErr) throw new Error(upErr.message);
        const reg = await portalRegisterFile({ data: { token, fieldId: field.id, path, name: file.name, mime, size: file.size } });
        if (reg.image_status === "pending") {
          const webp = await toWebp(file);
          if (webp) {
            const webpPath = path.replace(/\.[a-z0-9]+$/i, "") + ".webp";
            const { error: wErr } = await supabase.storage.from("client-uploads").upload(webpPath, webp, { contentType: "image/webp", upsert: false });
            if (!wErr) await portalAttachWebp({ data: { token, fileId: reg.file_id, webpPath } }).catch(() => undefined);
          }
        }
        setStatus((s) => (s === "approved" ? s : "submitted"));
      } catch (e) {
        setErrors((x) => [...x, `${file.name}: ${friendlyError(e)}`]);
      } finally {
        setUploads((u) => u.filter((n) => n !== file.name));
      }
    }
    await qc.invalidateQueries({ queryKey: ["portal", token] });
  };

  const removeFile = async (fileId: string) => {
    setErrors([]);
    try {
      const r = await portalRemoveFile({ data: { token, fileId } });
      const paths = r.paths.filter((x): x is string => !!x);
      if (paths.length) await getPortalSupabase().storage.from("client-uploads").remove(paths);
      await qc.invalidateQueries({ queryKey: ["portal", token] });
    } catch (e) {
      setErrors([friendlyError(e)]);
    }
  };

  const files = sub?.files ?? [];
  const accept = (field.allowed_mime ?? []).join(",") || undefined;

  return (
    <div className="border-t border-border py-5 first-of-type:border-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <label className="min-w-0 font-semibold tracking-[-0.01em]" htmlFor={field.id}>{field.label}{field.is_required && <span className="text-destructive"> *</span>}</label>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">{saved}<Badge s={answerLabel(status)} /></span>
      </div>
      {field.help_text && <p className="mt-0.5 text-meta">{field.help_text}</p>}
      {status === "rejected" && sub?.rejection_note && <p className="mt-2 rounded-md bg-destructive/10 p-2 text-sm text-destructive">The agency asks: {sub.rejection_note}</p>}
      {locked && <p className="mt-1 text-xs text-muted-foreground">Approved by the agency. You don't need to change anything here.</p>}
      {field.field_type === "textarea" && <textarea id={field.id} aria-label={field.label} disabled={locked} rows={4} maxLength={field.char_limit ?? 20000} className={inputClass + " mt-2"} value={text} onChange={(e) => setText(e.target.value)} />}
      {(field.field_type === "text" || field.field_type === "select") && <input id={field.id} aria-label={field.label} disabled={locked} maxLength={field.char_limit ?? 20000} className={inputClass + " mt-2"} value={text} onChange={(e) => setText(e.target.value)} />}
      {isFileField(field.field_type) && (
        <div className="mt-2 space-y-2">
          {!locked && (
            <label className="flex cursor-pointer flex-col items-center rounded-md border border-dashed border-foreground/25 bg-muted/40 p-6 text-sm font-medium text-foreground transition-colors hover:border-primary hover:bg-muted">
              Choose files (several at once)
              <span className="mt-1 text-xs font-normal text-muted-foreground">JPG, PNG, WebP, HEIC, SVG, GIF, PDF · up to 50 MB</span>
              <input id={field.id} aria-label={`Upload files for ${field.label}`} type="file" multiple accept={accept} className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
            </label>
          )}
          {uploads.map((n) => <p key={n} className="text-xs text-muted-foreground">Uploading {n}…</p>)}
          <ul className="divide-y divide-border rounded-md border border-border text-sm empty:hidden">{files.map((x) => <li key={x.id} className="flex items-center gap-2 px-3 py-2"><span className="min-w-0 flex-1 truncate">{x.file_name} <span className="text-xs text-muted-foreground">{fmtMb(x.size_bytes)}</span></span>{!locked && <button type="button" onClick={() => removeFile(x.id)} className="text-xs text-muted-foreground hover:text-destructive">Remove</button>}</li>)}</ul>
        </div>
      )}
      {(field.field_type === "text" || field.field_type === "textarea" || field.field_type === "select") && field.char_limit && !locked && <div className="mt-1.5 flex items-end gap-3"><Ruler count={text.length} limit={field.char_limit} className="flex-1" /><LimitCounter count={text.length} limit={field.char_limit} /></div>}
      {!locked && (note === null && !savedNote ? (
        <button type="button" onClick={() => setNote("")} className="mt-2 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">Ask the agency a question about this</button>
      ) : (
        <div className="mt-2">
          <label className="text-xs text-muted-foreground" htmlFor={`${field.id}-note`}>Question or note for the agency</label>
          <textarea id={`${field.id}-note`} rows={2} maxLength={2000} className={inputClass + " mt-1"} placeholder="e.g. What size should this photo be?" value={note ?? savedNote} onChange={(e) => { setNote(e.target.value); setNoteState(""); }} onBlur={saveNote} autoFocus={note === "" && !savedNote} />
          {noteState && <p className="mt-1 text-xs text-muted-foreground">{noteState === "saving" ? "Saving…" : "Sent to the agency."}</p>}
        </div>
      ))}
      {errors.map((e) => <p key={e} className="mt-1 text-xs text-destructive">{e}</p>)}
    </div>
  );
}

function daysLeft(due: string | null) {
  if (!due) return "";
  const n = Math.ceil((new Date(due).getTime() - Date.now()) / 86400000);
  return n > 1 ? ` · ${n} days left` : n === 1 ? " · 1 day left" : n === 0 ? " · due today" : " · overdue";
}
