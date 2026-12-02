import { Testimonials } from "@/components/testimonials";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PLANS } from "@/lib/store";
import { money, useCurrency } from "@/lib/currency";
import { Download, Check, Lock, MessageSquare } from "lucide-react";
import coverShot from "@/assets/studio_interior.jpg.asset.json";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { StackBar, Faq } from "@/components/landing-sections";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Lockcopy · Client content collection for Webflow & Framer agencies" },
      { name: "description", content: "Client content collection for Webflow and Framer. One private link, page-by-page checklists with character limits, field-by-field approval and Webflow CMS or Framer export. 14 days free." },
      { property: "og:title", content: "Lockcopy · Client content collection for Webflow & Framer agencies" },
      { property: "og:description", content: "Client content collection for Webflow and Framer. One private link, page-by-page checklists with character limits, field-by-field approval and Webflow CMS or Framer export. 14 days free." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://lockcopy.com" },
      { property: "og:image", content: "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png" },
      { name: "twitter:image", content: "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png" },
    ],
    links: [{ rel: "canonical", href: "https://lockcopy.com" }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Lockcopy", url: "https://lockcopy.com", applicationCategory: "BusinessApplication", operatingSystem: "Web", description: "Client content collection portal for Webflow and Framer agencies, with character limits, field-by-field approval and Webflow CMS or Framer exports.", offers: [{ "@type": "Offer", name: "Solo", price: "19", priceCurrency: "USD" }, { "@type": "Offer", name: "Agency", price: "39", priceCurrency: "USD" }] }) }],
  }),
  component: Landing,
});

function FitCompare() {
  return (
    <div aria-hidden className="grid min-w-0 gap-3">
      <div className="min-w-0 rounded-lg border border-border bg-card p-5">
        <div className="flex items-baseline justify-between gap-3"><p className="text-meta">By email · Hero headline</p><p className="text-meta tabular-nums text-destructive">46 / 40</p></div>
        <div className="mt-4 overflow-hidden"><p className="whitespace-nowrap text-xs font-medium tracking-tight sm:text-lg sm:tracking-normal"><span className="border-r-2 border-dashed border-destructive pr-0.5">Quiet buildings, made to last for genera</span><span className="text-destructive">tions.</span></p></div>
        <p className="text-meta mt-3">Breaks the layout. Back to the client for a rewrite.</p>
      </div>
      <div className="min-w-0 rounded-lg border border-border bg-card p-5">
        <div className="flex items-baseline justify-between gap-3"><p className="text-meta">Lockcopy · Hero headline</p><p className="text-meta tabular-nums">30 / 40</p></div>
        <p className="mt-4 text-xs font-medium tracking-tight sm:text-lg sm:tracking-normal">Quiet buildings, made to last.</p>
        <p className="text-meta mt-3">Written to fit, while they type. Ready to paste.</p>
      </div>
    </div>
  );
}

const HEADLINE = "Collect client website content on time, fitted to your design.";

function Landing() {
  const [billing, setBilling] = useState<"month" | "year">("month");
  const currency = useCurrency();
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <section className="hero-wash overflow-hidden border-b border-border">
        <div className="mx-auto max-w-6xl px-6 pt-14 md:pt-20">
          <div className="max-w-3xl">
            <p className="text-meta font-semibold text-primary">For Webflow and Framer studios</p>
            <h1 className="text-display mt-4 max-w-[18ch]">{HEADLINE}</h1>
            <p className="text-body mt-6 max-w-xl text-ink-soft md:text-lg">Stop waiting weeks for copy that doesn't fit. Your client fills every page through one private link, within your layout's limits. You approve and export.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/login" search={{ mode: "signup" }} className="btn-primary rounded-md px-5 py-3 text-sm font-medium">Start your free trial</Link>
              <Link to="/demo" className="btn-quiet rounded-md px-5 py-3 text-sm font-medium">Try the client portal</Link>
            </div>
            <p className="text-meta mt-4">14 days free on the Agency plan. No credit card.</p>
          </div>
          <div className="mt-12 md:mt-16">
            <HeroPortal />
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-8"><StackBar /></div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <div className="min-w-0">
              <p className="text-title max-w-[24ch]">Your layout holds 40 characters. <span className="text-ink-soft">Your client sends 46.</span></p>
              <p className="text-body mt-6 max-w-xl text-ink-soft">Then the project stalls: rewrites, chasing emails, a launch date that slips and a final invoice you can't send. Lockcopy shows the limit while they type, so copy arrives ready to paste.</p>
            </div>
            <FitCompare />
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-16 border-b border-border">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <h2 className="text-title max-w-[30ch]">Everything your client sends already fits. <span className="text-muted-foreground">No email threads, no rewrites, no guessing.</span></h2>
          <div className="sheet-grid mt-12 grid md:grid-cols-12">
            <Tile v={VALUE[0]!} className="md:col-span-12" big />
            <Tile v={VALUE[1]!} className="md:col-span-6" />
            <Tile v={VALUE[2]!} className="md:col-span-6" />
          </div>
        </div>
      </section>

      <section id="how" className="ink-band scroll-mt-16 text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <div className="max-w-2xl">
            <h2 className="text-title">How it works</h2>
            <p className="text-body mt-3 text-primary-foreground/70">From the first link to the files in your site builder.</p>
          </div>
          <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map(({ t, d }, i) => (
              <li key={t} className="relative min-w-0">
                <p aria-hidden className="text-title border-t border-primary-foreground/20 pt-6 tabular-nums text-primary-foreground/35">{i + 1}</p>
                <h3 className="text-section mt-4">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-primary-foreground/70">{d}</p>
              </li>
            ))}
          </ol>
          <AgencyReview />
        </div>
      </section>

      <Testimonials />

      <section id="pricing" className="scroll-mt-16 mx-auto max-w-6xl px-6 section-y">
        <div className="max-w-2xl">
          <h2 className="text-title">Two plans. <span className="text-muted-foreground">Same features, different capacity.</span></h2>
          <div className="segmented relative mt-6 inline-grid grid-cols-2 rounded-md p-1 text-sm">
            <span aria-hidden className="pill absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded bg-card shadow-card" style={{ transform: billing === "year" ? "translateX(100%)" : "none" }} />
            {(["month", "year"] as const).map((b) => (
              <button key={b} onClick={() => setBilling(b)} className={"relative rounded px-4 py-1.5 font-medium transition-colors " + (billing === b ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>{b === "month" ? "Monthly" : "Yearly"}</button>
            ))}
          </div>
          <p className="text-meta mt-2 font-medium text-seal">Yearly: 2 months free</p>
        </div>
        <div className="sheet-grid mt-12 grid md:grid-cols-2">
          {(["solo", "agency"] as const).map((k) => {
            const p = PLANS[k];
            return (
              <div key={k} className={"cell relative flex flex-col p-8 " + (k === "agency" ? "cell-lead" : "")}>
                <div className="flex min-h-7 items-center justify-between gap-4">
                  <h3 className="text-section">{p.name}</h3>
                  {k === "agency" ? <span className="text-meta rounded-full bg-primary px-2.5 py-0.5 font-medium text-primary-foreground">Included in your trial</span> : <span className="text-meta">For freelancers</span>}
                </div>
                                <p className="text-meta mt-1">{k === "agency" ? "For studios with a team" : "One person, a few clients at a time"}</p>
                <p className="mt-6"><span className="text-title tabular-nums">{money(billing === "month" ? p.month : p.year, currency)}</span><span className="text-muted-foreground"> /{billing === "month" ? "month" : "year"}</span></p>
                {billing === "year" && <p className="text-meta mt-1">Billed yearly · you save {money(p.month * 12 - p.year, currency)}</p>}
                <dl className="bezel mt-8 grid grid-cols-3 divide-x divide-border rounded-lg text-sm">
                  {([["Active requests", p.requests], [p.users > 1 ? "Users" : "User", p.users], ["GB of files", p.storageGb]] as const).map(([l, v]) => (
                    <div key={l} className="flex min-w-0 flex-col justify-between px-3 py-3 sm:px-4"><dt className="text-meta break-words">{l}</dt><dd className="mt-1 text-section tabular-nums">{v}</dd></div>
                  ))}
                </dl>
                <Link to="/login" search={{ mode: "signup" }} className={"mt-8 block rounded-md py-3 text-center text-sm font-medium " + (k === "agency" ? "btn-primary" : "btn-quiet")}>Try 14 days</Link>
              </div>
            );
          })}
          <div className="cell flex flex-col gap-4 bg-muted/50 p-6 md:col-span-2 md:flex-row md:items-center md:gap-6 md:px-8">
            <p className="shrink-0 text-sm font-semibold">Both plans include</p>
            <ul className="flex flex-wrap gap-2 text-sm">
              {["Field-by-field approval and lock", "Automatic WebP conversion", "Webflow CSV", "Framer JSON", "ZIP export", "Your logo and color"].map((x) => (
                <li key={x} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-ink-soft"><Check className="size-3.5 shrink-0 text-primary" aria-hidden />{x}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-meta mt-4 max-w-2xl">During the 14-day trial you get the full Agency plan, with no credit card. VAT is included where it applies; outside Europe, checkout shows your local currency.</p>
      </section>

      <section id="faq" className="scroll-mt-16 border-t border-border">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <h2 className="text-title">Questions before you sign up</h2>
          <div className="mt-10 max-w-3xl"><Faq /></div>
        </div>
      </section>

      <section className="hero-wash border-t border-border">
        <div className="mx-auto max-w-5xl px-6 py-20 text-center md:py-28">
          <h2 className="text-title">Launch your next client's site on schedule.</h2>
          <p className="text-body mt-3 text-ink-soft">Free for 14 days, no card needed. Set up your first request in a few minutes.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/login" search={{ mode: "signup" }} className="btn-primary rounded-md px-6 py-3 text-sm font-medium">Start your free trial</Link>
            <a href="#pricing" className="btn-quiet rounded-md px-6 py-3 text-sm font-medium">Compare plans</a>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

const VALUE = [
  { k: "Collect", pts: ["Works on any phone", "See which project waits on what", "Reminders go out without you"], t: "One link, no client login", d: "Your client opens a private link and fills in each page, saving as they type. Lockcopy does the chasing with automatic reminders, and you see at a glance which projects wait on the client.", Snip: LinkSnip },
  { k: "Fit", pts: ["Live character count per field", "Photos resized to WebP"], t: "Your client knows how much to write", d: "Each field shows the limit your design allows, so clients write to fit the first time. No more guessing, no rewrites. Images are converted to WebP before they reach you.", Snip: LimitSnip },
  { k: "Ship", pts: ["Approved answers lock", "Files named by page and field"], t: "Paste or export in one click", d: "Approve field by field, then copy a page's approved text straight into Webflow or Framer, or download a CSV for the Webflow CMS, a JSON file for Framer or a ZIP of everything.", Snip: ExportSnip },
];

type Value = (typeof VALUE)[number];

function Tile({ v, className, big }: { v: Value; className?: string; big?: boolean }) {
  const { k, t, d, pts, Snip } = v;
  return (
    <article className={"cell grid min-w-0 gap-6 p-5 sm:p-8 " + (big ? "md:gap-10 md:p-12 " : "content-between ") + (className ?? "")}>
      <div className={"min-w-0 " + (big ? "md:grid md:grid-cols-2 md:items-end md:gap-12" : "")}>
        <div className="min-w-0">
        <p className="text-meta font-semibold text-primary">{k}</p>
        <h3 className="text-section mt-2">{t}</h3>
        <p className="text-body mt-3 max-w-md text-ink-soft">{d}</p>
        </div>
        {big && (
          <ul className="mt-5 space-y-2 text-sm md:mt-0">
            {pts.map((x) => <li key={x} className="flex items-center gap-2"><Check className="size-4 shrink-0 text-primary" aria-hidden />{x}</li>)}
          </ul>
        )}
      </div>
      <div className={"min-w-0 " + (big ? "snippet-canvas rounded-lg p-4 sm:p-8 md:p-12" : "")}><div className={big ? "mx-auto max-w-2xl" : ""}><Snip /></div></div>
    </article>
  );
}

function HeroPortal() {
  return (
    <div aria-hidden className="window-stage">
      <div className="surface-sheet overflow-hidden rounded-t-2xl border border-b-0 border-border">
        <div className="window-chrome grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-5 py-4 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">N</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Halden Architects website</p>
              <p className="text-meta truncate">Northfold Studio · sample request</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-meta hidden tabular-nums sm:inline">8 of 12 fields</span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted md:w-28"><div className="h-full w-2/3 rounded-full bg-seal" /></div>
          </div>
        </div>
        <div className="flex gap-0.5 border-b border-border bg-muted/40 px-2 py-1.5 text-sm sm:gap-1 md:px-6">
          {[["Home", "2 left"], ["Studio", "Done"], ["Contact", "Done"]].map(([n, st], i) => (
            <span key={n} className={"flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 sm:gap-2 sm:px-3 " + (i === 0 ? "tab-active font-medium" : "text-ink-soft")}>
              {n}<span className={"text-meta " + (st === "Done" ? "text-seal" : "")}>{st}</span>
            </span>
          ))}
        </div>
        <div className="grid gap-8 px-5 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] md:gap-10 md:px-8 md:py-8">
          <div className="grid content-start gap-6">
            <HeadlineField />
            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-medium">Subhead</p><p className="text-meta inline-flex items-center gap-1 tabular-nums text-seal"><Lock className="size-3" aria-hidden />58 / 100 · Approved</p></div>
              <div className="mt-2 rounded-md border border-border bg-muted/40 px-3 py-2.5 text-sm text-ink-soft">Homes and studios designed around light, timber and stone.</div>
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-medium">Cover photo</p><p className="text-meta tabular-nums">4.2 MB JPG → 380 KB WebP</p></div>
            <img src={coverShot.url} alt="" decoding="async" fetchPriority="high" className="mt-2 block aspect-[4/3] w-full rounded-md border border-border object-cover" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Sheet({ children, live }: { children: ReactNode; live?: boolean }) {
  return <div aria-hidden={live ? undefined : true} className="rounded-lg border border-border bg-background p-5 shadow-field md:p-6">{children}</div>;
}

const EXAMPLE_LINK = "lockcopy.com/c/k7f2q9-halden";

function LinkSnip() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(`https://${EXAMPLE_LINK}`); setCopied(true); } catch { return; }
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <Sheet live>
      <p className="text-meta mb-2">Client link · example</p>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border bg-background py-2 pl-3 pr-2">
        <span className="min-w-0 truncate text-sm tabular-nums text-ink-soft">lockcopy.com/c/<span className="text-foreground">k7f2q9-halden</span></span>
        <div className="flex shrink-0 gap-1.5">
          <button type="button" onClick={copy} className="btn-quiet rounded px-2.5 py-1 text-sm font-medium" aria-live="polite">{copied ? "Copied" : "Copy link"}</button>
          <Link to="/demo" className="btn-quiet rounded px-2.5 py-1 text-sm font-medium">Try it</Link>
        </div>
      </div>
      <div aria-hidden className="mt-6">
        <p className="text-meta mb-2">Your requests · example</p>
        <ul className="divide-y divide-border rounded-md border border-border bg-background text-sm">
          {([["Halden Architects", "Due Dec 12", 8, 12, "Waiting on client"], ["Reed Dental Clinic", "Due Dec 9", 14, 14, "To review"], ["Marlow Bakery", "Due Nov 28", 20, 20, "Approved"]] as const).map(([c, due, d, t, st]) => (
            <li key={c} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_6rem_7rem_8rem]">
              <span className="min-w-0 truncate font-medium">{c}</span>
              <span className="text-meta hidden tabular-nums sm:block">{due}</span>
              <span className="hidden items-center gap-2 sm:flex"><span className="h-1.5 w-14 overflow-hidden rounded-full bg-muted"><span className={"block h-full rounded-full " + (st === "Approved" ? "bg-seal" : "bg-primary")} style={{ width: `${(d / t) * 100}%` }} /></span><span className="text-meta tabular-nums">{d}/{t}</span></span>
              <span className={"text-meta justify-self-end whitespace-nowrap " + (st === "Approved" ? "text-seal" : st === "To review" ? "font-medium text-foreground" : "")}>{st}</span>
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden className="mt-6">
        <p className="text-meta mb-2">Automatic reminders · example</p>
        <ol className="grid grid-cols-3 rounded-md border border-border bg-background text-sm">
          {([["Dec 9", "3 days before", "Sent"], ["Dec 12", "Due date", "Next"], ["Dec 14", "2 days late", "If open"]] as const).map(([d, l, st], i) => (
            <li key={d} className={"min-w-0 px-3 py-2.5 " + (i > 0 ? "border-l border-border" : "")}>
              <p className="tabular-nums font-medium">{d}</p>
              <p className="text-meta">{l}</p>
              <p className={"text-meta mt-1 " + (st === "Sent" ? "text-seal" : st === "Next" ? "font-medium text-foreground" : "")}>{st}</p>
            </li>
          ))}
        </ol>
      </div>
    </Sheet>
  );
}

function LimitSnip() {
  return (
    <Sheet>
      <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-medium">Studio intro</p><p className="text-meta tabular-nums">84 / 84 · Limit reached</p></div>
      <div className="mt-2 rounded-md border border-border bg-background px-3 py-2.5 text-sm leading-relaxed">We design homes and workplaces around light, timber and stone, for clients who stay.<span className="ml-px inline-block h-4 w-px translate-y-0.5 bg-foreground" /></div>
      <p className="text-meta mt-2">The field stops at the limit, so the text always fits.</p>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border pt-4 text-sm">
        <span className="min-w-0 truncate"><span className="text-muted-foreground line-through">cover.jpg · 4.2 MB</span> <span className="mx-1 text-muted-foreground">→</span> cover.webp</span>
        <span className="shrink-0 tabular-nums font-medium">380 KB</span>
      </div>
    </Sheet>
  );
}

function ExportSnip() {
  return (
    <Sheet>
      <p className="text-meta inline-flex items-center gap-1.5 font-medium text-seal"><Lock className="size-3.5" aria-hidden />12 of 12 fields approved</p>
      <ul className="mt-3 divide-y divide-border rounded-md border border-border bg-background text-sm">
        {[["Webflow CMS", "halden-home.csv"], ["Framer", "halden-home.json"], ["All files", "halden-assets.zip"]].map(([k, f]) => (
          <li key={k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5">
            <span className="flex min-w-0 items-center gap-3"><span className="file-chip shrink-0">{(f ?? "").split(".").pop()?.toUpperCase()}</span><span className="min-w-0 truncate"><span className="font-medium">{k}</span> <span className="text-muted-foreground tabular-nums">{f}</span></span></span>
            <Download className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </li>
        ))}
      </ul>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-border bg-background px-3 py-2.5 text-sm">
        <span className="min-w-0 truncate"><span className="font-medium">Home page</span> <span className="text-muted-foreground">· headline, intro, contact line</span></span>
        <span className="btn-quiet shrink-0 rounded px-2.5 py-1 font-medium">Copy approved text</span>
      </div>
      <p className="text-meta mt-2">Paste each page straight into Webflow or Framer.</p>
    </Sheet>
  );
}

const STEPS = [
  { t: "Set up in minutes", d: "Pick a template for a business site, landing page, store or rebrand. Limits are already set per field: adjust them, add your own questions, send the link." },
  { t: "Your client fills it in", d: "They write from any phone, inside your limits. You don't chase anyone: Lockcopy emails a reminder 3 days before the deadline, on the day and 2 days after." },
  { t: "Review in one place", d: "Approve an answer with one click, or ask for a change with a note. Your client sees exactly what to fix." },
];

const REVIEW = [
  { f: "Hero headline", v: "Quiet buildings, made to last.", n: 30, max: 40, state: "approved" },
  { f: "Studio intro", v: "We design homes and workplaces around light, timber and stone.", n: 63, max: 120, state: "approved" },
  { f: "Contact line", v: "Book a site visit. We reply within two working days.", n: 52, max: 60, state: "change", note: "Add the phone number for site visits." },
] as const;

function AgencyReview() {
  return (
    <figure className="mt-16 max-w-4xl overflow-hidden rounded-xl border border-border bg-background text-foreground [box-shadow:0_0_0_1px_oklch(0_0_0/20%),0_24px_48px_-12px_oklch(0_0_0/45%)]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-5 py-3">
        <p className="min-w-0 truncate text-sm font-medium">Example request · Halden Architects, home page</p>
        <span className="text-meta shrink-0 tabular-nums">2 of 3 approved</span>
      </div>
      <ul className="divide-y divide-border">
        {REVIEW.map((r) => (
          <li key={r.f} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
              <p className="text-meta">{r.f} <span className={"tabular-nums " + (r.n > r.max ? "text-destructive" : "")}>· {r.n}/{r.max}</span></p>
              <p className="mt-1 text-sm text-foreground">{r.v}</p>
              {"note" in r && r.note && <p className="text-meta mt-1 inline-flex items-center gap-1.5"><MessageSquare className="size-3" aria-hidden />{r.note}</p>}
            </div>
            {r.state === "approved" ? (
              <span className="inline-flex shrink-0 items-center gap-1.5 justify-self-start rounded-md bg-seal/10 px-2.5 py-1 text-sm font-medium text-seal"><Lock className="size-3.5" aria-hidden />Approved</span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1.5 justify-self-start rounded-md border border-border px-2.5 py-1 text-sm text-muted-foreground"><MessageSquare className="size-3.5" aria-hidden />Change requested</span>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-card px-5 py-4">
        <span className="text-meta mr-auto inline-flex items-center gap-1.5 text-seal"><Check className="size-3.5" aria-hidden />Approved fields export as they are</span>
        {["Webflow CSV", "Framer JSON", "ZIP"].map((x) => (
          <span key={x} className="btn-quiet rounded-md px-3 py-1.5 text-sm font-medium">{x}</span>
        ))}
      </div>
      <figcaption className="sr-only">Example of the agency review screen: approved fields lock, one field gets a change request with a note, then approved content exports to Webflow, Framer or a ZIP.</figcaption>
    </figure>
  );
}

const TYPED = "Quiet buildings, made to last for generations.";
const FIT = "Quiet buildings, made to last.";
const LIMIT = 40;

// Plays once when the window scrolls into view: the client types until the field stops at the limit, rewrites to fit, then the field is approved and locks. Reduced motion keeps the final state.
function HeadlineField() {
  const ref = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(FIT);
  const [locked, setLocked] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      setLocked(false); setText("");
      const capped = TYPED.slice(0, LIMIT);
      const back = FIT.length - 1; // "Quiet buildings, made to last"
      let n = 0;
      const type = () => {
        if (n < capped.length) { n++; setText(capped.slice(0, n)); timer = window.setTimeout(type, 55); }
        else timer = window.setTimeout(erase, 1400);
      };
      const erase = () => {
        if (n > back) { n--; setText(capped.slice(0, n)); timer = window.setTimeout(erase, 40); }
        else timer = window.setTimeout(() => { setText(FIT); timer = window.setTimeout(() => setLocked(true), 700); }, 250);
      };
      timer = window.setTimeout(type, 600);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); window.clearTimeout(timer); };
  }, []);
  const len = text.length;
  const full = len >= LIMIT;
  return (
    <div ref={ref} className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium">Hero headline</p>
        <p className={"text-meta inline-flex items-center gap-1 tabular-nums transition-colors " + (locked ? "text-seal" : "")}>
          {locked && <Lock className="size-3" aria-hidden />}{len} / {LIMIT} · {locked ? "Approved" : full ? "Limit reached" : "Typing"}
        </p>
      </div>
      <div className={"mt-2 min-h-[2.75rem] rounded-md border px-3 py-2.5 text-sm transition-colors duration-300 " + (locked ? "border-seal/40 bg-seal/5" : full ? "border-foreground/30 bg-background" : "border-border bg-background")}>
        {text}{!locked && <span className="ml-px inline-block h-4 w-px translate-y-0.5 bg-foreground motion-safe:animate-caret" />}
      </div>
      <p className="text-meta mt-1.5">{locked ? "Approved by Northfold Studio · locked" : full ? `The field stops at ${LIMIT} characters, the limit your designer set.` : "Your client types. The count updates live."}</p>
    </div>
  );
}
