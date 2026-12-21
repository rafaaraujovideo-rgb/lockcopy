import { createFileRoute, Link, useBlocker, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type React from "react";
import { Pencil, UploadCloud } from "lucide-react";

import { getSupabase } from "@/lib/supabase-browser";
import { createRequest, deleteTemplate, saveTemplate } from "@/lib/api.functions";
import { fmtDate, friendlyError, isFileField } from "@/lib/lockcopy";
import { readableTextOn } from "@/lib/color";
import { LimitCounter } from "@/components/spec";
import { ChoiceList, PortalHeader, PortalMark, PortalTabs, PoweredBy, dropzoneClass } from "@/components/portal-ui";
import { canCreateRequests, planAlert } from "@/lib/trial";
import { useWorkspace, workspaceKey } from "@/lib/workspace";
import { Badge, Btn, Card, inputClass } from "@/components/ui-bits";

export const Route = createFileRoute("/app/new")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "New request — Lockcopy" },
      { name: "description", content: "Create a content request from a template." },
      { property: "og:title", content: "New request — Lockcopy" },
      { property: "og:description", content: "Create a content request from a template." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewRequest,
});

type TemplateRow = {
  id: string;
  name: string;
  description: string | null;
  org_id: string | null;
  template_sections: Array<{ id: string; title: string; order_index: number; template_fields: Array<{ id: string; label: string; field_type: string; order_index: number; help_text: string | null; char_limit: number | null; is_required?: boolean; allowed_mime?: string[] | null }> }>;
};

async function loadTemplates(): Promise<TemplateRow[]> {
  const { data, error } = await getSupabase()
    .from("templates")
    .select("id, name, description, org_id, template_sections(id, title, order_index, template_fields(id, label, field_type, order_index, help_text, char_limit, is_required, allowed_mime))")
    .eq("is_active", true)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as unknown as TemplateRow[]).sort((a, b) => Number(!!b.org_id) - Number(!!a.org_id));
  for (const t of rows) {
    t.template_sections.sort((a, b) => a.order_index - b.order_index);
    for (const s of t.template_sections) s.template_fields.sort((a, b) => a.order_index - b.order_index);
  }
  return rows;
}

function NewRequest() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const templates = useQuery({ queryKey: ["templates"], queryFn: loadTemplates, staleTime: 5 * 60_000 });
  const [tplId, setTplId] = useState<string | null>(null);
  const [form, setForm] = useState({ client: "", clientEmail: "", title: "", deadline: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10) });
  const [error, setError] = useState("");
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const [helpEdit, setHelpEdit] = useState<Record<string, string>>({});
  const [fOrder, setFOrder] = useState<Record<string, string[]>>({});
  const [pOrder, setPOrder] = useState<string[]>([]);
  const [extra, setExtra] = useState<Array<{ label: string; help: string; type: "text" | "textarea" | "image" | "file" | "select"; limit?: number; section?: string; required?: boolean; options?: string[] }>>([]);
  /** Page the question being written goes to: a template page title, or null for a new page. */
  const [target, setTarget] = useState<string | null>(null);
  const [pageOpen, setPageOpen] = useState(false);
  const [extraTitle, setExtraTitle] = useState("Extra questions");
  const [editing, setEditing] = useState<number | null>(null);
  const [rename, setRename] = useState<Record<string, string>>({});
  const [limitEdit, setLimitEdit] = useState<Record<string, string>>({});
  const [repeat, setRepeat] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState({ label: "", help: "", limit: "", options: "", required: false, type: "text" as "text" | "textarea" | "image" | "file" | "select" });
  const [busy, setBusy] = useState(false);
  const done = useRef(false);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const org = useWorkspace().data?.org ?? undefined;
  /** Mirrors the portal: the Lockcopy link hides only for a paid Agency plan with white-label on. */
  const [hideBranding, setHideBranding] = useState(false);
  useEffect(() => {
    if (!org?.id) return;
    let live = true;
    void getSupabase().from("organizations").select("hide_branding").eq("id", org.id).maybeSingle()
      .then(({ data }) => { if (live) setHideBranding(!!(data as { hide_branding?: boolean } | null)?.hide_branding); });
    return () => { live = false; };
  }, [org?.id]);
  const showBranding = !(hideBranding && org?.plan === "agency" && (org?.subscription_status === "active" || org?.subscription_status === "past_due"));
  const list = templates.data ?? [];
  const t0 = list.find((x) => x.id === tplId) ?? list[0];
  const k = (sec: string, label: string) => `${sec}\u0000${label}`;
  // Page order, question order and client notes are edited on a copy, so every view below (fields, preview, saved template) shows the same result.
  const byOrder = <T,>(items: T[], names: string[] | undefined, name: (x: T) => string) => (names?.length ? [...items].sort((a, b) => names.indexOf(name(a)) - names.indexOf(name(b))) : items);
  const t = t0 && { ...t0, template_sections: byOrder(t0.template_sections, pOrder, (s) => s.title).map((s) => ({ ...s, template_fields: byOrder(s.template_fields, fOrder[s.title], (f) => f.label).map((f) => { const h = helpEdit[k(s.title, f.label)]; return h === undefined ? f : { ...f, help_text: h.trim() || null }; }) })) };
  const movePage = (title: string, d: -1 | 1) => { const names = (t?.template_sections ?? []).map((s) => s.title); const i = names.indexOf(title); const j = i + d; if (i < 0 || j < 0 || j >= names.length) return; [names[i], names[j]] = [names[j]!, names[i]!]; setPOrder(names); };
  const moveField = (sec: string, label: string, d: -1 | 1) => { const names = (t?.template_sections.find((s) => s.title === sec)?.template_fields ?? []).map((f) => f.label); const i = names.indexOf(label); const j = i + d; if (i < 0 || j < 0 || j >= names.length) return; [names[i], names[j]] = [names[j]!, names[i]!]; setFOrder({ ...fOrder, [sec]: names }); };
  const kept = (t?.template_sections ?? []).reduce((n, s) => n + s.template_fields.filter((f) => !skip.has(k(s.title, f.label))).length, 0) + extra.length;
  const toggle = (sec: string, label: string) => setSkip((prev) => { const n = new Set(prev); const id = k(sec, label); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const draftOptions = () => [...new Set(draft.options.split(",").map((o) => o.trim().slice(0, 80)).filter(Boolean))].slice(0, 20);
  const badOptions = () => draft.type === "select" && draftOptions().length < 2;
  const addExtra = () => { if (!draft.label.trim() || dupLabel() || badOptions()) return; const opts = draftOptions(); const lim = Number(draft.limit); const item = { label: draft.label.trim(), help: draft.help.trim(), type: draft.type, ...(draft.required ? { required: true } : {}), ...(draft.type === "select" ? { options: opts } : {}), ...(lim > 0 && (draft.type === "text" || draft.type === "textarea") ? { limit: Math.min(20000, Math.round(lim)) } : {}), ...(target ? { section: target } : {}) }; setExtra(editing !== null && editing < extra.length ? extra.map((x, j) => (j === editing ? item : x)) : [...extra, item]); setEditing(null); setDraft({ ...draft, label: "", help: "", limit: "", options: "", required: false }); };
  const editExtra = (i: number) => { const x = extra[i]; if (!x) return; setEditing(i); setTarget(x.section ?? null); setDraft({ label: x.label, help: x.help, type: x.type, required: !!x.required, options: (x.options ?? []).join(", "), limit: x.limit ? String(x.limit) : "" }); };
  const cancelEdit = () => { setEditing(null); setDraft({ ...draft, label: "", help: "", limit: "", options: "", required: false }); };
  const sectionTitle = extraTitle.trim() || "Extra questions";
  const group = (i: number) => extra.map((x, j) => ((x.section ?? null) === (extra[i]?.section ?? null) ? j : -1)).filter((j) => j >= 0);
  const move = (i: number, d: -1 | 1) => { const g = group(i); const j = g[g.indexOf(i) + d]; if (j === undefined) return; const n = [...extra]; [n[i], n[j]] = [n[j]!, n[i]!]; setExtra(n); };
  const pageTitles = new Set((t?.template_sections ?? []).map((s) => s.title));
  const newPage = extra.filter((x) => !x.section || !pageTitles.has(x.section));
  const shown = (sec: string, label: string) => rename[k(sec, label)] ?? label;
  const dupLabel = () => { const l = draft.label.trim().toLowerCase(); if (!l) return false; const sec = t?.template_sections.find((x) => x.title === target); const inTpl = !!sec && sec.template_fields.some((f) => !skip.has(k(sec.title, f.label)) && (shown(sec.title, f.label).trim() || f.label).toLowerCase() === l); return inTpl || extra.some((x, j) => j !== editing && (x.section ?? null) === target && x.label.toLowerCase() === l); };
  /** Effective limit: the agency's edit when it is a valid number, blank = no limit, else the template's. */
  const limitOf = (sec: string, label: string, base: number | null) => { const v = limitEdit[k(sec, label)]; if (v === undefined) return base; if (!v.trim()) return null; const n = Math.round(Number(v)); return n >= 1 && n <= 20000 ? n : base; };
  const badLimit = Object.values(limitEdit).some((v) => v.trim() !== "" && !(Number(v) >= 1 && Number(v) <= 20000));
  const [tplName, setTplName] = useState("");
  const [tplMsg, setTplMsg] = useState("");
  const asType = (x: string): "text" | "textarea" | "image" | "file" | "select" => (x === "textarea" || x === "image" || x === "file" || x === "select" ? x : "text");
  const currentSections = () =>
    (t?.template_sections ?? [])
      .map((s) => ({ title: s.title, fields: s.template_fields.filter((f) => !skip.has(k(s.title, f.label))).map((f) => ({ label: (shown(s.title, f.label).trim() || f.label), type: asType(f.field_type), ...(f.is_required ? { required: true } : {}), ...(f.field_type === "select" && f.allowed_mime?.length ? { options: f.allowed_mime } : {}), ...(f.help_text ? { help: f.help_text } : {}), ...(limitOf(s.title, f.label, f.char_limit) ? { limit: limitOf(s.title, f.label, f.char_limit)! } : {}) })).concat(extra.filter((x) => x.section === s.title).map((x) => ({ label: x.label, type: x.type, ...(x.required ? { required: true } : {}), ...(x.options?.length ? { options: x.options } : {}), ...(x.help ? { help: x.help } : {}), ...(x.limit ? { limit: x.limit } : {}) }))) }))
      .concat(newPage.length ? [{ title: sectionTitle, fields: newPage.map((x) => ({ label: x.label, type: x.type, ...(x.required ? { required: true } : {}), ...(x.options?.length ? { options: x.options } : {}), ...(x.help ? { help: x.help } : {}), ...(x.limit ? { limit: x.limit } : {}) })) }] : [])
      .filter((s) => s.fields.length);
  const saveTpl = async () => {
    if (!org || !tplName.trim()) return;
    setTplMsg("");
    try {
      const r = await saveTemplate({ data: { orgId: org.id, name: tplName.trim(), sections: currentSections() } });
      await qc.invalidateQueries({ queryKey: ["templates"] });
      setTplId(r.id); setSkip(new Set()); setExtra([]); setEditing(null); setRename({}); setLimitEdit({}); setTplName("");
      setTplMsg("Saved. It's now in your templates.");
    } catch (e) { setTplMsg(friendlyError(e)); }
  };
  const removeTpl = async (id: string) => {
    try {
      await deleteTemplate({ data: { templateId: id } });
      await qc.invalidateQueries({ queryKey: ["templates"] });
      setTplId(null); setSkip(new Set()); setRepeat(new Set()); setLimitEdit({});
    } catch (e) { setTplMsg(friendlyError(e)); }
  };

  const submit = async () => {
    if (!t) return;
    setBusy(true);
    setError("");
    try {
      const r = await createRequest({ data: { templateId: t.id, title: form.title, clientName: form.client, clientEmail: form.clientEmail, dueDate: form.deadline, skip: [...skip].map((x) => { const [section = "", label = ""] = x.split("\u0000"); return { section, label }; }), extra: extra.map((x) => (x.section && !pageTitles.has(x.section) ? { ...x, section: undefined } : x)), ...(newPage.length ? { extraTitle: sectionTitle } : {}), rename: Object.entries(rename).filter(([id, v]) => v.trim() && v.trim() !== id.split("\u0000")[1]).map(([id, v]) => { const [section = "", label = ""] = id.split("\u0000"); return { section, label, to: v.trim() }; }), limits: (t.template_sections).flatMap((s) => s.template_fields.filter((f) => !isFileField(f.field_type) && limitEdit[k(s.title, f.label)] !== undefined && limitOf(s.title, f.label, f.char_limit) !== f.char_limit).map((f) => ({ section: s.title, label: f.label, limit: limitOf(s.title, f.label, f.char_limit) }))), ...(repeat.size ? { repeatable: [...repeat] } : {}), help: t0!.template_sections.flatMap((s) => s.template_fields.filter((f) => helpEdit[k(s.title, f.label)] !== undefined && (helpEdit[k(s.title, f.label)]!.trim() || null) !== (f.help_text ?? null)).map((f) => ({ section: s.title, label: f.label, help: helpEdit[k(s.title, f.label)]!.trim() }))), ...(pOrder.length ? { pageOrder: pOrder } : {}), fieldOrder: Object.entries(fOrder).map(([section, labels]) => ({ section, labels })) } });
      await Promise.all([qc.invalidateQueries({ queryKey: ["requests"] }), qc.invalidateQueries({ queryKey: workspaceKey })]);
      done.current = true;
      nav({ to: "/app/requests/$id", params: { id: r.id } });
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  const dirty = !!(form.client.trim() || form.clientEmail.trim() || form.title.trim() || skip.size || extra.length || Object.keys(rename).length || Object.keys(limitEdit).length || repeat.size || draft.label.trim());
  useBlocker({ shouldBlockFn: () => dirty && !done.current && !window.confirm("Leave this page? The request you started won't be saved."), enableBeforeUnload: () => dirty && !done.current });
  const missing = !form.client.trim() ? "Add the client name to continue." : !/^\S+@\S+\.\S+$/.test(form.clientEmail) ? "Add a valid client email to continue." : !form.title.trim() ? "Add a project title to continue." : kept === 0 ? "Keep at least one question." : form.deadline && form.deadline < new Date().toISOString().slice(0, 10) ? "Pick a deadline from today onwards." : badLimit ? "Character limits must be between 1 and 20000, or blank for no limit." : draft.label.trim() ? `Add or clear "${draft.label.trim()}" in ${target ?? "your new page"} first.` : "";
  if (templates.isLoading) return <div className="space-y-3"><div className="h-8 w-48 animate-pulse rounded-md bg-muted" /><div className="grid grid-cols-2 gap-2">{[0,1,2,3].map((i) => <div key={i} className="h-16 animate-pulse rounded-md border border-border bg-muted/60" />)}</div></div>;
  const alert = planAlert(org);
  if (!canCreateRequests(alert)) return (
    <Card className="mx-auto max-w-lg space-y-3 p-6">
      <h1 className="font-display text-section">{alert.kind === "expired" ? "Your 14-day trial has ended" : "Your plan is inactive"}</h1>
      <p className="text-sm text-muted-foreground">Choose a plan to start collecting content for new clients. Your open requests, answers and exports stay exactly where they are.</p>
      <Link to="/app/billing" className="btn-primary inline-flex h-9 items-center rounded-md px-4 text-sm font-medium hover:opacity-90">Choose a plan</Link>
    </Card>
  );
  if (templates.error) return <Card><p className="text-sm text-destructive">{friendlyError(templates.error)}</p></Card>;

  const extraRow = (x: (typeof extra)[number], i: number) => {
    const g = group(i); const pos = g.indexOf(i);
    return (
              <li key={i} className={"grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-border py-1.5 " + (editing === i ? "bg-muted/40" : "")}>
                <span className="flex flex-col"><button type="button" onClick={() => move(i, -1)} disabled={pos === 0 || editing !== null} className="text-xs leading-none text-muted-foreground hover:text-foreground disabled:opacity-30" aria-label={`Move ${x.label} up`}>▲</button><button type="button" onClick={() => move(i, 1)} disabled={pos === g.length - 1 || editing !== null} className="text-xs leading-none text-muted-foreground hover:text-foreground disabled:opacity-30" aria-label={`Move ${x.label} down`}>▼</button></span>
                <button type="button" onClick={() => editExtra(i)} className="min-w-0 text-left hover:underline" aria-label={`Edit ${x.label}`}>{x.label}<span className="ml-1 text-xs tabular-nums text-muted-foreground">{x.type === "image" || x.type === "file" ? "files" : x.type === "textarea" ? "long text" : x.type === "select" ? `choice: ${(x.options ?? []).join(" / ")}` : "text"}{x.limit ? ` · ${x.limit} chars` : ""}{x.required ? " · required" : " · optional"}</span>{x.help && <span className="block text-xs text-muted-foreground">{x.help}</span>}</button>
                <button type="button" onClick={() => { setExtra(extra.filter((_, j) => j !== i)); if (editing === i) cancelEdit(); }} className="text-xs text-muted-foreground hover:text-destructive" aria-label={`Remove ${x.label}`}>Remove</button>
              </li>
    );
  };
  const draftForm = () => (
          <div className="mt-3 space-y-2 rounded-md border border-border p-3">
            <p className="text-xs font-medium">{editing !== null ? "Edit question" : target ? `New question in ${target}` : "New question"}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <input className={inputClass} placeholder="Question, e.g. Opening hours" aria-label="Question" value={draft.label} maxLength={200} onChange={(e) => setDraft({ ...draft, label: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addExtra(); } }} />
              <select className={inputClass + " w-full sm:w-28"} value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as typeof draft.type })} aria-label="Answer type">
                <option value="text">Short text</option><option value="textarea">Long text</option><option value="image">Images</option><option value="file">Files</option><option value="select">Choice</option>
              </select>
            </div>
            <input className={inputClass} placeholder="Note for the client (optional), e.g. Weekdays and weekends" aria-label="Note for the client" value={draft.help} maxLength={300} onChange={(e) => setDraft({ ...draft, help: e.target.value })} />
            {(draft.type === "text" || draft.type === "textarea") && <input className={inputClass} type="number" min={1} max={20000} placeholder="Character limit (optional), e.g. 60" value={draft.limit} onChange={(e) => setDraft({ ...draft, limit: e.target.value })} aria-label="Character limit" />}
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={draft.required} onChange={(e) => setDraft({ ...draft, required: e.target.checked })} className="h-3.5 w-3.5 accent-primary" />Required — shown to the client with a *</label>
            {draft.type === "select" && <input className={inputClass} placeholder="Options, separated by commas, e.g. Yes, No, Not sure" aria-label="Options" value={draft.options} maxLength={1000} onChange={(e) => setDraft({ ...draft, options: e.target.value })} />}
            {draft.type === "select" && badOptions() && draft.options.trim() && <p className="text-xs text-destructive" role="status">Add at least 2 different options, separated by commas.</p>}
            {dupLabel() && <p className="text-xs text-destructive" role="status">This page already has a question with that name.</p>}
            <div className="flex justify-end gap-2">
              {editing !== null && <Btn variant="outline" onClick={cancelEdit}>Cancel</Btn>}
              {editing === null && target && <Btn variant="outline" onClick={() => { setTarget(null); setDraft({ ...draft, label: "", help: "", limit: "", options: "", required: false }); }}>Cancel</Btn>}
              <Btn onClick={addExtra} disabled={!draft.label.trim() || dupLabel() || badOptions() || (editing === null && extra.length >= 30)}>{editing !== null ? "Save question" : "Add question"}</Btn>
            </div>
          </div>
  );
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
      <div className="space-y-4">
        <div><h1 className="font-display text-title">New request</h1></div>
        {[{ key: "own", title: "Your templates", items: list.filter((x) => x.org_id) }, { key: "starter", title: "Starter templates", items: list.filter((x) => !x.org_id) }].map((grp) => (
        <section key={grp.key} className="space-y-2" aria-label={grp.title}>
          <p className="eyebrow">{grp.title}</p>
          {grp.key === "own" && grp.items.length === 0 && <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">No saved templates yet. Adjust a starter below, then use "Save as your template" to reuse it with your next client.</p>}
        {grp.items.length > 0 && <div className="grid grid-cols-2 gap-2">
          {grp.items.map((x) => (
            <div key={x.id} className="relative">
              <button type="button" aria-pressed={t?.id === x.id} onClick={() => { if (t?.id === x.id) return; if ((skip.size > 0 || extra.length > 0 || Object.keys(rename).length > 0 || Object.keys(limitEdit).length > 0 || Object.keys(helpEdit).length > 0 || Object.keys(fOrder).length > 0 || pOrder.length > 0) && !window.confirm("Switch template? Your changes to the current questions will be lost.")) return; setTplId(x.id); setSkip(new Set()); setExtra([]); setEditing(null); setRename({}); setLimitEdit({}); setHelpEdit({}); setFOrder({}); setPOrder([]); setRepeat(new Set()); setTarget(null); }} className={"h-full w-full rounded-md border p-3 text-left text-sm shadow-card transition-colors " + (t?.id === x.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card hover:border-foreground/20 hover:bg-muted")}>
                <span className={"font-semibold" + (x.org_id ? " pr-12" : "")}>{x.name}</span>{t?.id === x.id && !x.org_id && <span aria-hidden className="absolute right-2.5 top-2.5 grid size-4 place-items-center rounded-full bg-primary text-xs text-primary-foreground">✓</span>}<br /><span className="text-muted-foreground">{x.org_id ? "Your template" : x.description}</span><br /><span className="mt-1 inline-block text-xs tabular-nums text-muted-foreground">{x.template_sections.length} {x.template_sections.length === 1 ? "page" : "pages"} · {x.template_sections.reduce((n, s) => n + s.template_fields.length, 0)} fields</span>
              </button>
              {x.org_id && <button onClick={() => { if (window.confirm(`Delete the template "${x.name}"? Requests already created keep their questions.`)) void removeTpl(x.id); }} className="absolute right-2 top-2 text-xs text-muted-foreground hover:text-destructive" aria-label={`Delete template ${x.name}`}>Delete</button>}
            </div>
          ))}
        </div>}
        </section>
        ))}
        <Card className="space-y-3">
          <label className="block text-sm text-muted-foreground">Client name<input className={inputClass + " mt-1"} placeholder="e.g. Halden Architects" value={form.client} maxLength={160} onChange={(e) => setForm({ ...form, client: e.target.value })} /></label>
          <label className="block text-sm text-muted-foreground">Client email<input className={inputClass + " mt-1"} type="email" placeholder="name@client.com" value={form.clientEmail} onChange={(e) => setForm({ ...form, clientEmail: e.target.value.trim() })} /></label>
          <label className="block text-sm text-muted-foreground">Project title<input className={inputClass + " mt-1"} placeholder="e.g. Website redesign" value={form.title} maxLength={200} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <label className="block text-sm text-muted-foreground">Deadline<input className={inputClass + " mt-1"} type="date" min={new Date().toISOString().slice(0, 10)} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
          <div className="flex flex-wrap gap-1.5" aria-label="Quick deadline">
            {[7, 14, 30].map((d) => { const v = new Date(Date.now() + d * 864e5).toISOString().slice(0, 10); return <button key={d} type="button" onClick={() => setForm({ ...form, deadline: v })} className={"rounded-md border px-2.5 py-1 text-xs transition-colors " + (form.deadline === v ? "border-primary bg-primary/5 text-foreground" : "border-border text-muted-foreground hover:bg-muted")}>In {d} days</button>; })}
          </div>
          {error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error} Existing requests keep receiving content.</p>}
          <Btn className="w-full" disabled={busy || !t || !form.client.trim() || !form.title.trim() || !/^\S+@\S+\.\S+$/.test(form.clientEmail) || !!missing} onClick={submit}>{busy ? "Creating…" : "Create request and generate link"}</Btn>
          <p className="text-center text-xs text-muted-foreground">You get a link to share. Nothing is emailed to your client yet.</p>
          {!busy && missing && <p className="text-center text-xs text-muted-foreground" role="status">{missing}</p>}
        </Card>
      </div>
      <Card>
        <div className="mb-3 inline-flex rounded-md border border-border p-0.5 text-xs" role="tablist">
          {(["edit", "preview"] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={"rounded px-3 py-1 font-medium transition-colors " + (view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{v === "edit" ? "Fields" : "Client preview"}</button>
          ))}
        </div>
        {view === "preview" ? <ClientPreview org={org} branding={showBranding} client={form.client} title={form.title} deadline={form.deadline} sections={(t?.template_sections ?? []).map((s) => ({ title: s.title, repeat: repeat.has(s.title), fields: s.template_fields.filter((f) => !skip.has(k(s.title, f.label))).map((f) => ({ label: shown(s.title, f.label).trim() || f.label, required: !!f.is_required, file: isFileField(f.field_type), help: f.help_text ?? "", long: f.field_type === "textarea", limit: isFileField(f.field_type) || f.field_type === "select" ? null : limitOf(s.title, f.label, f.char_limit), ...(f.field_type === "select" && f.allowed_mime?.length ? { options: f.allowed_mime } : {}) })).concat(extra.filter((x) => x.section === s.title).map((x) => ({ label: x.label, required: !!x.required, file: x.type === "image" || x.type === "file", help: x.help, long: x.type === "textarea", limit: x.limit ?? null, ...(x.options?.length ? { options: x.options } : {}) }))) })).concat(newPage.length ? [{ title: sectionTitle, repeat: false, fields: newPage.map((x) => ({ label: x.label, required: !!x.required, file: x.type === "image" || x.type === "file", help: x.help, long: x.type === "textarea", limit: x.limit ? Number(x.limit) : null, ...(x.options?.length ? { options: x.options } : {}) })) }] : []).filter((s) => s.fields.length)} /> : <>
        <div className="mb-3 flex items-baseline justify-between"><p className="eyebrow">The client will fill in</p><span className="text-xs tabular-nums text-muted-foreground">{kept} fields</span></div>
        <p className="mb-3 text-xs text-muted-foreground">Untick what you don't need, click any question to reword it or add a note, and use the arrows to change the order. Set Max chars to match the space in your layout, or leave it empty for no limit.</p>
        {t?.template_sections.map((s, si) => (
          <div key={s.id} className="mb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex min-w-0 items-center gap-1.5 font-display text-section"><span className="flex shrink-0 gap-0.5"><button type="button" onClick={() => movePage(s.title, -1)} disabled={si === 0} className="rounded px-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30" aria-label={`Move page ${s.title} up`}>▲</button><button type="button" onClick={() => movePage(s.title, 1)} disabled={si === (t?.template_sections.length ?? 1) - 1} className="rounded px-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30" aria-label={`Move page ${s.title} down`}>▼</button></span><span className="min-w-0 truncate">{s.title}</span></p>
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <input type="checkbox" checked={repeat.has(s.title)} onChange={() => setRepeat((prev) => { const n = new Set(prev); if (n.has(s.title)) n.delete(s.title); else n.add(s.title); return n; })} className="h-3.5 w-3.5 accent-primary" />
                Client can add more of this page
              </label>
            </div>
            <ul className="mt-1 text-sm">
              {s.template_fields.map((fl, fi) => {
                const off = skip.has(k(s.title, fl.label));
                return (
                  <li key={fl.id} className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-start gap-x-2 border-b border-border py-2 sm:grid-cols-[auto_auto_minmax(0,1fr)_auto] sm:items-center">
                    <span className="mt-0.5 flex flex-col sm:mt-0"><button type="button" onClick={() => moveField(s.title, fl.label, -1)} disabled={fi === 0} className="text-xs leading-none text-muted-foreground hover:text-foreground disabled:opacity-30" aria-label={`Move ${fl.label} up`}>▲</button><button type="button" onClick={() => moveField(s.title, fl.label, 1)} disabled={fi === s.template_fields.length - 1} className="text-xs leading-none text-muted-foreground hover:text-foreground disabled:opacity-30" aria-label={`Move ${fl.label} down`}>▼</button></span>
                    <input type="checkbox" checked={!off} onChange={() => toggle(s.title, fl.label)} aria-label={`Include ${fl.label}`} className="mt-1.5 h-3.5 w-3.5 accent-primary sm:mt-0" />
                    <div className="min-w-0">
                      {off ? <span className="block px-1 py-0.5 text-muted-foreground line-through">{fl.label}</span> : <span className="group flex items-center gap-1 rounded focus-within:bg-muted hover:bg-muted"><input aria-label={`Question text for ${fl.label}`} className="min-w-0 flex-1 cursor-text bg-transparent px-1 py-0.5 outline-hidden" value={shown(s.title, fl.label)} maxLength={200} onChange={(e) => setRename({ ...rename, [k(s.title, fl.label)]: e.target.value })} /><Pencil aria-hidden className="mr-1 size-3 shrink-0 text-muted-foreground/60" /></span>}
                      <span className="block px-1 text-xs text-muted-foreground">{isFileField(fl.field_type) ? (fl.field_type === "image" ? "Images" : "Files") : (fl.field_type === "textarea" ? "Long text" : fl.field_type === "select" ? "Choice" : "Short text")}</span>
                      {!off && <input aria-label={`Note for the client on ${fl.label}`} placeholder="+ Add a note for the client" maxLength={300} value={fl.help_text ?? ""} onChange={(e) => setHelpEdit({ ...helpEdit, [k(s.title, fl.label)]: e.target.value })} className="mt-0.5 w-full rounded bg-transparent px-1 py-0.5 text-xs text-muted-foreground outline-hidden placeholder:text-muted-foreground/60 hover:bg-muted focus:bg-muted focus:text-foreground" />}
                    </div>
                    {!isFileField(fl.field_type) && !off && (() => { const key = k(s.title, fl.label); const v = limitEdit[key] ?? (fl.char_limit ? String(fl.char_limit) : ""); const bad = limitEdit[key] !== undefined && v.trim() !== "" && !(Number(v) >= 1 && Number(v) <= 20000); return (
                      <label className="col-start-3 mt-1 flex w-fit items-center gap-1.5 text-xs text-muted-foreground sm:col-start-4 sm:mt-0">
                        Max
                        <input type="number" min={1} max={20000} inputMode="numeric" aria-label={`Character limit for ${fl.label}`} title="Character limit, blank for none" placeholder="None" value={v} onChange={(e) => setLimitEdit({ ...limitEdit, [key]: e.target.value })} className={"h-7 w-16 rounded-md border bg-background px-1.5 text-right text-foreground tabular-nums outline-hidden focus:ring-1 focus:ring-ring " + (bad ? "border-destructive" : "border-input")} />
                        chars
                      </label>
                    ); })()}
                  </li>
                );
              })}
            </ul>
            {extra.some((x) => x.section === s.title) && <ul className="text-sm">{extra.map((x, i) => (x.section === s.title ? extraRow(x, i) : null))}</ul>}
            {target === s.title || (editing !== null && extra[editing]?.section === s.title) ? draftForm() : <button type="button" onClick={() => { setEditing(null); setTarget(s.title); setDraft({ ...draft, label: "", help: "", limit: "", options: "", required: false }); }} className="mt-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">+ Add question to this page</button>}
          </div>
        ))}
        {!(target === null && (pageOpen || newPage.length > 0 || draft.label.trim() || (editing !== null && (!extra[editing]?.section || !pageTitles.has(extra[editing]!.section!))))) ? <button type="button" onClick={() => { setEditing(null); setTarget(null); setPageOpen(true); setDraft({ ...draft, label: "", help: "", limit: "", options: "", required: false }); }} className="mt-2 text-xs font-medium text-muted-foreground hover:text-foreground">+ Add a new page</button> : <div className="mt-2">
          <p className="font-display text-section">Add a new page</p>
          <p className="mt-1 text-xs text-muted-foreground">For questions that don't belong to any page above.</p>
          <label className="mt-2 block text-xs text-muted-foreground">Page name the client sees
            <input className={inputClass + " mt-1"} value={extraTitle} maxLength={80} onChange={(e) => setExtraTitle(e.target.value)} placeholder="e.g. Contact details" />
          </label>
          <ul className="mt-2 text-sm">
            {extra.map((x, i) => (!x.section || !pageTitles.has(x.section) ? extraRow(x, i) : null))}
          </ul>
          {target === null && (editing === null || !extra[editing]?.section || !pageTitles.has(extra[editing]!.section!)) ? draftForm() : null}
        </div>}
        <div className="mt-5 border-t border-border pt-4">
          <p className="font-display text-section">Save as your template</p>
          <p className="mb-2 text-xs text-muted-foreground">Keep these questions to reuse with your next client.</p>
          <div className="flex gap-2">
            <input className={inputClass + " flex-1"} placeholder="e.g. Restaurant site" value={tplName} maxLength={80} onChange={(e) => setTplName(e.target.value)} aria-label="Template name" />
            <Btn variant="outline" onClick={saveTpl} disabled={!org || !tplName.trim() || kept === 0}>Save</Btn>
          </div>
          {tplMsg && <p className="mt-2 text-xs text-muted-foreground" role="status">{tplMsg}</p>}
        </div>
        </>}
      </Card>
    </div>
  );
}

type PreviewSection = { title: string; repeat?: boolean; fields: Array<{ label: string; required?: boolean; file: boolean; help: string; long: boolean; limit: number | null; options?: string[] }> };

function ClientPreview({ org, branding, client, title, deadline, sections }: { branding: boolean; org: { name: string; logo_url?: string | null; brand_color?: string | null } | undefined; client: string; title: string; deadline: string; sections: PreviewSection[] }) {
  const color = /^#[0-9a-f]{6}$/i.test(org?.brand_color ?? "") ? org!.brand_color! : null;
  const logo = /^https:\/\//.test(org?.logo_url ?? "") ? org!.logo_url! : null;
  const agency = org?.name ?? "Your agency";
  const [page, setPage] = useState(0);
  const cur = Math.min(page, Math.max(sections.length - 1, 0));
  const s = sections[cur];
  const last = cur >= sections.length - 1;
  const brandStyle = color ? ({ "--primary": color, "--ring": color, "--primary-foreground": readableTextOn(color) } as React.CSSProperties) : undefined;
  return (
    <div className="surface-sheet overflow-hidden rounded-xl border border-border bg-background" style={brandStyle}>
      <PortalHeader compact mark={<PortalMark logo={logo} name={agency} color={color} />} agency={agency}
        context={`For ${client.trim() || "your client"}${deadline ? ` · due ${fmtDate(deadline)}` : ""}`}
        title={title.trim() || "Project title"} pct={0} titleAs="h2" />
      {sections.length === 0 && <p className="px-4 py-6 text-sm text-muted-foreground">No questions selected.</p>}
      {sections.length > 0 && <PortalTabs label="Preview pages" current={cur} onSelect={setPage} items={sections.map((x, i) => ({ key: `${i}-${x.title}`, title: x.title, done: 0, total: x.fields.length }))} />}
      {s && (
        <div className="px-4 py-5">
          <p className="text-base font-medium">{s.title}</p>
          {s.fields.map((f, i) => (
            <div key={i} className="border-t border-border py-4 first-of-type:border-0 first-of-type:pt-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><p className="min-w-0 text-sm font-medium">{f.label}{f.required && <span className="text-destructive"> *</span>}</p><Badge s="empty" /></div>
              {f.help && <p className="text-meta mt-0.5">{f.help}</p>}
              {f.file
                ? <div className={dropzoneClass + " mt-2 cursor-default py-5"}><UploadCloud className="size-5 text-muted-foreground" aria-hidden />Choose files<span className="text-xs font-normal text-muted-foreground">Images are converted to WebP</span></div>
                : f.options ? <ChoiceList name={`preview-${i}`} options={f.options} value="" disabled />
                : f.long ? <textarea disabled rows={3} aria-label={f.label} className={inputClass + " mt-2 resize-none disabled:cursor-default"} /> : <input disabled aria-label={f.label} className={inputClass + " mt-2 disabled:cursor-default"} />}
              {f.limit ? <div className="mt-1.5 flex justify-end"><LimitCounter count={0} limit={f.limit} /></div> : null}
            </div>
          ))}
          {s.repeat && <div className="border-t border-border pt-4"><span className="btn-quiet inline-block rounded-md px-3 py-1.5 text-sm font-medium">+ Add another {s.title}</span></div>}
        </div>
      )}
      {sections.length > 0 && (
        <div className="flex items-center gap-2 border-t border-border bg-muted/30 px-4 py-3">
          <button type="button" disabled={cur === 0} onClick={() => setPage(cur - 1)} className="btn-quiet rounded-md px-3 py-2 text-sm font-medium disabled:opacity-40">← Previous</button>
          <button type="button" onClick={() => { if (!last) setPage(cur + 1); }} className="btn-primary ml-auto rounded-md px-4 py-2 text-sm font-medium">{last ? `Send to ${agency}` : "Next page →"}</button>
        </div>
      )}
      {branding && <PoweredBy />}
    </div>
  );
}
