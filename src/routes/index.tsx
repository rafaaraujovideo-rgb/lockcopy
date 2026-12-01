import { Testimonials } from "@/components/testimonials";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { PLANS } from "@/lib/store";
import { money, useCurrency } from "@/lib/currency";
import { Download, Check, Lock, MessageSquare } from "lucide-react";
import portalShot from "@/assets/client_portal_halden.webp.asset.json";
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

const HEADLINE = "Collect client website content on time, fitted to your design.";

function Landing() {
  const [billing, setBilling] = useState<"month" | "year">("month");
  const currency = useCurrency();
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <section className="hero-wash overflow-hidden border-b border-border">
        <div className="mx-auto max-w-6xl px-6 pt-14 md:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-meta font-semibold text-primary">For Webflow and Framer studios</p>
            <h1 className="text-display mx-auto mt-4 max-w-[18ch]">{HEADLINE}</h1>
            <p className="text-body mx-auto mt-6 max-w-xl text-ink-soft md:text-lg">Send clients one private link with a checklist per page and character limits that match your layout. Approve each answer, then export to Webflow, Framer or a ZIP.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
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

      <section id="features" className="scroll-mt-16 border-b border-border">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end">
            <h2 className="text-title max-w-[18ch]">Stop chasing website content by email</h2>
            <p className="text-body max-w-md text-ink-soft md:justify-self-end">Everything your client needs to send, in one place, in the size your design expects.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-12">
            <Tile v={VALUE[1]!} className="md:col-span-12" big />
            <Tile v={VALUE[0]!} className="md:col-span-6" />
            <Tile v={VALUE[2]!} className="md:col-span-6" />
          </div>
        </div>
      </section>

      <section id="how" className="ink-band scroll-mt-16 text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-title">How it works</h2>
            <p className="text-body mt-3 text-primary-foreground/70">From the first link to the files in your site builder.</p>
          </div>
          <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map(({ t, d }, i) => (
              <li key={t} className="relative min-w-0">
                <div className="flex items-center gap-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-foreground text-sm font-semibold tabular-nums text-primary">{i + 1}</span>
                  {i < STEPS.length - 1 && <span aria-hidden className="hidden h-px flex-1 bg-primary-foreground/25 md:block" />}
                </div>
                <h3 className="text-section mt-5">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-primary-foreground/70">{d}</p>
              </li>
            ))}
          </ol>
          <AgencyReview />
        </div>
      </section>

      <Testimonials />

      <section id="pricing" className="scroll-mt-16 mx-auto max-w-6xl px-6 section-y">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-title">Simple pricing</h2>
          <p className="text-body mt-3 text-ink-soft">Two plans. Same features, different team size.</p>
          <div className="segmented relative mt-6 inline-grid grid-cols-2 rounded-md p-1 text-sm">
            <span aria-hidden className="pill absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded bg-card shadow-card" style={{ transform: billing === "year" ? "translateX(100%)" : "none" }} />
            {(["month", "year"] as const).map((b) => (
              <button key={b} onClick={() => setBilling(b)} className={"relative rounded px-4 py-1.5 font-medium transition-colors " + (billing === b ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>{b === "month" ? "Monthly" : "Yearly"}</button>
            ))}
          </div>
          <p className="text-meta mt-2 font-medium text-seal">Yearly: 2 months free</p>
        </div>
        <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
          {(["solo", "agency"] as const).map((k) => {
            const p = PLANS[k];
            return (
              <div key={k} className={"relative flex flex-col rounded-2xl p-8 " + (k === "agency" ? "surface-sheet ring-2 ring-primary" : "border border-border bg-card")}>
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-section">{p.name}</h3>
                  <span className="text-meta">{k === "agency" ? "For studios with a team" : "For freelancers"}</span>
                </div>
                {k === "agency" && <span className="text-meta absolute -top-3 left-8 rounded-full bg-primary px-3 py-0.5 font-medium text-primary-foreground">Included in your trial</span>}
                <p className="mt-6"><span className="text-display tabular-nums">{money(billing === "month" ? p.month : p.year, currency)}</span><span className="text-muted-foreground"> /{billing === "month" ? "month" : "year"}</span></p>
                {billing === "year" && <p className="text-meta mt-1">Billed yearly · you save {money(p.month * 12 - p.year, currency)}</p>}
                <dl className="mt-8 grid grid-cols-3 border-t border-border pt-5 text-sm">
                  {([["Active requests", p.requests], [p.users > 1 ? "Users" : "User", p.users], ["GB of files", p.storageGb]] as const).map(([l, v]) => (
                    <div key={l}><dt className="text-meta">{l}</dt><dd className="mt-1 text-section tabular-nums">{v}</dd></div>
                  ))}
                </dl>
                <Link to="/login" search={{ mode: "signup" }} className={"mt-8 block rounded-md py-3 text-center text-sm font-medium " + (k === "agency" ? "btn-primary" : "btn-quiet")}>Try 14 days</Link>
              </div>
            );
          })}
        </div>
        <p className="text-body mx-auto mt-8 max-w-3xl text-center text-ink-soft"><span className="font-semibold text-foreground">Both plans include</span> field-by-field approval and lock, automatic WebP conversion, Webflow CSV, Framer JSON and ZIP exports, and your logo and color on the client portal.</p>
        <p className="text-meta mx-auto mt-4 max-w-2xl text-center">During the 14-day trial you get the full Agency plan, with no credit card. VAT is included where it applies; outside Europe, checkout shows your local currency.</p>
      </section>

      <section id="faq" className="scroll-mt-16 border-t border-border">
        <div className="mx-auto max-w-3xl px-6 section-y">
          <h2 className="text-title text-center">Questions before you sign up</h2>
          <div className="mt-10"><Faq /></div>
        </div>
      </section>

      <section className="px-6 pb-16 md:pb-24">
        <div className="hero-wash surface-sheet mx-auto max-w-5xl rounded-3xl px-6 py-16 text-center md:py-24">
          <h2 className="text-title">Use Lockcopy for your next client's website.</h2>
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
  { k: "Collect", pts: ["Works on any phone", "Reminders before the deadline"], t: "One link, no client login", d: "Your client opens a private link and fills in each page. Answers save as they type, so they can stop and finish later.", Snip: LinkSnip },
  { k: "Fit", pts: ["Live character count per field", "Photos resized to WebP"], t: "Limits that fit your layout", d: "Each field has the character limit your design allows, and images are converted to WebP before they reach you.", Snip: LimitSnip },
  { k: "Ship", pts: ["Approved answers lock", "Files named by page and field"], t: "Export in one click", d: "Approve field by field, then download a CSV for the Webflow CMS, a JSON file for Framer or a ZIP of everything.", Snip: ExportSnip },
];

type Value = (typeof VALUE)[number];

function Tile({ v, className, big }: { v: Value; className?: string; big?: boolean }) {
  const { k, t, d, pts, Snip } = v;
  return (
    <article className={"snippet-canvas grid min-w-0 gap-6 rounded-2xl p-5 sm:p-8 " + (big ? "md:grid-cols-2 md:items-center md:gap-12 md:p-12 " : "content-between ") + (className ?? "")}>
      <div className="min-w-0">
        <p className="text-meta font-semibold text-primary">{k}</p>
        <h3 className={(big ? "text-title" : "text-section") + " mt-2"}>{t}</h3>
        <p className="text-body mt-3 max-w-md text-ink-soft">{d}</p>
        {big && (
          <ul className="mt-5 space-y-2 text-sm">
            {pts.map((x) => <li key={x} className="flex items-center gap-2"><Check className="size-4 shrink-0 text-primary" aria-hidden />{x}</li>)}
          </ul>
        )}
      </div>
      <div className="min-w-0"><Snip /></div>
    </article>
  );
}

function HeroPortal() {
  return (
    <div aria-hidden className="bezel -mb-px rounded-t-2xl p-2 pb-0 md:p-3 md:pb-0">
      <div className="overflow-hidden rounded-t-xl border border-b-0 border-border bg-card [box-shadow:var(--shadow-window)]">
        <div className="flex items-center gap-3 border-b border-border px-4 py-3 md:px-6">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">N</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Halden Architects website</p>
            <p className="text-meta truncate">Northfold Studio · sample request</p>
          </div>
          <div className="ml-auto hidden items-center gap-3 sm:flex">
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-muted"><div className="h-full w-2/3 rounded-full bg-seal" /></div>
            <span className="text-meta tabular-nums">67%</span>
          </div>
        </div>
        <div className="grid md:grid-cols-[13rem_minmax(0,1fr)]">
          <nav className="hidden border-r border-border p-3 md:block">
            {[["Home", "2 left"], ["Studio", "Done"], ["Contact", "Done"]].map(([n, st], i) => (
              <div key={n} className={`flex items-center justify-between rounded-md px-3 py-2 text-sm ${i === 0 ? "bg-muted font-medium" : "text-ink-soft"}`}>
                <span>{n}</span><span className={`text-meta ${st === "Done" ? "text-accent-foreground" : ""}`}>{st}</span>
              </div>
            ))}
          </nav>
          <div className="grid gap-4 p-4 md:grid-cols-2 md:p-6">
            <div className="md:col-span-2">
              <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-medium">Hero headline</p><p className="text-meta tabular-nums text-destructive">46 / 40 · Too long</p></div>
              <div className="mt-2 rounded-md border border-destructive/50 bg-background px-3 py-2.5 text-sm">Quiet buildings, made to last for <span className="bg-destructive/10 text-destructive line-through decoration-destructive/60">generations.</span></div>
              <p className="text-meta mt-1.5">Your designer set 40 characters for this line. Shorten by 6.</p>
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-medium">Subhead</p><p className="text-meta inline-flex items-center gap-1 tabular-nums text-accent-foreground"><Lock className="size-3" aria-hidden />58 / 100 · Locked</p></div>
              <div className="mt-2 rounded-md border border-border bg-muted/40 px-3 py-2.5 text-sm text-ink-soft">Homes and studios designed around light, timber and stone.</div>
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-medium">Cover photo</p><p className="text-meta inline-flex items-center gap-1 tabular-nums text-accent-foreground"><Lock className="size-3" aria-hidden />WebP · 380 KB</p></div>
              <img src={portalShot.url} alt="" width={2200} height={1240} decoding="async" fetchPriority="high" className="mt-2 block aspect-[16/7] w-full rounded-md border border-border object-cover object-right" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sheet({ children, live }: { children: ReactNode; live?: boolean }) {
  return <div aria-hidden={live ? undefined : true} className="surface-sheet rounded-xl border border-border p-5 md:p-6">{children}</div>;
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
      <div aria-hidden className="mt-5 grid grid-cols-3 gap-2 text-sm">
        {[["Home", "Done"], ["Studio", "Done"], ["Contact", "2 left"]].map(([pg, st]) => (
          <div key={pg} className="min-w-0 rounded-md border border-border bg-background px-3 py-2">
            <p className="truncate font-medium">{pg}</p>
            <p className={"text-meta truncate " + (st === "Done" ? "" : "text-foreground")}>{st}</p>
          </div>
        ))}
      </div>
      <p aria-hidden className="text-meta mt-4 inline-flex items-center gap-1.5"><Check className="size-3.5" aria-hidden />Saved a few seconds ago</p>
    </Sheet>
  );
}

function LimitSnip() {
  return (
    <Sheet>
      <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-medium">Studio intro</p><p className="text-meta tabular-nums text-destructive">104 / 90</p></div>
      <div className="mt-2 rounded-md border border-destructive/50 bg-background px-3 py-2.5 text-sm leading-relaxed">We design homes and workplaces around light, timber and stone, for clients who plan to stay <span className="bg-destructive/10 text-destructive line-through decoration-destructive/60">for decades.</span></div>
      <p className="text-meta mt-2">Shorten by 14 characters to fit the layout.</p>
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
      <p className="text-meta">12 of 12 fields approved</p>
      <ul className="mt-3 divide-y divide-border rounded-md border border-border bg-background text-sm">
        {[["Webflow CMS", "halden-home.csv"], ["Framer", "halden-home.json"], ["All files", "halden-assets.zip"]].map(([k, f]) => (
          <li key={k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5">
            <span className="min-w-0 truncate"><span className="font-medium">{k}</span> <span className="text-muted-foreground tabular-nums">{f}</span></span>
            <Download className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

const STEPS = [
  { t: "Send a checklist", d: "Start from a template for a business site, landing page, store or rebrand, and send the link." },
  { t: "Your client fills it in", d: "Lockcopy emails a reminder 3 days before the deadline, on the day and 2 days after." },
  { t: "Approve and export", d: "Approve each answer or ask for a change. Approved answers lock, then go straight to your site builder." },
];

const REVIEW = [
  { f: "Hero headline", v: "Quiet buildings, made to last.", n: 31, max: 40, state: "approved" },
  { f: "Studio intro", v: "We design homes and workplaces around light, timber and stone.", n: 63, max: 120, state: "approved" },
  { f: "Contact line", v: "Book a site visit — we reply within two working days, usually sooner.", n: 70, max: 60, state: "change" },
] as const;

function AgencyReview() {
  return (
    <figure className="mx-auto mt-16 max-w-4xl overflow-hidden rounded-xl border border-border bg-background text-foreground [box-shadow:var(--shadow-window)]">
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
            </div>
            {r.state === "approved" ? (
              <span className="inline-flex shrink-0 items-center gap-1.5 justify-self-start rounded-md bg-card px-2.5 py-1 text-sm text-foreground shadow-card"><Lock className="size-3.5" aria-hidden />Approved</span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1.5 justify-self-start rounded-md border border-border px-2.5 py-1 text-sm text-muted-foreground"><MessageSquare className="size-3.5" aria-hidden />Change requested</span>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-card px-5 py-4">
        <span className="text-meta mr-auto inline-flex items-center gap-1.5"><Check className="size-3.5" aria-hidden />Approved fields export as they are</span>
        {["Webflow CSV", "Framer JSON", "ZIP"].map((x) => (
          <span key={x} className="btn-quiet rounded-md px-3 py-1.5 text-sm font-medium">{x}</span>
        ))}
      </div>
      <figcaption className="sr-only">Example of the agency review screen: approved fields lock, one field over its limit gets a change request, then approved content exports to Webflow, Framer or a ZIP.</figcaption>
    </figure>
  );
}
