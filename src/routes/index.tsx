import { Testimonials } from "@/components/testimonials";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import type React from "react";
import { PLANS } from "@/lib/store";
import { money, useCurrency } from "@/lib/currency";
import { Lock } from "lucide-react";
import portalShot from "@/assets/client_portal_screen.webp.asset.json";
import { SpecLabel, Ruler, LimitCounter, OverflowMark } from "@/components/spec";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { HeroStage } from "@/components/hero-stage";
import { Reveal, ReminderTimeline } from "@/components/reveal";
import { BeforeAfter, SampleExport, SavingsCalc, StackBar, WebpTry, Faq, LockToggle, ExportPeek } from "@/components/landing-sections";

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
// The headline sits inside its own character limit — the same rule Lockcopy gives clients.
const HEADLINE_LIMIT = 70;

function Landing() {
  const [billing, setBilling] = useState<"month" | "year">("month");
  const currency = useCurrency();
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 pb-16 pt-14 md:pb-20 md:pt-20">
          <div className="grid gap-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:items-end md:gap-14">
            <div>
              <SpecLabel field="Home · Hero headline" measure="Max 70 characters" className="mb-5" />
              <h1 className="text-display">{HEADLINE}</h1>
              <div className="mt-5 flex max-w-md items-end gap-3" aria-hidden>
                <Ruler count={HEADLINE.length} limit={HEADLINE_LIMIT} className="flex-1" />
                <LimitCounter count={HEADLINE.length} limit={HEADLINE_LIMIT} suffix="characters" />
              </div>
            </div>
            <div className="md:pb-2">
              <p className="text-base leading-relaxed text-ink-soft md:text-lg">Send clients one private link with page-by-page checklists and strict character limits. No client login. Approve each answer and export it to the Webflow CMS, Framer or a ZIP.</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link to="/login" search={{ mode: "signup" }} className="btn-primary rounded-md px-5 py-3 text-sm font-medium">Start your free trial</Link>
                <a href="#features" className="text-sm font-medium text-foreground underline decoration-border decoration-1 underline-offset-[6px] transition-colors hover:decoration-foreground">See how it works</a>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">14 days free on the Agency plan. No credit card.</p>
            </div>
          </div>
          <div className="mt-14 md:mt-16"><HeroStage /></div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-8"><StackBar /></div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:items-end md:gap-14">
            <div className="min-w-0"><SpecLabel field="The problem" className="mb-4" /><h2 className="text-title max-w-xl">Still chasing clients for website copy and photos by email? You're probably still waiting for some of it.</h2></div>
            <p className="text-body text-ink-soft md:pb-1">Answers arrive across emails, attachments and chat. Lockcopy turns them into one checklist per page, with nothing left out.</p>
          </div>
          <Reveal><div className="mt-10"><BeforeAfter /></div></Reveal>
        </div>
      </section>

      <section id="features" className="scroll-mt-16 border-b border-border">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <SpecLabel field="The workflow" measure="5 steps" className="mb-4" />
          <h2 className="text-title max-w-2xl">Client onboarding for website content, built for Webflow and Framer</h2>
          <p className="text-body mt-3 max-w-xl text-ink-soft">One request, from the first link to the files in your site builder.</p>
          <ol className="mt-12 border-t border-border">
            <Step stage="You send" t="A checklist per page" d="Start from a template for a business site, landing page, online store or rebrand. Each page lists the text and files you need, with a limit that fits your layout.">
              <div className="space-y-1.5 text-xs">{["Home · Hero headline", "Home · 3 service blurbs", "About · Team photos"].map((x) => <div key={x} className="flex justify-between rounded-md border border-border bg-background px-2.5 py-1.5"><span>{x}</span><span className="text-muted-foreground">required</span></div>)}</div>
            </Step>
            <Step stage="Client fills" t="No account for your client" d="Your client opens a private link. Answers save as they type, so they can finish later. Images are converted to WebP.">
              <div className="rounded-md border border-border bg-background p-3 text-xs"><p className="text-muted-foreground">Hero headline</p><p className="mt-1 font-medium">Fresh bread, every morning since 1987<span className="animate-caret">|</span></p><p className="mt-2 text-micro text-seal">● Saved</p></div>
              <div className="mt-3"><WebpTry /></div>
              <div className="mt-3 rounded-md border border-border bg-background p-3 text-xs"><div className="flex justify-between"><span className="text-muted-foreground">Service blurb · sample</span><LimitCounter count={48} limit={40} /></div><p className="mt-1 font-medium"><OverflowMark text="We bake sourdough by hand, every single morning." limit={40} /></p><p className="mt-2 text-micro text-muted-foreground">Text past the limit is marked, so it never breaks your layout.</p></div>
            </Step>
            <Step stage="Lockcopy reminds" t="Reminders that send themselves" d="Set a deadline and Lockcopy emails your client 3 days before, on the day and 2 days after. Each email says how many items are still missing.">
              <ReminderTimeline />
            </Step>
            <Step stage="You review" t="Approve field by field" d="Approve each answer or ask for a change with a note. Approved answers are locked and can't be edited.">
              <LockToggle />
            </Step>
            <Step stage="You export" t="Straight into your site builder" d="A ZIP with a folder per page, a CSV for the Webflow CMS and a JSON file for Framer.">
              <ExportPeek />
            </Step>
          </ol>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 section-y">
          <SpecLabel field="Client portal" measure="Unedited" className="mb-4" />
          <h2 className="text-title max-w-xl">What your client sees when they open the link</h2>
          <Reveal><figure className="mt-10 overflow-hidden rounded-lg border border-border bg-card shadow-card">
            <img src={portalShot.url} alt="Lockcopy client portal: Brand Launch Website request with page tabs, an approved headline and a cover photo upload" width={2200} height={1240} loading="lazy" decoding="async" className="block aspect-[110/62] h-auto w-full" />
            <figcaption className="text-meta flex justify-between gap-4 border-t border-border px-4 py-2.5"><span>Client portal · unedited screenshot</span><span>Taken from a test request</span></figcaption>
          </figure></Reveal>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl space-y-20 px-6 section-y">
          <Reveal><SampleExport /></Reveal>
          <div>
            <h2 className="text-title max-w-xl">Work out how many hours you spend chasing client content.</h2>
            <Reveal><div className="mt-8"><SavingsCalc /></div></Reveal>
          </div>
        </div>
      </section>

      <Testimonials />

      <section id="pricing" className="scroll-mt-16 mx-auto max-w-6xl px-6 section-y">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0"><SpecLabel field="Pricing" measure="2 plans" className="mb-4" /><h2 className="text-title">Pricing</h2><p className="text-body mt-2 text-ink-soft">Two plans. Same features, different team size.</p></div>
          <div className="relative inline-grid grid-cols-2 rounded-md border border-border bg-muted p-1 text-sm">
            <span aria-hidden className="pill absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded bg-card shadow-card" style={{ transform: billing === "year" ? "translateX(100%)" : "none" }} />
            {(["month", "year"] as const).map((b) => (
              <button key={b} onClick={() => setBilling(b)} className={"relative rounded px-4 py-1.5 font-medium transition-colors " + (billing === b ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>{b === "month" ? "Monthly" : "Yearly"}</button>
            ))}
          </div>
        </div>
        <Reveal><div className="mt-10 grid overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2" style={{ gap: 1 }}>
          {(["solo", "agency"] as const).map((k) => {
            const p = PLANS[k];
            return (
              <div key={k} className="flex flex-col bg-card p-8">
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
        </div></Reveal>
        <p className="text-body mt-6 max-w-3xl text-ink-soft"><span className="font-semibold text-foreground">Both plans include</span> field-by-field approval and lock, automatic WebP conversion, Webflow CSV, Framer JSON and ZIP exports, and your logo and color on the client portal.</p>
        <p className="text-meta mt-5 max-w-2xl">During the 14-day trial you get the full Agency plan, with no credit card. Add a card only if you want to continue. VAT is included where it applies; outside Europe, checkout shows your local currency.</p>
      </section>

      <section id="faq" className="scroll-mt-16 mx-auto grid max-w-6xl gap-8 px-6 pb-24 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-14">
        <div className="min-w-0"><h2 className="text-title md:sticky md:top-24">Questions before you sign up</h2></div>
        <Reveal><Faq /></Reveal>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-6 border-t border-foreground pt-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            <h2 className="text-title max-w-2xl">Use Lockcopy for your next client's website.</h2>
            <p className="mt-3 text-sm text-muted-foreground">Free for 14 days, no card needed. Set up your first request in a few minutes.</p>
          </div>
          <Link to="/login" search={{ mode: "signup" }} className="btn-primary w-fit shrink-0 rounded-md px-6 py-3 text-sm font-medium">Start your free trial</Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Step({ stage, t, d, children }: { stage: string; t: string; d: string; children: React.ReactNode }) {
  return (
    <li className="grid gap-6 border-b border-border py-10 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1.1fr)] md:gap-10">
      <p className="text-meta flex items-center gap-2 md:items-start md:pt-1"><span className="size-1.5 shrink-0 rounded-full bg-seal" aria-hidden />{stage}</p>
      <div className="min-w-0"><h3 className="text-section">{t}</h3><p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{d}</p></div>
      <div className="min-w-0">{children}</div>
    </li>
  );
}
