import { readableTextOn } from "@/lib/color";
import { LimitCounter } from "@/components/spec";
import type React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AlertCircle, Check, File as FileIcon, Lock, UploadCloud } from "lucide-react";
import { ChoiceList, PortalHeader, PortalMark, PortalTabs, PoweredBy, dropzoneClass } from "@/components/portal-ui";

import { getPortalSupabase } from "@/integrations/supabase/portal-client";
import { portalAddRepeat, portalAttachWebp, portalLoad, portalRemoveRepeat, portalSectionsMeta, portalRegisterFile, portalRemoveFile, portalSave, portalSendToAgency, portalSetNote, portalNotes, type PortalField, type PortalSubmission } from "@/lib/api.functions";
import { answerLabel, fmtDate, fmtMb, friendlyError, isFileField, uploadLabel, uploadProblem, uploadsFor, type SubmissionStatus } from "@/lib/lockcopy";
import { exceedsLimit, PortalSaves } from "@/lib/portal-saves";
import { Badge, inputClass } from "@/components/ui-bits";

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
  const saves = useMemo(() => new PortalSaves(async (fieldId, text) => {
    await portalSave({ data: { token, fieldId, text } });
    try {
      const key = `lc-draft:${token}:${fieldId}`;
      if (localStorage.getItem(key) === text) localStorage.removeItem(key);
    } catch { /* storage blocked */ }
    await qc.invalidateQueries({ queryKey: ["portal", token] });
  }), [token, qc]);
  useSyncExternalStore(saves.subscribe, saves.snapshot, saves.snapshot);
  useEffect(() => () => saves.dispose(), [saves]);
  useEffect(() => {
    if (!q.data) return;
    const fields = q.data.sections.flatMap((s) => s.fields ?? []);
    saves.retain(new Set(fields.map((f) => f.id)));
    for (const field of fields) {
      if (isFileField(field.field_type)) continue;
      const sub = q.data.submissions?.find((s) => s.field_id === field.id);
      const fresh = saves.init(field.id, sub?.value_text ?? "", field.char_limit ?? null);
      if (fresh && sub?.status !== "approved") {
        try {
          const text = localStorage.getItem(`lc-draft:${token}:${field.id}`);
          if (text !== null && text !== sub?.value_text) saves.edit(field.id, text);
        } catch { /* storage blocked */ }
      }
    }
  }, [q.data, saves, token]);
  const [repBusy, setRepBusy] = useState(false);
  const [repError, setRepError] = useState("");
  const [sent, setSent] = useState<"idle" | "sending" | "sent">("idle");
  const [sendError, setSendError] = useState("");
  const sendNow = async () => {
    if (sent !== "idle" || saves.blocked) return;
    setSent("sending"); setSendError("");
    try { await saves.flush(); await portalSendToAgency({ data: { token } }); setSent("sent"); window.scrollTo(0, 0); }
    catch (e) { setSendError(friendlyError(e)); setSent("idle"); }
  };

  if (!valid || q.error) return <Unavailable />;
  if (!q.data) return (
    <div className="mx-auto max-w-3xl space-y-4 p-6" aria-label="Loading">
      <h1 className="sr-only">Loading your website content request</h1>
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
  // First field still to do, asked-for changes first, so the client always knows where to go next.
  const todo = (() => {
    const order = p.sections.flatMap((s, i) => (s.fields ?? []).map((f) => ({ i, f, st: subs.get(f.id)?.status })));
    return order.find((x) => x.st === "rejected") ?? order.find((x) => !isDone(x.st)) ?? null;
  })();
  const changes = allFields.filter((f) => subs.get(f.id)?.status === "rejected").length;
  const goTodo = () => {
    if (!todo) return;
    setTab(todo.i);
    requestAnimationFrame(() => {
      const el = document.getElementById(`field-${todo.f.id}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      (el?.querySelector("input:not([type=file]),textarea") as HTMLElement | null)?.focus({ preventScroll: true });
    });
  };
  const brandStyle = brand ? ({ "--primary": brand, "--ring": brand, "--primary-foreground": readableTextOn(brand) } as React.CSSProperties) : undefined;

  return (
    <div className="min-h-screen bg-background" style={brandStyle}>
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <h1 className="mb-4 text-section text-balance">Send website content to {p.request.agency_name}</h1>
        {sent === "sent" && (
          <div role="status" aria-live="polite" className="mb-4 flex items-start gap-3 rounded-md border border-border bg-seal/12 p-5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-seal/12 text-seal"><Check className="size-4" aria-hidden /></span>
            <div className="min-w-0"><p className="text-section">Sent to {p.request.agency_name}</p>
            <p className="mt-1 text-sm text-muted-foreground">They'll go through each page and tell you here if anything needs a tweak.</p></div>
          </div>
        )}
        <div className="surface-sheet overflow-hidden rounded-2xl border border-border">
          <PortalHeader
            mark={<PortalMark logo={logo} name={p.request.agency_name} color={brand} />}
            agency={p.request.agency_name}
            context={`For ${p.request.client_name}${p.request.due_date ? ` · due ${fmtDate(p.request.due_date)}${daysLeft(p.request.due_date)}` : ""}`}
            title={p.request.title || `Website content for ${p.request.agency_name}`}
            pct={pct}
            titleAs="h2"
          />
          <PortalTabs current={cur} onSelect={setTab} items={p.sections.map((s) => { const fs = s.fields ?? []; return { key: s.id, title: s.title, total: fs.length, done: fs.filter((f) => isDone(subs.get(f.id)?.status)).length }; })} />
          {changes > 0 && (
            <div role="status" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-destructive/5 px-5 py-3 text-sm md:px-8">
              <AlertCircle className="size-4 text-destructive" aria-hidden />
              <p className="min-w-0">{p.request.agency_name} asked for {changes === 1 ? "1 change" : `${changes} changes`}.</p>
              <button type="button" onClick={goTodo} className="btn-quiet rounded-md px-3 py-1.5 text-sm font-medium">Show me</button>
            </div>
          )}
          {sec && (
            <section key={sec.id} className="px-5 py-6 md:px-8 md:py-8">
              <h2 className="text-section">{sec.title}</h2>
              {sec.description && <p className="mt-1 text-body text-muted-foreground">{sec.description}</p>}
              <div className="mt-2">{(sec.fields ?? []).map((f) => <FieldInput key={f.id} token={token} field={f} sub={subs.get(f.id)} saves={saves} sending={sent === "sending"} />)}</div>
              {baseId && (
                <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                  <button disabled={repBusy} onClick={() => repeatAction(() => portalAddRepeat({ data: { token, sectionId: baseId } }), (ids) => { const fresh = qc.getQueryData<typeof p>(["portal", token]); const i = (fresh?.sections ?? []).findIndex((x) => x.id === ids[0]); if (i >= 0) { setTab(i); window.scrollTo(0, 0); } })} className="btn-quiet rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50">{repBusy ? "Working…" : `+ Add another ${baseTitle}`}</button>
                  {isCopy && <button disabled={repBusy} onClick={() => repeatAction(() => portalRemoveRepeat({ data: { token, sectionId: sec.id } }), () => setTab(Math.max(0, cur - 1)))} className="text-sm text-muted-foreground hover:underline disabled:opacity-50">Remove this page</button>}
                  {repError && <p className="w-full text-sm text-destructive">{repError}</p>}
                </div>
              )}
            </section>
          )}
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t border-border bg-muted/30 px-5 py-4 md:px-8">
            <button aria-label={cur > 0 ? `Previous page: ${p.sections[cur - 1]?.title ?? ""}` : "Previous page"} disabled={cur === 0} onClick={() => { setTab(cur - 1); window.scrollTo(0, 0); }} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium disabled:opacity-40">← Previous</button>
            <div className="hidden min-w-0 items-center justify-center gap-2 sm:flex">
              <p className="text-meta truncate">{pct === 100 ? "Everything is filled in." : done === 0 ? "Fill in at least one answer to send." : `${allFields.length - done} left · autosaved, finish anytime.`}</p>
              {todo && todo.i !== cur && <button type="button" onClick={goTodo} className="text-meta shrink-0 font-medium text-foreground underline underline-offset-2">Go to next</button>}
            </div>
            {cur < p.sections.length - 1
              ? <button aria-label={`Next page: ${p.sections[cur + 1]?.title ?? ""}`} onClick={() => { setTab(cur + 1); window.scrollTo(0, 0); }} className="btn-primary col-start-3 rounded-md px-4 py-2 text-sm font-medium">Next page →</button>
              : <button
                  disabled={sent !== "idle" || (done === 0 && !saves.pending) || saves.blocked || repBusy}
                  onClick={sendNow}
                  className="btn-primary col-start-3 rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
                >{sent === "sending" ? "Sending…" : sent === "sent" ? "Sent" : "Send to agency"}</button>}
          </div>
          {cur < p.sections.length - 1 && done > 0 && sent !== "sent" && (
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border px-5 py-3 md:px-8">
              <p className="text-meta min-w-0">Done for now? Send what you have. You can keep adding later.</p>
              <button type="button" disabled={sent !== "idle" || saves.blocked || repBusy} onClick={sendNow} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50">{sent === "sending" ? "Sending…" : "Send to agency"}</button>
            </div>
          )}
          {p.request.show_branding !== false && <PoweredBy />}
        </div>
        <p className="text-meta mt-3 text-center sm:hidden"><span className="tabular-nums">Page {cur + 1} of {p.sections.length}</span> · {done === 0 ? "Fill in at least one answer to send." : "Autosaved as you type. Come back anytime with this link."}{todo && todo.i !== cur && <> · <button type="button" onClick={goTodo} className="font-medium text-foreground underline underline-offset-2">Go to next</button></>}</p>
        {saves.blocked && <p role="alert" className="mt-4 text-sm text-destructive">Fix answers above their limit or not saved before sending, including those on other pages.</p>}
        {sendError && <p className="mt-4 rounded-md bg-destructive/10 p-2 text-sm text-destructive">{sendError}</p>}
      </main>
    </div>
  );
}

function FieldInput({ token, field, sub, saves, sending }: { token: string; field: PortalField; sub: PortalSubmission | undefined; saves: PortalSaves; sending: boolean }) {
  const qc = useQueryClient();
  saves.init(field.id, sub?.value_text ?? "", field.char_limit ?? null);
  const draft = saves.get(field.id)!;
  const text = draft.text;
  const saved = draft.state;
  const setText = (value: string) => saves.edit(field.id, value);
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
  const [uploads, setUploads] = useState<string[]>([]);
  // Thumbnails for images picked in this visit (stored files stay private).
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const locked = status === "approved" || sending;

  useEffect(() => {
    if (sub?.status) setStatus(sub.status as SubmissionStatus);
  }, [sub?.status]);

  // Local backup so text typed just before the tab closes is restored on the next visit.
  const draftKey = `lc-draft:${token}:${field.id}`;
  useEffect(() => {
    if (locked) return;
    try { const d = localStorage.getItem(draftKey); if (d !== null && d !== saves.get(field.id)?.savedText) saves.edit(field.id, d); } catch { /* storage blocked */ }
  }, [draftKey, locked, saves, field.id]);
  useEffect(() => {
    if (locked) return;
    try { if (text === draft.savedText) localStorage.removeItem(draftKey); else localStorage.setItem(draftKey, text); } catch { /* storage blocked */ }
  }, [text, draftKey, locked, draft.savedText]);

  const onFiles = async (list: FileList | null) => {
    if (!list) return;
    const errs: string[] = [];
    const ok: File[] = [];
    for (const file of Array.from(list)) {
      const problem = uploadProblem(file, uploadsFor(field.field_type, field.allowed_mime));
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
      if (file.type.startsWith("image/")) { const u = URL.createObjectURL(file); setThumbs((t) => ({ ...t, [file.name]: u })); }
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
  const accept = isFileField(field.field_type) ? uploadsFor(field.field_type, field.allowed_mime).join(",") : undefined;

  return (
    <div id={`field-${field.id}`} className="scroll-mt-24 border-t border-border py-6 first-of-type:border-0 first-of-type:pt-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <label className="min-w-0 text-sm font-medium" htmlFor={field.id}>{field.label}{field.is_required && <span className="text-destructive"> *</span>}</label>
        <span className="flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
          {saved === "saving" && <span>Saving…</span>}
          {saved === "saved" && <span className="inline-flex items-center gap-1 text-seal"><Check className="size-3" aria-hidden />Saved</span>}
          {saved === "error" && <span className="text-destructive">Not saved, keep typing to retry</span>}
          <Badge s={answerLabel(status)} /></span>
      </div>
      {field.help_text && <p className="mt-0.5 text-meta">{field.help_text}</p>}
      {status === "rejected" && sub?.rejection_note && <p className="mt-2 rounded-md bg-destructive/10 p-2 text-sm text-destructive">The agency asks: {sub.rejection_note}</p>}
      {status === "approved" && <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-seal"><Lock className="size-3" aria-hidden />Approved by the agency. You don't need to change anything here.</p>}
      {field.field_type === "textarea" && <textarea id={field.id} aria-label={field.label} disabled={locked} rows={4} maxLength={20000} aria-invalid={exceedsLimit(text, field.char_limit)} className={inputClass + " mt-2"} value={text} onChange={(e) => setText(e.target.value)} />}
      {field.field_type === "select" && (field.allowed_mime?.length ?? 0) > 1 && <ChoiceList name={field.id} options={field.allowed_mime!} value={text} disabled={locked} onChange={setText} />}
      {(field.field_type === "text" || (field.field_type === "select" && (field.allowed_mime?.length ?? 0) < 2)) && <input id={field.id} aria-label={field.label} disabled={locked} maxLength={20000} aria-invalid={exceedsLimit(text, field.char_limit)} className={inputClass + " mt-2"} value={text} onChange={(e) => setText(e.target.value)} />}
      {isFileField(field.field_type) && (
        <div className="mt-2 space-y-2">
          {!locked && (
            <label className={dropzoneClass}>
              <UploadCloud className="mb-1 size-5 text-muted-foreground" aria-hidden />
              Choose files (several at once)
              <span className="mt-1 text-xs font-normal text-muted-foreground">{uploadLabel(uploadsFor(field.field_type, field.allowed_mime))} · up to 50 MB</span>
              <input id={field.id} aria-label={`Upload files for ${field.label}`} type="file" multiple accept={accept} className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
            </label>
          )}
          {uploads.map((n) => <p key={n} className="text-xs text-muted-foreground">Uploading {n}…</p>)}
          <ul className="divide-y divide-border rounded-md border border-border text-sm empty:hidden">{files.map((x) => <li key={x.id} className="flex items-center gap-2 px-3 py-2.5">{thumbs[x.file_name] ? <img src={thumbs[x.file_name]} alt="" className="size-10 shrink-0 rounded border border-border object-cover" /> : <FileIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />}<span className="min-w-0 flex-1 truncate">{x.file_name} <span className="text-meta tabular-nums">{fmtMb(x.size_bytes)}</span></span>{!locked && <button type="button" onClick={() => removeFile(x.id)} className="text-xs text-muted-foreground hover:text-destructive">Remove</button>}</li>)}</ul>
        </div>
      )}
      {(field.field_type === "text" || field.field_type === "textarea") && field.char_limit && !locked && <div className="mt-1.5 flex items-center justify-end gap-2">{exceedsLimit(text, field.char_limit) ? <span role="alert" className="text-xs font-medium text-destructive">{Array.from(text).length - field.char_limit} over the limit. Shorten it to save.</span> : Array.from(text).length === field.char_limit && <span className="text-meta">Limit reached, so it fits the design.</span>}<LimitCounter count={Array.from(text).length} limit={field.char_limit} /></div>}
      {!locked && (note === null && !savedNote ? (
        <button type="button" onClick={() => setNote("")} className="mt-2 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">Ask the agency a question about this</button>
      ) : (
        <div className="mt-2">
          <label className="text-xs text-muted-foreground" htmlFor={`${field.id}-note`}>Question or note for the agency</label>
          <textarea id={`${field.id}-note`} rows={2} maxLength={2000} className={inputClass + " mt-1"} placeholder="e.g. What size should this photo be?" value={note ?? savedNote} onChange={(e) => { setNote(e.target.value); setNoteState(""); }} onBlur={saveNote} autoFocus={note === "" && !savedNote} />
          <div className="mt-1.5 flex items-center gap-3">
            {note !== null && note.trim() !== savedNote && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={saveNote} disabled={noteState === "saving"} className="btn-quiet rounded-md px-3 py-1 text-xs font-medium disabled:opacity-50">Send question</button>}
            {noteState && <p className="inline-flex items-center gap-1 text-xs text-muted-foreground" aria-live="polite">{noteState === "saving" ? "Sending…" : <><Check className="size-3 text-seal" aria-hidden />Question sent to the agency.</>}</p>}
          </div>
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
