import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { getSupabase } from "@/lib/supabase-browser";
import { createRequest, deleteTemplate, saveTemplate } from "@/lib/api.functions";
import { friendlyError, isFileField } from "@/lib/lockcopy";
import { canCreateRequests, planAlert } from "@/lib/trial";
import { useWorkspace, workspaceKey } from "@/lib/workspace";
import { Btn, Card, inputClass } from "@/components/ui-bits";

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
  template_sections: Array<{ id: string; title: string; order_index: number; template_fields: Array<{ id: string; label: string; field_type: string; order_index: number; help_text: string | null; char_limit: number | null }> }>;
};

async function loadTemplates(): Promise<TemplateRow[]> {
  const { data, error } = await getSupabase()
    .from("templates")
    .select("id, name, description, org_id, template_sections(id, title, order_index, template_fields(id, label, field_type, order_index, help_text, char_limit))")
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
  const [extra, setExtra] = useState<Array<{ label: string; help: string; type: "text" | "textarea" | "image" | "file"; limit?: number }>>([]);
  const [extraTitle, setExtraTitle] = useState("Extra questions");
  const [editing, setEditing] = useState<number | null>(null);
  const [rename, setRename] = useState<Record<string, string>>({});
  const [repeat, setRepeat] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState({ label: "", help: "", limit: "", type: "text" as "text" | "textarea" | "image" | "file" });
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const org = useWorkspace().data?.org ?? undefined;
  const list = templates.data ?? [];
  const t = list.find((x) => x.id === tplId) ?? list[0];
  const k = (sec: string, label: string) => `${sec}\u0000${label}`;
  const kept = (t?.template_sections ?? []).reduce((n, s) => n + s.template_fields.filter((f) => !skip.has(k(s.title, f.label))).length, 0) + extra.length;
  const toggle = (sec: string, label: string) => setSkip((prev) => { const n = new Set(prev); const id = k(sec, label); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const addExtra = () => { if (!draft.label.trim()) return; const lim = Number(draft.limit); const item = { label: draft.label.trim(), help: draft.help.trim(), type: draft.type, ...(lim > 0 && (draft.type === "text" || draft.type === "textarea") ? { limit: Math.min(20000, Math.round(lim)) } : {}) }; setExtra(editing !== null && editing < extra.length ? extra.map((x, j) => (j === editing ? item : x)) : [...extra, item]); setEditing(null); setDraft({ ...draft, label: "", help: "", limit: "" }); };
  const editExtra = (i: number) => { const x = extra[i]; if (!x) return; setEditing(i); setDraft({ label: x.label, help: x.help, type: x.type, limit: x.limit ? String(x.limit) : "" }); };
  const cancelEdit = () => { setEditing(null); setDraft({ ...draft, label: "", help: "", limit: "" }); };
  const sectionTitle = extraTitle.trim() || "Extra questions";
  const move = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= extra.length) return; const n = [...extra]; [n[i], n[j]] = [n[j]!, n[i]!]; setExtra(n); };
  const shown = (sec: string, label: string) => rename[k(sec, label)] ?? label;
  const [tplName, setTplName] = useState("");
  const [tplMsg, setTplMsg] = useState("");
  const asType = (x: string): "text" | "textarea" | "image" | "file" => (x === "textarea" || x === "image" || x === "file" ? x : "text");
  const currentSections = () =>
    (t?.template_sections ?? [])
      .map((s) => ({ title: s.title, fields: s.template_fields.filter((f) => !skip.has(k(s.title, f.label))).map((f) => ({ label: (shown(s.title, f.label).trim() || f.label), type: asType(f.field_type), ...(f.help_text ? { help: f.help_text } : {}), ...(f.char_limit ? { limit: f.char_limit } : {}) })) }))
      .concat(extra.length ? [{ title: sectionTitle, fields: extra.map((x) => ({ label: x.label, type: x.type, ...(x.help ? { help: x.help } : {}), ...(x.limit ? { limit: x.limit } : {}) })) }] : [])
      .filter((s) => s.fields.length);
  const saveTpl = async () => {
    if (!org || !tplName.trim()) return;
    setTplMsg("");
    try {
      const r = await saveTemplate({ data: { orgId: org.id, name: tplName.trim(), sections: currentSections() } });
      await qc.invalidateQueries({ queryKey: ["templates"] });
      setTplId(r.id); setSkip(new Set()); setExtra([]); setEditing(null); setRename({}); setTplName("");
      setTplMsg("Saved. It's now in your templates.");
    } catch (e) { setTplMsg(friendlyError(e)); }
  };
  const removeTpl = async (id: string) => {
    try {
      await deleteTemplate({ data: { templateId: id } });
      await qc.invalidateQueries({ queryKey: ["templates"] });
      setTplId(null); setSkip(new Set()); setRepeat(new Set());
    } catch (e) { setTplMsg(friendlyError(e)); }
  };

  const submit = async () => {
    if (!t) return;
    setBusy(true);
    setError("");
    try {
      const r = await createRequest({ data: { templateId: t.id, title: form.title, clientName: form.client, clientEmail: form.clientEmail, dueDate: form.deadline, skip: [...skip].map((x) => { const [section = "", label = ""] = x.split("\u0000"); return { section, label }; }), extra, ...(extra.length ? { extraTitle: sectionTitle } : {}), rename: Object.entries(rename).filter(([id, v]) => v.trim() && v.trim() !== id.split("\u0000")[1]).map(([id, v]) => { const [section = "", label = ""] = id.split("\u0000"); return { section, label, to: v.trim() }; }), ...(repeat.size ? { repeatable: [...repeat] } : {}) } });
      await Promise.all([qc.invalidateQueries({ queryKey: ["requests"] }), qc.invalidateQueries({ queryKey: workspaceKey })]);
      nav({ to: "/app/requests/$id", params: { id: r.id } });
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  const missing = !form.client.trim() ? "Add the client name to continue." : !/^\S+@\S+\.\S+$/.test(form.clientEmail) ? "Add a valid client email to continue." : !form.title.trim() ? "Add a project title to continue." : kept === 0 ? "Keep at least one question." : "";
  if (templates.isLoading) return <div className="space-y-3"><div className="h-8 w-48 animate-pulse rounded-md bg-muted" /><div className="grid grid-cols-2 gap-2">{[0,1,2,3].map((i) => <div key={i} className="h-16 animate-pulse rounded-md border border-border bg-muted/60" />)}</div></div>;
  const alert = planAlert(org);
  if (!canCreateRequests(alert)) return (
    <Card className="mx-auto max-w-lg space-y-3 p-6">
      <h1 className="font-display text-2xl font-semibold tracking-[-0.02em]">{alert.kind === "expired" ? "Your 14-day trial has ended" : "Your plan is inactive"}</h1>
      <p className="text-sm text-muted-foreground">Choose a plan to start collecting content for new clients. Your open requests, answers and exports stay exactly where they are.</p>
      <Link to="/app/billing" className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-btn hover:opacity-90">Choose a plan</Link>
    </Card>
  );
  if (templates.error) return <Card><p className="text-sm text-destructive">{friendlyError(templates.error)}</p></Card>;

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
      <div className="space-y-4">
        <h1 className="font-display text-[2rem] font-semibold leading-tight tracking-[-0.03em]">New request</h1>
        <div className="grid grid-cols-2 gap-2">
          {list.map((x) => (
            <div key={x.id} className="relative">
              <button type="button" aria-pressed={t?.id === x.id} onClick={() => { if (t?.id === x.id) return; if ((skip.size > 0 || extra.length > 0 || Object.keys(rename).length > 0) && !window.confirm("Switch template? Your changes to the current questions will be lost.")) return; setTplId(x.id); setSkip(new Set()); setExtra([]); setEditing(null); setRename({}); }} className={"h-full w-full rounded-md border p-3 text-left text-sm shadow-card transition-colors " + (t?.id === x.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card hover:border-foreground/20 hover:bg-muted")}>
                <span className={"font-semibold" + (x.org_id ? " pr-12" : "")}>{x.name}</span>{t?.id === x.id && !x.org_id && <span aria-hidden className="absolute right-2.5 top-2.5 grid size-4 place-items-center rounded-full bg-primary text-[10px] text-primary-foreground">✓</span>}<br /><span className="text-muted-foreground">{x.org_id ? "Your template" : x.description}</span><br /><span className="mt-1 inline-block font-mono text-[10px] text-muted-foreground">{x.template_sections.length} {x.template_sections.length === 1 ? "page" : "pages"} · {x.template_sections.reduce((n, s) => n + s.template_fields.length, 0)} fields</span>
              </button>
              {x.org_id && <button onClick={() => { if (window.confirm(`Delete the template "${x.name}"? Requests already created keep their questions.`)) void removeTpl(x.id); }} className="absolute right-2 top-2 text-[11px] text-muted-foreground hover:text-destructive" aria-label={`Delete template ${x.name}`}>Delete</button>}
            </div>
          ))}
        </div>
        <Card className="space-y-3">
          <input className={inputClass} placeholder="Client name" value={form.client} maxLength={160} onChange={(e) => setForm({ ...form, client: e.target.value })} />
          <input className={inputClass} type="email" placeholder="Client email" value={form.clientEmail} onChange={(e) => setForm({ ...form, clientEmail: e.target.value })} />
          <input className={inputClass} placeholder="Project title" value={form.title} maxLength={200} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <label className="block text-sm text-muted-foreground">Deadline<input className={inputClass + " mt-1"} type="date" min={new Date().toISOString().slice(0, 10)} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
          <div className="flex flex-wrap gap-1.5" aria-label="Quick deadline">
            {[7, 14, 30].map((d) => { const v = new Date(Date.now() + d * 864e5).toISOString().slice(0, 10); return <button key={d} type="button" onClick={() => setForm({ ...form, deadline: v })} className={"rounded-md border px-2.5 py-1 text-xs transition-colors " + (form.deadline === v ? "border-primary bg-primary/5 text-foreground" : "border-border text-muted-foreground hover:bg-muted")}>In {d} days</button>; })}
          </div>
          {error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error} Existing requests keep receiving content.</p>}
          <Btn className="w-full" disabled={busy || !t || !form.client.trim() || !form.title.trim() || !/^\S+@\S+\.\S+$/.test(form.clientEmail) || kept === 0 || (!!form.deadline && form.deadline < new Date().toISOString().slice(0, 10))} onClick={submit}>{busy ? "Creating…" : "Create request and generate link"}</Btn>
          {!busy && missing && <p className="text-center text-xs text-muted-foreground" role="status">{missing}</p>}
        </Card>
      </div>
      <Card>
        <div className="mb-3 inline-flex rounded-md border border-border p-0.5 text-xs" role="tablist">
          {(["edit", "preview"] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={"rounded px-3 py-1 font-medium transition-colors " + (view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{v === "edit" ? "Fields" : "Client preview"}</button>
          ))}
        </div>
        {view === "preview" ? <ClientPreview org={org} client={form.client} title={form.title} deadline={form.deadline} sections={(t?.template_sections ?? []).map((s) => ({ title: s.title, fields: s.template_fields.filter((f) => !skip.has(k(s.title, f.label))).map((f) => ({ label: shown(s.title, f.label), file: isFileField(f.field_type), help: f.help_text ?? "", long: f.field_type === "textarea", limit: isFileField(f.field_type) ? null : f.char_limit })) })).concat(extra.length ? [{ title: sectionTitle, fields: extra.map((x) => ({ label: x.label, file: x.type === "image" || x.type === "file", help: x.help, long: x.type === "textarea", limit: x.limit ? Number(x.limit) : null })) }] : []).filter((s) => s.fields.length)} /> : <>
        <div className="mb-3 flex items-baseline justify-between"><p className="eyebrow">The client will fill in</p><span className="font-mono text-xs text-muted-foreground">{kept} fields</span></div>
        <p className="mb-3 text-xs text-muted-foreground">Untick what you don't need, click a question to reword it, or add your own below.</p>
        {t?.template_sections.map((s) => (
          <div key={s.id} className="mb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-lg font-semibold">{s.title}</p>
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <input type="checkbox" checked={repeat.has(s.title)} onChange={() => setRepeat((prev) => { const n = new Set(prev); if (n.has(s.title)) n.delete(s.title); else n.add(s.title); return n; })} className="h-3.5 w-3.5 accent-primary" />
                Client can add more of this page
              </label>
            </div>
            <ul className="mt-1 text-sm">
              {s.template_fields.map((fl) => {
                const off = skip.has(k(s.title, fl.label));
                return (
                  <li key={fl.id} className="border-b border-border">
                    <label className="flex cursor-pointer items-center gap-2 py-1.5">
                      <input type="checkbox" checked={!off} onChange={() => toggle(s.title, fl.label)} className="h-3.5 w-3.5 accent-primary" />
                      {off ? <span className="flex-1 text-muted-foreground line-through">{fl.label}</span> : <input aria-label={`Question text for ${fl.label}`} className="flex-1 cursor-text rounded bg-transparent px-1 py-0.5 outline-none hover:bg-muted focus:bg-muted focus:ring-1 focus:ring-ring" value={shown(s.title, fl.label)} maxLength={200} onClick={(e) => e.preventDefault()} onChange={(e) => setRename({ ...rename, [k(s.title, fl.label)]: e.target.value })} />}
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{isFileField(fl.field_type) ? (fl.field_type === "image" ? "images" : "files") : (fl.field_type === "textarea" ? "long text" : "text")}{!isFileField(fl.field_type) && fl.char_limit ? ` · ${fl.char_limit} chars` : ""}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <div className="mt-2">
          <p className="font-display text-lg font-semibold">Your own questions</p>
          <label className="mt-2 block text-xs text-muted-foreground">Page name the client sees
            <input className={inputClass + " mt-1"} value={extraTitle} maxLength={80} onChange={(e) => setExtraTitle(e.target.value)} placeholder="e.g. Contact details" />
          </label>
          <ul className="mt-2 text-sm">
            {extra.map((x, i) => (
              <li key={i} className={"grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-border py-1.5 " + (editing === i ? "bg-muted/40" : "")}>
                <span className="flex flex-col"><button type="button" onClick={() => move(i, -1)} disabled={i === 0 || editing !== null} className="text-[10px] leading-none text-muted-foreground hover:text-foreground disabled:opacity-30" aria-label={`Move ${x.label} up`}>▲</button><button type="button" onClick={() => move(i, 1)} disabled={i === extra.length - 1 || editing !== null} className="text-[10px] leading-none text-muted-foreground hover:text-foreground disabled:opacity-30" aria-label={`Move ${x.label} down`}>▼</button></span>
                <button type="button" onClick={() => editExtra(i)} className="min-w-0 text-left hover:underline" aria-label={`Edit ${x.label}`}>{x.label}<span className="ml-1 font-mono text-[10px] text-muted-foreground">{x.type === "image" || x.type === "file" ? "files" : x.type === "textarea" ? "long text" : "text"}{x.limit ? ` · ${x.limit} chars` : ""}</span>{x.help && <span className="block text-xs text-muted-foreground">{x.help}</span>}</button>
                <button type="button" onClick={() => { setExtra(extra.filter((_, j) => j !== i)); if (editing === i) cancelEdit(); }} className="text-xs text-muted-foreground hover:text-destructive" aria-label={`Remove ${x.label}`}>Remove</button>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-2 rounded-md border border-border p-3">
            <p className="text-xs font-medium">{editing !== null ? "Edit question" : "New question"}</p>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <input className={inputClass} placeholder="Question, e.g. Opening hours" aria-label="Question" value={draft.label} maxLength={200} onChange={(e) => setDraft({ ...draft, label: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addExtra(); } }} />
              <select className={inputClass + " w-28"} value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as typeof draft.type })} aria-label="Answer type">
                <option value="text">Short text</option><option value="textarea">Long text</option><option value="image">Images</option><option value="file">Files</option>
              </select>
            </div>
            <input className={inputClass} placeholder="Note for the client (optional), e.g. Weekdays and weekends" aria-label="Note for the client" value={draft.help} maxLength={300} onChange={(e) => setDraft({ ...draft, help: e.target.value })} />
            {(draft.type === "text" || draft.type === "textarea") && <input className={inputClass} type="number" min={1} max={20000} placeholder="Character limit (optional), e.g. 60" value={draft.limit} onChange={(e) => setDraft({ ...draft, limit: e.target.value })} aria-label="Character limit" />}
            <div className="flex justify-end gap-2">
              {editing !== null && <Btn variant="outline" onClick={cancelEdit}>Cancel</Btn>}
              <Btn onClick={addExtra} disabled={!draft.label.trim() || (editing === null && extra.length >= 30)}>{editing !== null ? "Save question" : "Add question"}</Btn>
            </div>
          </div>
        </div>
        <div className="mt-5 border-t border-border pt-4">
          <p className="font-display text-lg font-semibold">Save as your template</p>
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

type PreviewSection = { title: string; fields: Array<{ label: string; file: boolean; help: string; long: boolean; limit: number | null }> };

function ClientPreview({ org, client, title, deadline, sections }: { org: { name: string; logo_url?: string | null; brand_color?: string | null } | undefined; client: string; title: string; deadline: string; sections: PreviewSection[] }) {
  const color = org?.brand_color ?? undefined;
  const [page, setPage] = useState(0);
  const cur = Math.min(page, Math.max(sections.length - 1, 0));
  const s = sections[cur];
  const total = sections.reduce((n, x) => n + x.fields.length, 0);
  const last = cur >= sections.length - 1;
  return (
    <div className="overflow-hidden rounded-md border border-border bg-background">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        {org?.logo_url ? <img src={org.logo_url} alt="" className="h-5 w-auto" /> : <span className="h-5 w-5 shrink-0 rounded" style={{ background: color ?? "var(--primary)" }} />}
        <span className="min-w-0 truncate text-sm font-semibold">{org?.name ?? "Your agency"}</span>
        <span className="ml-auto shrink-0 font-mono text-[10px] text-muted-foreground">lockcopy.com/c/…</span>
      </div>
      <div className="space-y-4 p-4">
        <div>
          <p className="text-xs text-muted-foreground">Hi {client.trim() || "client"}, please send us</p>
          <p className="font-display text-lg font-semibold">{title.trim() || "Project title"}</p>
          <p className="font-mono text-[11px] text-muted-foreground">{deadline ? `Due ${deadline} · ` : ""}{sections.length} {sections.length === 1 ? "page" : "pages"} · {total} {total === 1 ? "question" : "questions"} · saves as they type</p>
        </div>
        {sections.length === 0 && <p className="text-sm text-muted-foreground">No questions selected.</p>}
        {sections.length > 1 && (
          <div className="flex gap-1 overflow-x-auto border-b border-border" role="tablist" aria-label="Preview pages">
            {sections.map((x, i) => (
              <button key={x.title} type="button" role="tab" aria-selected={i === cur} onClick={() => setPage(i)} className={"shrink-0 border-b-2 px-2 pb-1.5 text-xs transition-colors " + (i === cur ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>{x.title}</button>
            ))}
          </div>
        )}
        {s && (
          <div className="space-y-3">
            <p className="text-sm font-semibold">{s.title}</p>
            {s.fields.map((f, i) => (
              <div key={i}>
                <p className="text-xs font-medium">{f.label}</p>
                {f.help && <p className="text-[11px] text-muted-foreground">{f.help}</p>}
                {f.file ? <div className="mt-1 rounded border border-dashed border-border bg-card py-3 text-center text-[11px] text-muted-foreground">Drop files here or browse</div> : <div className={"mt-1 rounded border border-border bg-card " + (f.long ? "h-14" : "h-7")} />}
                {f.limit ? <p className="mt-0.5 text-right font-mono text-[10px] text-muted-foreground">0 / {f.limit}</p> : null}
              </div>
            ))}
          </div>
        )}
        {sections.length > 0 && (
          <div className="flex items-center gap-2">
            {cur > 0 && <button type="button" onClick={() => setPage(cur - 1)} className="rounded-md border border-border px-3 py-2 text-sm">Back</button>}
            <button type="button" onClick={() => { if (!last) setPage(cur + 1); }} className="flex-1 rounded-md py-2 text-center text-sm font-medium text-primary-foreground" style={{ background: color ?? "var(--primary)" }}>{last ? `Send to ${org?.name ?? "agency"}` : "Next page"}</button>
          </div>
        )}
      </div>
    </div>
  );
}
