import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowDown, Plus, Trash2 } from "lucide-react";
import { SiteShell } from "@/components/site-chrome";
import { download, inputClass } from "@/components/ui-bits";
import { ToolFeedback, useToolTracker } from "@/components/tool-feedback";
import {
  DEFAULT_SECTIONS, MAX_FIELDS, MAX_LIMIT, MAX_SECTIONS, SECTION_PRESETS,
  clampLimit, cleanSpec, moveSpecSection, parseDraft, readShareHash, sectionTotal, shareHash, specToMarkdown,
  type SpecDraft,
} from "@/lib/copy-spec";

const URL = "https://lockcopy.com/tools/copy-spec-generator";
const TITLE = "Free website copy spec generator with character limits | Lockcopy";
const DESC = "Build a website copy spec in a minute: pick the sections, set a character limit for every text, then copy or download the brief for your client. Free, no sign-up.";

export const Route = createFileRoute("/tools/copy-spec-generator")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Website copy spec generator",
        description: DESC,
        url: URL,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
      }),
    }],
  }),
  component: CopySpecTool,
});

/** `last` is the latest readable limit, used while the number field is empty. */
type Row = { id: number; label: string; max: string; last: string };
type Section = { id: number; title: string; rows: Row[] };

const row = (id: number, f: { label: string; max: number }): Row => ({ id, label: f.label, max: String(f.max), last: String(f.max) });
const limitOf = (r: Row) => clampLimit(r.max.trim() === "" ? r.last : r.max);
/** The last thing removed, kept with its place so Undo puts it back without touching later edits. */
type Removed = { section: Section; index: number } | { sid: number; row: Row; index: number };
/** Past this, some chat and mail apps cut a link. */
const LONG_LINK = 2000;

/** Deterministic ids for the first render, so server and browser output match. */
function initialSections(): { sections: Section[]; next: number } {
  let next = 1;
  const sections = DEFAULT_SECTIONS.flatMap((name) => {
    const preset = SECTION_PRESETS.find((p) => p.title === name);
    if (!preset) return [];
    return [{ id: next++, title: preset.title, rows: preset.fields.map((f) => row(next++, f)) }];
  });
  return { sections, next };
}

const DRAFT_KEY = "lockcopy-copy-spec";

function storedDraft(): SpecDraft | undefined {
  try { return parseDraft(JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null")); } catch { return undefined; }
}

const smallInput = inputClass + " py-2";

function CopySpecTool() {
  const track = useToolTracker("copy-spec-generator");
  const start = useRef(initialSections());
  const nextId = useRef(start.current.next);
  const [project, setProject] = useState("");
  const [sections, setSections] = useState<Section[]>(start.current.sections);
  const [copied, setCopied] = useState<"" | "spec" | "link">("");
  const [copyError, setCopyError] = useState("");
  const [saved, setSaved] = useState<"" | "saved" | "failed">("");
  const [shared, setShared] = useState<"" | "opened" | "broken">("");
  const [ownDraft, setOwnDraft] = useState<SpecDraft>();
  const [undo, setUndo] = useState<{ project: string; sections: Section[] }>();
  const [removed, setRemoved] = useState<Removed>();
  // What was loaded rather than typed. The draft is written only once the visitor changes it.
  const untouched = useRef<{ project: string; sections: Section[] }>({ project: "", sections: start.current.sections });
  // False until the draft or link was read, so the first render never saves over them.
  const [ready, setReady] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const focusRow = useRef<number | undefined>(undefined);
  const [announcement, setAnnouncement] = useState("");

  const id = () => nextId.current++;
  const show = (draft: SpecDraft) => {
    const next = draft.sections.map((s) => ({ id: id(), title: s.title, rows: s.fields.map((f) => row(id(), f)) }));
    untouched.current = { project: draft.project, sections: next };
    setProject(draft.project);
    setSections(next);
    setUndo(undefined);
    setRemoved(undefined);
  };
  const clearHash = () => {
    if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  };

  // A shared link wins over the saved draft, which stays in the browser until the shared spec is edited.
  useEffect(() => {
    const open = () => {
      const mine = storedDraft();
      const hash = window.location.hash;
      const fromLink = readShareHash(hash);
      setShared(fromLink ? "opened" : hash.startsWith("#spec=") ? "broken" : "");
      setOwnDraft(fromLink ? mine : undefined);
      const draft = fromLink ?? mine;
      if (draft) show(draft);
      setSaved(!fromLink && mine ? "saved" : "");
      setReady(true);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => { window.removeEventListener("hashchange", open); clearTimeout(copyTimer.current); };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (untouched.current.project === project && untouched.current.sections === sections) return;
    clearHash();
    setShared("");
    setOwnDraft(undefined);
    setUndo(undefined);
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ project, sections: sections.map((s) => ({ title: s.title, fields: s.rows.map((r) => ({ label: r.label, max: limitOf(r) })) })) }));
      setSaved("saved");
    } catch {
      setSaved("failed");
    }
  }, [ready, project, sections]);

  const startOver = () => {
    const previous = { project, sections };
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* Storage is blocked, so there is no draft to remove. */ }
    clearHash();
    const fresh = DEFAULT_SECTIONS.flatMap((name) => SECTION_PRESETS.filter((p) => p.title === name));
    show({ project: "", sections: fresh });
    setSaved("");
    setShared("");
    setOwnDraft(undefined);
    setUndo(previous);
  };

  const spec = sections.map((s) => ({ title: s.title, fields: s.rows.map((r) => ({ label: r.label, max: limitOf(r) })) }));
  const clean = cleanSpec(spec);
  const markdown = specToMarkdown(project, spec);
  const fieldCount = clean.reduce((n, s) => n + s.fields.length, 0);
  const linkLength = URL.length + shareHash(project, spec).length;
  const full = sections.length >= MAX_SECTIONS;

  const patch = (sid: number, fn: (s: Section) => Section) => setSections((all) => all.map((s) => (s.id === sid ? fn(s) : s)));
  const patchRow = (sid: number, rid: number, change: Partial<Row>) =>
    patch(sid, (s) => ({ ...s, rows: s.rows.map((r) => (r.id === rid ? { ...r, ...change } : r)) }));
  const addSection = (title: string, fields: { label: string; max: number }[]) => {
    if (full) return;
    setSections((all) => [...all, { id: id(), title, rows: fields.map((f) => row(id(), f)) }]);
  };

  const addRow = (sid: number, after?: number) => {
    const section = sections.find((s) => s.id === sid);
    if (!section || section.rows.length >= MAX_FIELDS) return;
    const added = row(id(), { label: "", max: 80 });
    focusRow.current = added.id;
    patch(sid, (s) => {
      const rows = [...s.rows];
      const index = after === undefined ? rows.length : rows.findIndex((r) => r.id === after) + 1;
      rows.splice(index, 0, added);
      return { ...s, rows };
    });
  };
  const removeSection = (index: number) => {
    const section = sections[index];
    if (!section) return;
    setSections((all) => all.filter((s) => s.id !== section.id));
    setRemoved({ section, index });
    setAnnouncement(`${section.title || "Untitled section"} removed.`);
  };
  const removeRow = (s: Section, index: number) => {
    const gone = s.rows[index];
    if (!gone) return;
    patch(s.id, (x) => ({ ...x, rows: x.rows.filter((r) => r.id !== gone.id) }));
    setRemoved({ sid: s.id, row: gone, index });
    setAnnouncement(`${gone.label || "Unnamed text"} removed.`);
  };
  const restore = () => {
    if (!removed) return;
    if ("section" in removed) {
      focusRow.current = removed.section.id;
      setSections((all) => [...all.slice(0, removed.index), removed.section, ...all.slice(removed.index)]);
      setAnnouncement(`${removed.section.title || "Untitled section"} restored.`);
    } else {
      focusRow.current = removed.row.id;
      patch(removed.sid, (s) => ({ ...s, rows: [...s.rows.slice(0, removed.index), removed.row, ...s.rows.slice(removed.index)] }));
      setAnnouncement(`${removed.row.label || "Unnamed text"} restored.`);
    }
    setRemoved(undefined);
  };
  // Shown where the item was, and focused, so nobody has to look for it in a long spec.
  const undoRemoval = removed && (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <p className="min-w-0 truncate text-meta">{"section" in removed ? removed.section.title || "Untitled section" : removed.row.label || "Unnamed text"} removed.</p>
      <button key={"section" in removed ? removed.section.id : removed.row.id} type="button" autoFocus onClick={restore} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">Undo</button>
    </div>
  );
  const sectionGap = removed && "section" in removed && !full ? Math.min(removed.index, sections.length) : -1;
  const gap = <div className="rounded-lg border border-dashed border-border px-4 py-3">{undoRemoval}</div>;
  const moveSection = (sid: number, direction: -1 | 1) => {
    const index = sections.findIndex((s) => s.id === sid);
    setSections((all) => moveSpecSection(all, sid, direction));
    setAnnouncement(`${sections[index]?.title || "Untitled section"} moved to position ${index + direction + 1}.`);
  };

  const copy = async (what: "spec" | "link") => {
    try {
      await navigator.clipboard.writeText(what === "spec" ? markdown : window.location.origin + window.location.pathname + shareHash(project, spec));
      setCopied(what);
      setCopyError("");
      track("exported");
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
      setCopyError("Copying was blocked by the browser. Download the .md file instead.");
    }
  };

  return (
    <SiteShell>
      <div className="page page-y">
        <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Free tools</p>
        <h1 className="mt-3 max-w-3xl text-title">Website copy spec generator</h1>
        <p className="mt-4 max-w-2xl text-body text-ink-soft">
          Pick the sections of the site, set a character limit for every text, and hand your client a brief that says exactly
          how much to write. Free, no sign-up, and your draft is saved in this browser only.
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
          <div className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 lg:hidden">
              <p className="text-meta">Edit the sections, then copy or share your brief.</p>
              <button type="button" onClick={() => document.getElementById("copy-spec-result")?.focus()} className="btn-quiet rounded-md px-3 py-2 text-sm font-medium">View and share spec</button>
            </div>
            <div id="copy-spec-editor" tabIndex={-1} className="scroll-mt-24" />
            <p id="spec-keyboard-hint" className="text-meta">Enter adds a text below the current row. Tab moves between controls.</p>
            <p role="status" className="sr-only">{announcement}</p>
            <div>
              <label htmlFor="spec-project" className="text-sm font-medium">Project or client name <span className="font-normal text-muted-foreground">(optional)</span></label>
              <input id="spec-project" type="text" maxLength={60} value={project} onChange={(e) => setProject(e.target.value)} placeholder="Halden Architects" className={inputClass + " mt-2 max-w-md"} />
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-y border-border py-2.5">
              <p role="status" className="min-w-0 text-meta">
                {shared === "opened" ? (ownDraft ? "Opened from a shared link. Editing it replaces the draft saved in this browser." : "Opened from a shared link. Edit it to keep your own copy.")
                  : shared === "broken" ? "This shared link is incomplete. Ask for it again, or build a spec here."
                  : undo ? "Started over with the default sections."
                  : saved === "saved" ? "Draft saved in this browser."
                  : saved === "failed" ? "This browser blocks saving. Download the spec before you leave."
                  : "Your changes are saved in this browser as you type."}
              </p>
              {ownDraft ? (
                <button type="button" onClick={() => { const mine = ownDraft; clearHash(); setShared(""); setOwnDraft(undefined); show(mine); setSaved("saved"); }} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">Back to my draft</button>
              ) : undo ? (
                <button type="button" onClick={() => { setProject(undo.project); setSections(undo.sections); setUndo(undefined); setRemoved(undefined); }} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">Undo</button>
              ) : (
                <button type="button" onClick={startOver} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">Start over</button>
              )}
            </div>

            {sections.map((s, si) => (
              <Fragment key={s.id}>
              {sectionGap === si && gap}
              <section aria-label={s.title || "Untitled section"} className="rounded-lg border border-border bg-card shadow-card transition-colors duration-200 focus-within:border-foreground/30 motion-reduce:transition-none">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border px-4 py-3">
                  <input ref={(node) => { if (node && focusRow.current === s.id) { node.focus(); focusRow.current = undefined; } }} aria-label="Section name" type="text" maxLength={60} value={s.title} onChange={(e) => patch(s.id, (x) => ({ ...x, title: e.target.value }))} className="min-w-0 rounded-md bg-transparent px-1 py-1 text-base font-semibold focus:bg-muted" />
                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" aria-label={`Move section ${s.title || "Untitled section"} up`} title="Move section up" disabled={si === 0} onClick={() => moveSection(s.id, -1)} className="btn-quiet rounded-md p-2 text-muted-foreground disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                    <button type="button" aria-label={`Move section ${s.title || "Untitled section"} down`} title="Move section down" disabled={si === sections.length - 1} onClick={() => moveSection(s.id, 1)} className="btn-quiet rounded-md p-2 text-muted-foreground disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                    <span className="hidden text-meta tabular-nums xl:inline">up to {sectionTotal({ title: s.title, fields: s.rows.filter((r) => r.label.trim() !== "").map((r) => ({ label: r.label, max: limitOf(r) })) }).toLocaleString("en-US")} characters</span>
                    <button type="button" aria-label={`Remove section ${s.title || "Untitled section"}`} onClick={() => removeSection(si)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <ul className="divide-y divide-border">
                  {s.rows.map((r, ri) => (
                    <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_5.5rem_auto] items-center gap-2 px-4 py-2.5">
                      <input ref={(node) => { if (node && focusRow.current === r.id) { node.focus(); focusRow.current = undefined; } }} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); addRow(s.id, r.id); } }} aria-describedby="spec-keyboard-hint" aria-label="Text name" type="text" maxLength={80} value={r.label} onChange={(e) => patchRow(s.id, r.id, { label: e.target.value })} placeholder="Name this text" className={smallInput + " min-w-0"} />
                      <input onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); addRow(s.id, r.id); } }} aria-describedby="spec-keyboard-hint" aria-label={`Character limit for ${r.label || "this text"}`} type="number" inputMode="numeric" min={1} max={MAX_LIMIT} value={r.max} onChange={(e) => patchRow(s.id, r.id, { max: e.target.value, ...(e.target.value.trim() === "" ? {} : { last: e.target.value }) })} onBlur={() => { const max = String(limitOf(r)); if (max !== r.max) patchRow(s.id, r.id, { max, last: max }); }} className={smallInput + " tabular-nums"} />
                      <button type="button" aria-label={`Remove ${r.label || "this text"}`} onClick={() => removeRow(s, ri)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
                {removed && "sid" in removed && removed.sid === s.id && s.rows.length < MAX_FIELDS && <div className="border-t border-border px-4 py-2.5">{undoRemoval}</div>}
                <div className="border-t border-border px-4 py-3">
                  <button type="button" disabled={s.rows.length >= MAX_FIELDS} onClick={() => addRow(s.id)} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"><Plus className="h-4 w-4" />Add a text</button>
                </div>
              </section>
              </Fragment>
            ))}
            {sectionGap === sections.length && gap}

            <div>
              <h2 className="text-sm font-semibold">Add a section</h2>
              <p className="mt-1 text-meta">Each one comes with starting limits you can change. {full ? `You have reached ${MAX_SECTIONS} sections.` : ""}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SECTION_PRESETS.map((p) => (
                  <button key={p.title} type="button" disabled={full} onClick={() => addSection(p.title, p.fields)} className="btn-quiet rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50">{p.title}</button>
                ))}
                <button type="button" disabled={full} onClick={() => addSection("New section", [{ label: "", max: 80 }])} className="btn-quiet inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50"><Plus className="h-4 w-4" />Blank section</button>
              </div>
            </div>
          </div>

          <aside id="copy-spec-result" tabIndex={-1} aria-label="Your copy spec" className="surface-sheet min-w-0 scroll-mt-24 overflow-hidden rounded-xl lg:sticky lg:top-20">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-5 py-3">
              <h2 className="min-w-0 truncate text-sm font-semibold">Your copy spec</h2>
              <span className="text-meta tabular-nums">{clean.length} {clean.length === 1 ? "section" : "sections"} · {fieldCount} {fieldCount === 1 ? "text" : "texts"}</span>
            </div>
            <div className="border-b border-border px-5 py-3 lg:hidden">
              <button type="button" onClick={() => document.getElementById("copy-spec-editor")?.focus()} className="font-medium text-sm text-foreground underline underline-offset-4">Back to editing</button>
            </div>
            <div className="max-h-[28rem] overflow-y-auto px-5 py-4">
              {clean.length === 0 ? (
                <p className="text-sm text-muted-foreground">Add a section and name at least one text to build the spec.</p>
              ) : clean.map((s, si) => (
                <div key={si} className="mb-5 last:mb-0">
                  <h3 className="text-sm font-semibold">{s.title}</h3>
                  <ul className="mt-2 space-y-1.5">
                    {s.fields.map((f, i) => (
                      <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 text-sm">
                        <span className="min-w-0 break-words text-ink-soft">{f.label}</span>
                        <span className="rounded-md border border-border bg-muted/40 px-2 py-0.5 text-meta tabular-nums shadow-field">max {f.max.toLocaleString("en-US")}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="space-y-3 border-t border-border bg-muted/30 px-5 py-4">
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={clean.length === 0} onClick={() => void copy("spec")} className="btn-primary rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50">{copied === "spec" ? "Copied" : "Copy the spec"}</button>
                <button type="button" disabled={clean.length === 0} onClick={() => { download("website-copy-spec.md", markdown, "text/markdown"); track("exported"); }} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50">Download .md</button>
                <button type="button" disabled={clean.length === 0} onClick={() => void copy("link")} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50">{copied === "link" ? "Link copied" : "Copy link"}</button>
              </div>
              {copyError && <p role="alert" className="text-sm text-destructive">{copyError}</p>}
              <p className="text-meta">The link holds the spec itself and opens it here, ready to edit. We store no copy.{linkLength > LONG_LINK ? ` It is ${linkLength.toLocaleString("en-US")} characters long, and some chat and email apps cut links that long. Send the .md file as well.` : ""}</p>
              {clean.length > 0 && (
                <p className="text-meta">
                  A brief can only ask. To see a form that warns over the limit and holds sending until the text fits,{" "}
                  <Link to="/demo" search={{ spec: clean }} onClick={() => track("demo_clicked")} className="font-medium text-foreground underline underline-offset-4">try this spec as your client</Link>.
                </p>
              )}
            </div>
          </aside>
        </div>
        <ToolFeedback tool="copy-spec-generator" prompt="Is a section or a limit missing, or did something not work? Tell the founder." />

        <section className="mt-16 max-w-3xl space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">How to choose the limits</h2>
          <p>
            Take each limit from the design, not from a rule of thumb. Paste the longest text that still looks right into the
            layout at the narrowest width you support, count its characters, and use that number. The starting values here suit a
            typical marketing site. For shared texts they match our <Link to="/guides/website-content-template" className="font-medium text-foreground underline underline-offset-4">website content template</Link>.
          </p>
          <p>
            Repeated blocks need the most care. One service card with three times the text of its neighbours breaks the grid, so
            give every card the same limit. Count spaces too, since they take room on the line.
          </p>
          <p>
            For the full process, read <Link to="/guides/collect-website-content" className="font-medium text-foreground underline underline-offset-4">how to collect website content from clients</Link> or start from an <Link to="/templates" className="font-medium text-foreground underline underline-offset-4">industry template</Link>.
            Once the wording is written, use the <Link to="/guides/website-copy-deck-template" className="font-medium text-foreground underline underline-offset-4">website copy deck template</Link> for client approval and handoff.
            Moving an old blog as well? The <Link to="/tools/site-migrator" className="font-medium text-foreground underline underline-offset-4">WordPress to Webflow and Framer migrator</Link> converts the export file.
          </p>
        </section>

        <div className="mt-16 max-w-3xl border-t border-foreground pt-8">
          <h2 className="text-title">Send the spec as one link</h2>
          <p className="mt-2 text-sm text-muted-foreground">In Lockcopy, clients write each text inside its limit and you approve it text by text. 14-day trial, no card.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/login" search={{ mode: "signup" }} onClick={() => track("trial_clicked")} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">Start the trial</Link>
            <Link to="/demo" onClick={() => track("demo_clicked")} className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
