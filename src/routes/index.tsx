import { Testimonials } from "@/components/testimonials";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PLANS } from "@/lib/store";
import { money, useCurrency } from "@/lib/currency";
import { Check, Lock, MessageSquare } from "lucide-react";
import coverShot from "@/assets/studio-interior-768.webp.asset.json";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { StackBar, Faq } from "@/components/landing-sections";
import { Reveal } from "@/components/reveal";
import { faqSchema } from "@/lib/faq";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Collect & Approve Website Content for Webflow & Framer | Lockcopy" },
      { name: "description", content: "Collect website copy from clients inside your character limits, approve each field before you build, then export to Webflow or Framer. No client login needed." },
      { property: "og:title", content: "Collect & Approve Website Content for Webflow & Framer | Lockcopy" },
      { property: "og:description", content: "Collect website copy from clients inside your character limits, approve each field before you build, then export to Webflow or Framer. No client login needed." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://lockcopy.com" },
      { property: "og:image", content: "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png" },
      { name: "twitter:image", content: "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png" },
    ],
    links: [
      { rel: "canonical", href: "https://lockcopy.com" },
      { rel: "preload", href: coverShot.url, as: "image" },
    ],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Lockcopy", url: "https://lockcopy.com", applicationCategory: "BusinessApplication", operatingSystem: "Web", description: "Client content collection and approval portal for Webflow and Framer agencies, with character limits, field-by-field approval and Webflow CMS or Framer exports.", offers: [{ "@type": "Offer", name: "Solo", price: "19", priceCurrency: "USD" }, { "@type": "Offer", name: "Agency", price: "39", priceCurrency: "USD" }] }) }, { type: "application/ld+json", children: JSON.stringify(faqSchema()) }],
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

const HEADLINE = "Collect client content that fits your design.";

function Landing() {
  const [billing, setBilling] = useState<"month" | "year">("month");
  const currency = useCurrency();
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <section className="hero-wash overflow-hidden border-b border-border">
        <div className="mx-auto max-w-6xl px-6 pt-14 md:pt-20">
          <div className="max-w-3xl">
            <p className="text-meta font-semibold text-primary">For Webflow and Framer agencies</p>
            <h1 className="text-display mt-4 max-w-[18ch]">{HEADLINE}</h1>
            <p className="text-body mt-6 max-w-xl text-ink-soft md:text-lg">Get website copy and images approved before you build. Clients fill in one private link inside your character limits, automatic deadline reminders do the chasing, and you approve each field, then export to Webflow or Framer. No client login required.</p>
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
          <Reveal className="grid items-center gap-12 md:grid-cols-2">
            <div className="min-w-0">
              <p className="text-title max-w-[24ch]">Your layout holds 40 characters. <span className="text-ink-soft">Your client sends 46.</span></p>
              <p className="text-body mt-6 max-w-xl text-ink-soft">Then the project stalls: rewrites, chasing emails, a launch date that slips and a final invoice you can't send. Lockcopy shows the limit while they type, so copy arrives ready to paste. Approved copy locks, so no surprise rewrites after you've built the page.</p>
            </div>
            <FitCompare />
          </Reveal>
        </div>
      </section>

      <section id="features" className="ink-band scroll-mt-16 text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <Reveal>
          <h2 className="text-title max-w-[30ch]">From template to approved copy. <span className="text-primary-foreground/60">Without chasing a single client.</span></h2>
          <ol className="stagger mt-12 grid gap-px overflow-hidden rounded-xl bg-primary-foreground/15 md:grid-cols-2">
            <Step n={1} k="You set it up" t="Start from a template, limits included" d="Pick a business site, landing page, store or rebrand. Every field already has a limit: adjust it to your design, add your own questions and copy the link.">
              <TemplateSnip />
            </Step>
            <Step n={2} k="Your client writes" t="One link, no login. Reminders do the chasing" d="They fill each page from any phone, saving as they type. Over-limit answers must be shortened before sending, and photos arrive as WebP. Reminders go out before and after the deadline, so you never chase.">
              <LimitSnip />
            </Step>
            <Step n={3} k="You approve and ship" t="Approve field by field, then paste or export" d="Approve with one click or ask for a change with a note. Approved fields lock. Copy a page's text straight into Webflow or Framer, or download the CSV, JSON or ZIP." wide>
              <AgencyReview />
            </Step>
          </ol>
          </Reveal>
        </div>
      </section>

      <Testimonials />

      <section id="pricing" className="scroll-mt-16 mx-auto max-w-6xl px-6 section-y">
        <div className="max-w-2xl">
          <h2 className="text-title">Client copy, ready for your next website.</h2>
          <p className="text-body mt-3 text-ink-soft">Set character limits, approve each answer, and export the copy. Choose a plan for yourself or your team.</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="segmented inline-grid grid-cols-2 rounded-md p-1 text-sm">
            {(["month", "year"] as const).map((b) => (
              <button key={b} aria-label={b === "month" ? "Monthly" : "Yearly"} aria-pressed={billing === b} onClick={() => setBilling(b)} className={"inline-flex items-center justify-center gap-2 rounded px-3 py-2 font-medium transition-colors " + (billing === b ? "bg-primary text-primary-foreground shadow-btn" : "text-muted-foreground hover:text-foreground")}>
                {b === "month" ? "Monthly" : "Yearly"}
              </button>
            ))}
          </div>
          <span className="text-meta font-medium text-primary">2 months free with yearly billing</span>
          </div>
        </div>
        <Reveal className="mt-8"><div className="grid gap-4 md:grid-cols-2 md:gap-px md:overflow-hidden md:rounded-lg md:border md:border-border md:bg-border">
          {(["solo", "agency"] as const).map((k) => {
            const p = PLANS[k];
            return (
              <div key={k} className={"cell relative flex flex-col rounded-lg border border-border p-6 md:rounded-none md:border-0 md:p-8 " + (k === "agency" ? "cell-lead" : "")}>
                <div className="grid min-h-7 grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <h3 className="text-section">{p.name}</h3>
                  {k === "agency" ? <span className="text-meta rounded border border-primary/10 bg-primary/5 px-2 py-1 font-medium text-primary">Included in your trial</span> : <span className="text-meta">For freelancers</span>}
                </div>
                <p className="text-meta mt-2 md:min-h-10">{k === "agency" ? "Assign requests and review client copy together." : "Collect and approve client copy without juggling documents."}</p>
                <p key={billing} className="price-swap mt-6 flex items-baseline gap-1"><span className="text-title tabular-nums">{billing === "year" ? `${currency === "EUR" ? "€" : "$"}${(p.year / 12).toFixed(2)}` : money(p.month, currency)}</span><span className="text-muted-foreground">/month</span></p>
                {billing === "year" && <div className="mt-2"><p className="price-swap text-meta">{money(p.year, currency)} billed yearly</p><p className="text-meta mt-1 font-medium">Save {money(p.month * 12 - p.year, currency)} a year · 2 months free</p></div>}
                <dl className="mt-6 grid grid-cols-3 divide-x divide-primary/10 rounded-md border border-primary/10 bg-background text-sm shadow-field">
                  {([["Active requests", p.requests], [p.users > 1 ? "Users" : "User", p.users], ["GB of files", p.storageGb]] as const).map(([l, v]) => (
                    <div key={l} className="flex min-w-0 flex-col justify-between px-3 py-3 sm:px-4"><dt className="text-meta break-words">{l}</dt><dd className="mt-1 text-section tabular-nums text-primary">{v}</dd></div>
                  ))}
                </dl>
                {k === "agency" && <p className="text-meta mt-4 font-medium">One subscription for your team, not a price per user.</p>}
                <p className="text-meta mt-4">{k === "agency" ? "Hide the “Powered by Lockcopy” link on a paid Agency plan." : "Your logo and colour, with a small “Powered by Lockcopy” link."}</p>
                <div className="mt-auto pt-6"><Link to="/login" search={{ mode: "signup" }} className={"block rounded-md py-3 text-center text-sm font-medium " + (k === "agency" ? "btn-primary" : "btn-quiet")}>Try 14 days</Link></div>
              </div>
            );
          })}
        </div></Reveal>
          <div className="mt-8 border-y border-border py-6">
            <p className="shrink-0 text-sm font-semibold">Both plans include</p>
            <ul className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              {["Field-by-field approval and lock", "Automatic WebP conversion", "Webflow, Framer and ZIP export", "Your logo and color"].map((x) => (
                <li key={x} className="flex min-w-0 items-start gap-2 text-ink-soft"><Check className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />{x}</li>
              ))}
            </ul>
          </div>
          <div className="mt-5 max-w-3xl">
            <p className="text-meta font-semibold text-foreground">What counts as an active request?</p>
            <p className="text-meta mt-1">Unarchived requests with the client link switched on. Archive a request or switch off its link to free a slot. Completing it alone does not free a slot.</p>
          </div>
        <p className="text-meta mt-4 max-w-2xl">During the 14-day trial you get the full Agency plan, with no credit card. VAT is included where it applies; outside Europe, checkout shows your local currency.</p>
      </section>

      <section id="faq" className="scroll-mt-16 border-t border-border">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <h2 className="text-title">Questions before you sign up</h2>
          <Reveal className="mt-10 max-w-3xl"><Faq /></Reveal>
        </div>
      </section>

      <section className="hero-wash border-t border-border">
        <div className="mx-auto max-w-5xl px-6 py-20 text-center md:py-28">
          <Reveal>
          <h2 className="text-title">Launch your next client's site on schedule.</h2>
          <p className="text-body mt-3 text-ink-soft">Free for 14 days, no card needed. Set up your first request in a few minutes.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/login" search={{ mode: "signup" }} className="btn-primary rounded-md px-6 py-3 text-sm font-medium">Start your free trial</Link>
            <a href="#pricing" className="btn-quiet rounded-md px-6 py-3 text-sm font-medium">Compare plans</a>
          </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Step({ n, k, t, d, wide, children }: { n: number; k: string; t: string; d: string; wide?: boolean; children: ReactNode }) {
  return (
    <li className={"grid min-w-0 content-between gap-8 bg-primary p-5 sm:p-8 " + (wide ? "md:col-span-2 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:items-center md:gap-12 md:p-12" : "")}>
      <div className="min-w-0">
        <p className="text-meta font-semibold text-primary-foreground/60"><span className="tabular-nums">{n}</span> · {k}</p>
        <h3 className="text-section mt-3">{t}</h3>
        <p className="text-body mt-3 max-w-md text-primary-foreground/70">{d}</p>
      </div>
      <div className="min-w-0 text-foreground">{children}</div>
    </li>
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
            <img src={coverShot.url} alt="" width={768} height={960} decoding="async" fetchPriority="high" className="mt-2 block aspect-[4/3] w-full rounded-md border border-border object-cover" />
          </div>
        </div>
        <p className="text-meta border-t border-border px-5 py-3 md:px-8">Powered by <span className="font-semibold text-foreground">Lockcopy</span></p>
      </div>
    </div>
  );
}

function Sheet({ children, live }: { children: ReactNode; live?: boolean }) {
  return <div aria-hidden={live ? undefined : true} className="rounded-lg border border-border bg-background p-5 shadow-field md:p-6">{children}</div>;
}

const EXAMPLE_LINK = "lockcopy.com/c/k7f2q9-halden";

const TEMPLATES = [["Landing page", "6 fields"], ["5-page website", "24 fields"], ["Online store", "18 fields"]] as const;

function TemplateSnip() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(`https://${EXAMPLE_LINK}`); setCopied(true); } catch { return; }
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <Sheet live>
      <p className="text-meta mb-2">New request · example</p>
      <ul aria-hidden className="grid gap-2 text-sm sm:grid-cols-3">
        {TEMPLATES.map(([t, f], i) => (
          <li key={t} className={"min-w-0 rounded-md border px-3 py-2.5 " + (i === 0 ? "border-primary bg-card" : "border-border")}>
            <p className="truncate font-medium">{t}</p><p className="text-meta">{f}</p>
          </li>
        ))}
      </ul>
      <ul aria-hidden className="mt-4 divide-y divide-border rounded-md border border-border text-sm">
        {([["Hero headline", 40], ["Subhead", 100], ["Button text", 20]] as const).map(([f, l]) => (
          <li key={f} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-3 py-2"><span className="truncate">{f}</span><span className="text-meta tabular-nums">max {l}</span></li>
        ))}
      </ul>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border py-2 pl-3 pr-2">
        <span className="min-w-0 truncate text-sm tabular-nums text-ink-soft">lockcopy.com/c/<span className="text-foreground">k7f2q9-halden</span></span>
        <div className="flex shrink-0 gap-1.5">
          <button type="button" onClick={copy} className="btn-quiet rounded px-2.5 py-1 text-sm font-medium" aria-live="polite"><span key={String(copied)} className="copy-swap inline-flex items-center gap-1">{copied && <Check className="size-3.5" aria-hidden />}{copied ? "Copied" : "Copy link"}</span></button>
          <Link to="/demo" className="btn-quiet rounded px-2.5 py-1 text-sm font-medium">Try it</Link>
        </div>
      </div>
    </Sheet>
  );
}

function LimitSnip() {
  return (
    <Sheet>
      <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-medium">Studio intro</p><p className="text-meta tabular-nums">84 / 84 · Limit reached</p></div>
      <div className="mt-2 rounded-md border border-border bg-background px-3 py-2.5 text-sm leading-relaxed">We design homes and workplaces around light, timber and stone, for clients who stay.<span className="ml-px inline-block h-4 w-px translate-y-0.5 bg-foreground" /></div>
      <p className="text-meta mt-2">Over the limit? Shorten the text before saving or sending.</p>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border pt-4 text-sm">
        <span className="min-w-0 truncate"><span className="text-muted-foreground line-through">cover.jpg · 4.2 MB</span> <span className="mx-1 text-muted-foreground">→</span> cover.webp</span>
        <span className="shrink-0 tabular-nums font-medium">380 KB</span>
      </div>
      <ol className="mt-5 grid grid-cols-3 border-t border-border pt-4 text-sm">
        {([["Dec 9", "3 days before", "Sent"], ["Dec 12", "Due date", "Next"], ["Dec 14", "2 days late", "If open"]] as const).map(([d, l, st], i) => (
          <li key={d} className={"min-w-0 " + (i > 0 ? "border-l border-border pl-3" : "")}>
            <p className="tabular-nums font-medium">{d}</p>
            <p className="text-meta truncate">{l}</p>
            <p className={"text-meta mt-1 " + (st === "Sent" ? "text-seal" : st === "Next" ? "font-medium text-foreground" : "")}>{st}</p>
          </li>
        ))}
      </ol>
      <p className="text-meta mt-2">Automatic reminders · example dates</p>
    </Sheet>
  );
}

const REVIEW = [
  { f: "Hero headline", v: "Quiet buildings, made to last.", n: 30, max: 40, state: "approved" },
  { f: "Studio intro", v: "We design homes and workplaces around light, timber and stone.", n: 63, max: 120, state: "approved" },
  { f: "Contact line", v: "Book a site visit. We reply within two working days.", n: 52, max: 60, state: "change", note: "Add the phone number for site visits." },
] as const;

function AgencyReview() {
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-background text-foreground [box-shadow:0_0_0_1px_oklch(0_0_0/20%),0_24px_48px_-12px_oklch(0_0_0/45%)]">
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
        <span className="text-meta mr-auto inline-flex items-center gap-1.5 text-seal"><Check className="size-3.5" aria-hidden />Ready to paste</span>
        {["Copy page (with labels)", "CSV", "JSON", "ZIP"].map((x) => (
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

// Plays once when the window scrolls into view: the client types to the limit, rewrites to fit, then the field is approved and locks. Reduced motion keeps the final state.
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
          {locked && <Lock className="demo-lock-stamp size-3" aria-hidden />}<span key={len} className={locked ? "" : "demo-count inline-block"}>{len}</span> / {LIMIT} · {locked ? "Approved" : full ? "Limit reached" : "Typing"}
        </p>
      </div>
      <div className={"mt-2 min-h-[2.75rem] rounded-md border px-3 " + (full && !locked ? "bench-nudge " : "") + " py-2.5 text-sm transition-colors duration-300 " + (locked ? "border-seal/40 bg-seal/5" : full ? "border-foreground/30 bg-background" : "border-border bg-background")}>
        {text}{!locked && <span className="ml-px inline-block h-4 w-px translate-y-0.5 bg-foreground motion-safe:animate-caret" />}
      </div>
      <p className="text-meta mt-1.5">{locked ? "Approved by Northfold Studio · locked" : full ? `At the ${LIMIT}-character limit. Extra characters must be removed before sending.` : "Your client types. The count updates live."}</p>
    </div>
  );
}
