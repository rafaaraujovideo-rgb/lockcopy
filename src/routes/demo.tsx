import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lock, Copy } from "lucide-react";
import { Card, inputClass } from "@/components/ui-bits";
import { PortalHeader, PortalMark, PortalTabs, PoweredBy, dropzoneClass } from "@/components/portal-ui";
import { SiteShell } from "@/components/site-chrome";
import { findSeoTemplate, type SeoTemplate } from "@/lib/seo-templates";
import { exceedsLimit } from "@/lib/portal-saves";
import { parseSpec, type SpecSection } from "@/lib/copy-spec";

export const Route = createFileRoute("/demo")({
  validateSearch: (search: Record<string, unknown>): { template?: string; spec?: SpecSection[] } => {
    const spec = parseSpec(search["spec"]);
    return {
      ...(typeof search["template"] === "string" && search["template"] ? { template: search["template"] } : {}),
      ...(spec ? { spec } : {}),
    };
  },
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Try the Lockcopy client portal — live demo" },
      { name: "description", content: "Fill in a sample website request the way your clients would: page checklists, character limits and image uploads. Nothing you type is saved." },
      { property: "og:title", content: "Try the Lockcopy client portal — live demo" },
      { property: "og:description", content: "Fill in a sample website request the way your clients would. Nothing you type is saved." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://lockcopy.com/demo" }],
  }),
  component: Demo,
});

type Field = { id: string; label: string; help?: string; kind: "text" | "long" | "image"; max?: number; initial?: string };
type Page = { title: string; description: string; fields: Field[] };

const PAGES: Page[] = [
  { title: "Home", description: "The first screen visitors see.", fields: [
    { id: "h1", label: "Headline", help: "One short line. It sits on top of the cover photo.", kind: "text", max: 48, initial: "Quiet buildings, made to last." },
    { id: "sub", label: "Intro sentence", kind: "long", max: 140 },
    { id: "cover", label: "Cover photo", help: "Landscape, at least 2000 px wide.", kind: "image" },
  ] },
  { title: "Studio", description: "Who you are and how you work.", fields: [
    { id: "about", label: "About the studio", kind: "long", max: 400 },
    { id: "years", label: "Founded in", kind: "text", max: 4 },
  ] },
  { title: "Contact", description: "How clients reach you.", fields: [
    { id: "email", label: "Public email", kind: "text", max: 60 },
    { id: "address", label: "Office address", kind: "long", max: 160 },
  ] },
];


// Sample client-style answers, each within its field limit (labelled as sample in the UI).
const SAMPLE: Record<string, string> = {
  h1: "Quiet buildings, made to last.",
  sub: "Halden Architects designs homes and small public buildings in timber and stone, built to age well.",
  about: "We are a team of six architects working from a former print shop. Every project starts with a long site visit and ends with a building that needs little upkeep.",
  years: "2011",
  email: "studio@halden-architects.com",
  address: "14 Mill Lane, Bristol BS1 4QA, United Kingdom",
};

type Config = { pages: Page[]; sample: Record<string, string>; title: string; context: string; template?: string };

const DEFAULT_CONFIG: Config = { pages: PAGES, sample: SAMPLE, title: "Halden Architects website", context: "For Halden Architects · sample request" };

/** Turns a public template into demo pages; sample answers come only from the template's labelled examples. */
function configFromTemplate(t: SeoTemplate): Config {
  const pages: Page[] = [];
  const sample: Record<string, string> = {};
  t.fields.forEach((f, i) => {
    const id = `t${i}`;
    let page = pages.find((p) => p.title === f.page);
    if (!page) { page = { title: f.page, description: `Sample ${t.keyword.toLowerCase()} fields.`, fields: [] }; pages.push(page); }
    const kind: Field["kind"] = f.type === "Files" ? "image" : f.type === "Long text" ? "long" : "text";
    page.fields.push({ id, label: f.label, help: f.note, kind, ...(f.limit ? { max: f.limit } : {}) });
    if (f.example && kind !== "image") sample[id] = f.limit ? f.example.slice(0, f.limit) : f.example;
  });
  return { pages, sample, title: t.keyword, context: "Sample request from a free template", template: t.keyword };
}

/** Turns a spec built in the free copy spec generator into demo pages. It carries no sample answers. */
function configFromSpec(spec: SpecSection[]): Config {
  const pages: Page[] = spec.map((s, i) => ({
    title: s.title,
    description: "Texts from your copy spec, each with its limit.",
    fields: s.fields.map((f, j) => ({ id: `s${i}-${j}`, label: f.label, kind: f.max > 80 ? "long" as const : "text" as const, max: f.max })),
  }));
  return { pages, sample: {}, title: "Your copy spec", context: "Sample request from your copy spec", template: "copy spec you built" };
}

function Demo() {
  const { template, spec } = Route.useSearch();
  const t = template ? findSeoTemplate(template) : undefined;
  const cfg = t ? configFromTemplate(t) : spec ? configFromSpec(spec) : DEFAULT_CONFIG;
  return <DemoPortal key={t?.slug ?? (spec ? JSON.stringify(spec) : "default")} cfg={cfg} />;
}

function DemoPortal({ cfg }: { cfg: Config }) {
  const PAGES = cfg.pages;
  const ALL = PAGES.flatMap((p) => p.fields);
  const [tab, setTab] = useState(0);
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(ALL.map((f) => [f.id, f.initial ?? ""])));
  const [sent, setSent] = useState(false);
  const filled = (f: Field) => { const v = vals[f.id] ?? ""; return v.trim() !== "" && !exceedsLimit(v, f.max); };
  const overLimit = ALL.some((f) => exceedsLimit(vals[f.id] ?? "", f.max));
  const done = ALL.filter(filled).length;
  const pct = Math.round((done / ALL.length) * 100);
  const sec = PAGES[tab]!;
  const go = (i: number) => { setTab(i); window.scrollTo(0, 0); };

  return (
    <SiteShell>
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-6 py-2 text-sm">
          <p className="min-w-0">{cfg.template ? `Testing the ${cfg.template.toLowerCase()} as your client. Nothing you type is saved.` : "Demo portal. This is what your client sees. Nothing you type is saved."}</p>
          <Link to="/login" search={{ mode: "signup" }} className="shrink-0 font-medium underline underline-offset-2">Start free trial</Link>
        </div>
      </div>
      <div className="mx-auto max-w-3xl space-y-6 px-6 py-8">
        {sent ? (
          <div className="space-y-4">
            <div>
              <p className="text-meta">Demo: agency review preview</p>
              <h1 className="mt-1 text-title">Preview how your agency would review the answers.</h1>
              <p className="mt-2 text-sm text-muted-foreground">Nothing was sent or saved. Approval labels and export options below are examples, not completed actions.</p>
            </div>
            <Card className="rounded-xl border-0 p-0 [box-shadow:var(--shadow-window)]">
              <div className="border-b border-border px-5 py-3 text-sm font-medium">{cfg.title} · {PAGES[0]!.title} <span className="text-meta">(sample)</span></div>
              <ul className="divide-y divide-border">
                {PAGES[0]!.fields.filter((f) => f.kind !== "image").map((f) => (
                  <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-meta">{f.label}</p>
                      <p className="mt-0.5 text-sm">{vals[f.id] || <span className="text-muted-foreground">Not filled in</span>}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-seal"><Lock className="h-3 w-3" />Approved</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 border-t border-border px-5 py-3">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs"><Copy className="h-3 w-3" />Copy page (with labels)</span>
                <span className="rounded-md border border-border px-2.5 py-1 text-xs">Webflow CSV</span>
                <span className="rounded-md border border-border px-2.5 py-1 text-xs">Framer JSON</span>
                <span className="rounded-md border border-border px-2.5 py-1 text-xs">ZIP with images</span>
              </div>
            </Card>
            <Card>
              <p className="text-section">Send this to your next client.</p>
              <p className="mt-1 text-sm text-muted-foreground">Set up a request from a template, share one link, and approved copy lands straight in Webflow or Framer. Free for 14 days on the full Agency plan, no credit card.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/login" search={{ mode: "signup" }} className="btn-primary rounded-md px-4 py-2 text-sm font-medium">Start your free trial</Link>
                <button onClick={() => { setSent(false); go(0); }} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium">Back to the demo</button>
              </div>
            </Card>
          </div>
        ) : (<>
          <h1 className="text-section text-balance">{cfg.template ? `Try the ${cfg.template.toLowerCase()} in the Lockcopy client portal` : "Try the Lockcopy client portal for collecting website content"}</h1>
          <div className="!mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <p className="text-meta min-w-0">Autosaved as you type in the real portal. Here, answers vanish when you leave.</p>
            {Object.keys(cfg.sample).length > 0 && <button onClick={() => setVals((s) => ({ ...s, ...cfg.sample }))} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">Fill with sample answers</button>}
          </div>
          <div className="surface-sheet overflow-hidden rounded-2xl border border-border">
            <PortalHeader mark={<PortalMark name="Northfold Studio" />} agency="Northfold Studio" context={cfg.context} title={cfg.title} pct={pct} titleAs="h2" />
            <PortalTabs current={tab} onSelect={setTab} items={PAGES.map((s) => ({ key: s.title, title: s.title, total: s.fields.length, done: s.fields.filter(filled).length }))} />
            <section key={sec.title} className="px-5 py-6 md:px-8 md:py-8">
              <h2 className="text-section">{sec.title}</h2>
              <p className="mt-1 text-body text-muted-foreground">{sec.description}</p>
              {sec.fields.map((f) => <DemoField key={f.id} f={f} value={vals[f.id] ?? ""} onChange={(v) => setVals((s) => ({ ...s, [f.id]: v }))} />)}
            </section>
            <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-4 md:px-8">
              <button disabled={tab === 0} onClick={() => go(tab - 1)} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium disabled:opacity-40">← Previous</button>
              {tab < PAGES.length - 1
                ? <button onClick={() => go(tab + 1)} className="btn-primary rounded-md px-4 py-2 text-sm font-medium">Next page →</button>
                : <button disabled={done === 0 || overLimit} onClick={() => { if (overLimit || done === 0) return; setSent(true); window.scrollTo(0, 0); }} className="btn-primary rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50">Preview agency review</button>}
            </div>
            {overLimit && <p role="alert" className="px-5 py-3 text-sm text-destructive md:px-8">Shorten answers above their character limit before previewing the review, including those on other pages.</p>}
            <PoweredBy />
          </div>
        </>)}
      </div>
    </SiteShell>
  );
}

function DemoField({ f, value, onChange }: { f: Field; value: string; onChange: (v: string) => void }) {
  const id = `demo-${f.id}`;
  const count = Array.from(value).length;
  const over = exceedsLimit(value, f.max);
  if (f.kind === "image") return <DemoImage f={f} value={value} onChange={onChange} />;
  const props = { id, value, onChange: (e: { target: { value: string } }) => onChange(e.target.value), "aria-invalid": over || undefined, className: inputClass + (over ? " border-destructive" : "") };
  return (
    <div className="mt-6">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">{f.label}</label>
        {f.max && <span className={"text-meta tabular-nums " + (over ? "text-destructive" : "")}>{count}/{f.max}</span>}
      </div>
      {f.help && <p className="mt-0.5 text-xs text-muted-foreground">{f.help}</p>}
      <div className="mt-2">{f.kind === "long" ? <textarea rows={4} {...props} /> : <input type="text" {...props} />}</div>
      {over && <p className="mt-1 text-xs text-destructive">{count - f.max!} characters over. Shorten it so it fits the design.</p>}
    </div>
  );
}

function DemoImage({ f, value, onChange }: { f: Field; value: string; onChange: (v: string) => void }) {
  useEffect(() => () => { if (value) URL.revokeObjectURL(value); }, [value]);
  return (
    <div className="mt-6">
      <p className="text-sm font-medium">{f.label}</p>
      {f.help && <p className="mt-0.5 text-xs text-muted-foreground">{f.help}</p>}
      {value
        ? <div className="mt-2 space-y-2"><img src={value} alt="Your uploaded preview" className="max-h-64 w-full rounded-md border border-border object-cover" /><button onClick={() => onChange("")} className="text-sm text-muted-foreground hover:underline">Remove</button></div>
        : <label className={dropzoneClass + " mt-2"}>
            Choose an image. It stays in your browser.
            <input type="file" accept="image/*" aria-label={`Upload an image for ${f.label}`} className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) onChange(URL.createObjectURL(file)); }} />
          </label>}
    </div>
  );
}
