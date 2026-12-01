import { Testimonials } from "@/components/testimonials";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PLANS } from "@/lib/store";
import { money, useCurrency } from "@/lib/currency";
import { Link2, Ruler, Download, Check, Lock, MessageSquare } from "lucide-react";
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

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 pt-16 md:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-display mx-auto max-w-[16ch]">{HEADLINE}</h1>
            <p className="text-body mx-auto mt-6 max-w-xl text-ink-soft md:text-lg">Send clients one private link with a checklist per page and character limits that match your layout. Approve each answer, then export to Webflow, Framer or a ZIP.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
              <Link to="/login" search={{ mode: "signup" }} className="btn-primary rounded-md px-5 py-3 text-sm font-medium">Start your free trial</Link>
              <a href="#how" className="btn-quiet rounded-md px-5 py-3 text-sm font-medium">See how it works</a>
            </div>
            <p className="text-meta mt-4">14 days free on the Agency plan. No credit card.</p>
          </div>
          <figure className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-t-xl border border-b-0 border-border bg-card [box-shadow:var(--shadow-window)] md:mt-16">
            <img src={portalShot.url} alt="Lockcopy client portal: an architecture studio website request with page tabs, an approved headline and a cover photo" width={2200} height={1240} decoding="async" fetchPriority="high" className="block aspect-[110/62] h-auto w-full" />
          </figure>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-8"><StackBar /></div>
      </section>

      <section id="features" className="scroll-mt-16 border-b border-border">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-title">Stop chasing website content by email</h2>
            <p className="text-body mt-3 text-ink-soft">Everything your client needs to send, in one place, in the size your design expects.</p>
          </div>
          <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {VALUE.map(({ icon: Icon, t, d }) => (
              <div key={t} className="min-w-0">
                <span className="inline-flex size-10 items-center justify-center rounded-md border border-border bg-card text-foreground"><Icon className="size-5" aria-hidden /></span>
                <h3 className="text-section mt-5">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="scroll-mt-16 border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-title">How it works</h2>
            <p className="text-body mt-3 text-ink-soft">From the first link to the files in your site builder.</p>
          </div>
          <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map(({ t, d }, i) => (
              <li key={t} className="min-w-0 border-t border-foreground pt-6">
                <p className="text-meta tabular-nums">Step {i + 1}</p>
                <h3 className="text-section mt-2">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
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
        </div>
        <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
          {(["solo", "agency"] as const).map((k) => {
            const p = PLANS[k];
            return (
              <div key={k} className={"flex flex-col rounded-lg border bg-card p-8 " + (k === "agency" ? "border-foreground" : "border-border")}>
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-section">{p.name}</h3>
                  <span className="text-meta">{k === "agency" ? "For studios with a team" : "For freelancers"}</span>
                </div>
                <p className="mt-6"><span className="text-display tabular-nums">{money(billing === "month" ? p.month : p.year, currency)}</span><span className="text-muted-foreground"> /{billing === "month" ? "month" : "year"}</span></p>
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

      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-2xl px-6 section-y text-center">
          <h2 className="text-title">Use Lockcopy for your next client's website.</h2>
          <p className="text-body mt-3 text-ink-soft">Free for 14 days, no card needed. Set up your first request in a few minutes.</p>
          <Link to="/login" search={{ mode: "signup" }} className="btn-primary mt-8 inline-block rounded-md px-6 py-3 text-sm font-medium">Start your free trial</Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

const VALUE = [
  { icon: Link2, t: "One link, no client login", d: "Your client opens a private link and fills in each page. Answers save as they type, so they can finish later." },
  { icon: Ruler, t: "Limits that fit your layout", d: "Set a character limit per field and get images converted to WebP, so nothing breaks your design." },
  { icon: Download, t: "Export in one click", d: "Approve field by field, then export a CSV for the Webflow CMS, a JSON file for Framer or a ZIP." },
];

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
    <figure className="surface-sheet mx-auto mt-16 max-w-4xl overflow-hidden rounded-xl border border-border bg-background [box-shadow:var(--shadow-window)]">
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
