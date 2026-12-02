import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Lock, Copy } from "lucide-react";
import { Card, inputClass } from "@/components/ui-bits";
import { HScroll } from "@/components/h-scroll";
import { SiteShell } from "@/components/site-chrome";

export const Route = createFileRoute("/demo")({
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

const ALL = PAGES.flatMap((p) => p.fields);

// Sample client-style answers, each within its field limit (labelled as sample in the UI).
const SAMPLE: Record<string, string> = {
  h1: "Quiet buildings, made to last.",
  sub: "Halden Architects designs homes and small public buildings in timber and stone, built to age well.",
  about: "We are a team of six architects working from a former print shop. Every project starts with a long site visit and ends with a building that needs little upkeep.",
  years: "2011",
  email: "studio@halden-architects.com",
  address: "14 Mill Lane, Bristol BS1 4QA, United Kingdom",
};

function Demo() {
  const [tab, setTab] = useState(0);
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(ALL.map((f) => [f.id, f.initial ?? ""])));
  const [sent, setSent] = useState(false);
  const filled = (f: Field) => { const v = vals[f.id] ?? ""; return v.trim() !== "" && (!f.max || v.length <= f.max); };
  const done = ALL.filter(filled).length;
  const pct = Math.round((done / ALL.length) * 100);
  const sec = PAGES[tab]!;
  const go = (i: number) => { setTab(i); window.scrollTo(0, 0); };

  return (
    <SiteShell>
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-6 py-2 text-sm">
          <p className="min-w-0">Demo portal. This is what your client sees. Nothing you type is saved.</p>
          <Link to="/login" search={{ mode: "signup" }} className="shrink-0 font-medium underline underline-offset-2">Start free trial</Link>
        </div>
      </div>
      <div className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-3xl px-6 py-3">
          <p className="text-meta truncate">Northfold Studio · for Halden Architects · sample request</p>
          <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex">
            <h1 className="truncate text-section">Halden Architects website</h1>
            <div className="segmented hidden h-1.5 flex-1 rounded-full sm:block"><div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div>
            <span className="text-meta tabular-nums text-foreground">{pct}% done</span>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-3xl space-y-6 px-6 py-8">
        {sent ? (
          <div className="space-y-4">
            <div>
              <p className="text-meta">What your agency sees next</p>
              <h2 className="mt-1 text-title">Every answer arrives in one place, ready to approve.</h2>
            </div>
            <Card className="rounded-xl border-0 p-0 [box-shadow:var(--shadow-window)]">
              <div className="border-b border-border px-5 py-3 text-sm font-medium">Halden Architects website · Home <span className="text-meta">(sample)</span></div>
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
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs"><Copy className="h-3 w-3" />Copy approved text</span>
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
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <p className="text-meta min-w-0">Autosaved as you type in the real portal. Here, answers vanish when you leave.</p>
            <button onClick={() => setVals((s) => ({ ...s, ...SAMPLE }))} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">Fill with sample answers</button>
          </div>
          <HScroll className="border-b border-border pb-px">
            <nav aria-label="Pages" className="flex gap-1">
              {PAGES.map((s, i) => {
                const d = s.fields.filter(filled).length;
                return (
                  <button key={s.title} onClick={() => setTab(i)} className={"-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm " + (i === tab ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
                    {d === s.fields.length && <Check className="h-3.5 w-3.5 text-seal" />}{s.title}<span className="text-xs tabular-nums text-muted-foreground">{d}/{s.fields.length}</span>
                  </button>
                );
              })}
            </nav>
          </HScroll>
          <Card key={sec.title} className="rounded-xl border-0 p-6 [box-shadow:var(--shadow-window)] sm:p-8">
            <h2 className="text-title">{sec.title}</h2>
            <p className="mt-1 text-body text-muted-foreground">{sec.description}</p>
            {sec.fields.map((f) => <DemoField key={f.id} f={f} value={vals[f.id] ?? ""} onChange={(v) => setVals((s) => ({ ...s, [f.id]: v }))} />)}
          </Card>
          <div className="flex justify-between gap-3">
            <button disabled={tab === 0} onClick={() => go(tab - 1)} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium disabled:opacity-40">← Previous</button>
            {tab < PAGES.length - 1
              ? <button onClick={() => go(tab + 1)} className="btn-primary rounded-md px-4 py-2 text-sm font-medium">Next page →</button>
              : <button disabled={done === 0} onClick={() => { setSent(true); window.scrollTo(0, 0); }} className="btn-primary rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50">Send to agency</button>}
          </div>
        </>)}
      </div>
      <div className="mx-auto max-w-3xl border-t border-border px-6 py-6">
        <a
          href="https://lockcopy.com/?utm_source=client_portal&utm_medium=referral&utm_campaign=powered_by"
          target="_blank"
          rel="noopener"
          className="text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          Powered by <span className="font-semibold text-foreground">Lockcopy</span> · content collection for web designers
        </a>
      </div>
    </SiteShell>
  );
}

function DemoField({ f, value, onChange }: { f: Field; value: string; onChange: (v: string) => void }) {
  const id = `demo-${f.id}`;
  const over = !!f.max && value.length > f.max;
  if (f.kind === "image") return <DemoImage f={f} value={value} onChange={onChange} />;
  const props = { id, value, onChange: (e: { target: { value: string } }) => onChange(e.target.value), "aria-invalid": over || undefined, className: inputClass + (over ? " border-destructive" : "") };
  return (
    <div className="mt-6">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">{f.label}</label>
        {f.max && <span className={"text-meta tabular-nums " + (over ? "text-destructive" : "")}>{value.length}/{f.max}</span>}
      </div>
      {f.help && <p className="mt-0.5 text-xs text-muted-foreground">{f.help}</p>}
      <div className="mt-2">{f.kind === "long" ? <textarea rows={4} {...props} /> : <input type="text" {...props} />}</div>
      {over && <p className="mt-1 text-xs text-destructive">{value.length - f.max!} characters over. Shorten it so it fits the design.</p>}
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
        : <label className="mt-2 block cursor-pointer rounded-md border border-dashed border-border bg-background px-4 py-6 text-center text-sm text-muted-foreground hover:border-ring/50">
            Choose an image. It stays in your browser.
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) onChange(URL.createObjectURL(file)); }} />
          </label>}
    </div>
  );
}
