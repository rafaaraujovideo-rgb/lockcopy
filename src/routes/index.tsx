import { Testimonials } from "@/components/testimonials";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import type React from "react";
import { PLANS } from "@/lib/store";
import { money, useCurrency } from "@/lib/currency";
import { Lock } from "lucide-react";
import portalShot from "@/assets/client_portal_screen.webp.asset.json";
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

function Landing() {
  const [billing, setBilling] = useState<"month" | "year">("month");
  const currency = useCurrency();
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 pb-16 pt-14 md:pb-20 md:pt-20">
          <div className="grid gap-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:items-end md:gap-14">
            <h1 className="font-display text-[2.5rem] leading-[1.02] md:text-[4.25rem]">Collect client website content on time, fitted to your design.</h1>
            <div className="md:pb-2">
              <p className="text-base leading-relaxed text-ink-soft md:text-[1.0625rem]">Send clients one private link with page-by-page checklists and strict character limits. No client login. Approve each answer and export it to the Webflow CMS, Framer or a ZIP.</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link to="/login" search={{ mode: "signup" }} className="press rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground shadow-btn hover:bg-ink-soft">Start your free trial</Link>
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
        <div className="mx-auto max-w-6xl px-6 py-20">
          <p className="eyebrow">The problem</p>
          <h2 className="mt-2 max-w-xl font-display text-3xl md:text-4xl">Still chasing clients for website copy and photos by email? You're probably still waiting for some of it.</h2>
          <Reveal><div className="mt-10"><BeforeAfter /></div></Reveal>
        </div>
      </section>

      <section id="features" className="scroll-mt-16 border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <p className="eyebrow">What you get</p>
          <h2 className="mt-2 max-w-xl font-display text-3xl md:text-4xl">Client onboarding for website content, built for Webflow and Framer</h2>
          <Reveal><div className="stagger mt-12 grid overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2" style={{ gap: 1 }}>
            <Feature t="Per-page templates" d="Templates for a business site, landing page, online store and rebrand. Each page lists the text and files you need.">
              <div className="space-y-1.5 font-mono text-[11px]">{["Home · Hero headline", "Home · 3 service blurbs", "About · Team photos"].map((x) => <div key={x} className="flex justify-between rounded-md border border-border bg-background px-2.5 py-1.5"><span>{x}</span><span className="text-muted-foreground">required</span></div>)}</div>
            </Feature>
            <Feature t="No account for your client" d="Your client opens a private link. Answers save as they type, so they can finish later.">
              <div className="rounded-md border border-border bg-background p-3 text-xs"><p className="text-muted-foreground">Hero headline</p><p className="mt-1 font-medium">Fresh bread, every morning since 1987<span className="animate-caret">|</span></p><p className="mt-2 font-mono text-[10px] text-seal">● Saved</p></div>
            </Feature>
            <Feature t="Field-by-field review" d="Approve each answer or ask for a change with a note. Approved answers are locked and can't be edited.">
              <LockToggle />
            </Feature>
            <Feature t="Exports for your site builder" d="A ZIP with a folder per page, a CSV for the Webflow CMS and a JSON file for Framer. Images are converted to WebP.">
              <ExportPeek />
            </Feature>
            <Feature t="Smaller images" d="Images your client uploads are converted to WebP. You can try it here with one of your photos.">
              <WebpTry />
            </Feature>
            <Feature t="Reminders that send themselves" d="Set a deadline and Lockcopy emails your client 3 days before, on the day and 2 days after. Each email says how many items are still missing.">
              <ReminderTimeline />
            </Feature>
          </div></Reveal>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <p className="eyebrow">The real product</p>
          <h2 className="mt-2 max-w-xl font-display text-3xl md:text-4xl">What your client sees when they open the link</h2>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">An unedited screenshot of the Lockcopy client portal, taken from a test request.</p>
          <Reveal><figure className="mt-10 overflow-hidden rounded-lg border border-border bg-card shadow-card">
            <img src={portalShot.url} alt="Lockcopy client portal: Brand Launch Website request with page tabs, an approved headline and a cover photo upload" width={2200} height={1240} loading="lazy" decoding="async" className="block aspect-[110/62] h-auto w-full" />
          </figure></Reveal>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl space-y-16 px-6 py-20">
          <Reveal><SampleExport /></Reveal>
          <div>
            <p className="eyebrow">Time</p>
            <h2 className="mt-2 max-w-xl font-display text-3xl md:text-4xl">Work out how many hours you spend chasing client content.</h2>
            <Reveal><div className="mt-8"><SavingsCalc /></div></Reveal>
          </div>
        </div>
      </section>

      <Testimonials />

      <section id="pricing" className="scroll-mt-16 mx-auto max-w-4xl px-6 py-24">
        <div className="text-center">
          <h2 className="font-display text-4xl md:text-5xl">Pricing</h2>
          <div className="relative mt-6 inline-grid grid-cols-2 rounded-md border border-border bg-muted p-1 text-sm">
            <span aria-hidden className="pill absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded bg-card shadow-card" style={{ transform: billing === "year" ? "translateX(100%)" : "none" }} />
            {(["month", "year"] as const).map((b) => (
              <button key={b} onClick={() => setBilling(b)} className={"relative rounded px-4 py-1.5 font-medium transition-colors " + (billing === b ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>{b === "month" ? "Monthly" : "Yearly"}</button>
            ))}
          </div>
        </div>
        <Reveal><div className="mt-10 grid gap-5 md:grid-cols-2">
          {(["solo", "agency"] as const).map((k) => {
            const p = PLANS[k];
            return (
              <div key={k} className={"rounded-lg border bg-card p-8 shadow-card " + (k === "agency" ? "border-foreground/70" : "border-border")}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">{p.name}</h3>
                  {k === "agency" && <span className="text-xs text-muted-foreground">For teams</span>}
                </div>
                <p className="mt-4"><span className="font-display text-5xl">{money(billing === "month" ? p.month : p.year, currency)}</span><span className="text-muted-foreground"> /{billing === "month" ? "month" : "year"}</span></p>
                <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
                  {[`${p.requests} active requests`, `${p.users} ${p.users > 1 ? "users" : "user"}`, `${p.storageGb} GB of files`, "Field-by-field approval & lock", "Automatic WebP conversion", "Webflow CSV, Framer JSON & ZIP", "Your logo and color on the portal"].map((f) => <li key={f} className="flex gap-2"><span className="text-seal">✓</span>{f}</li>)}
                </ul>
                <Link to="/login" search={{ mode: "signup" }} className={"press mt-8 block rounded-md py-3 text-center text-sm font-medium " + (k === "agency" ? "bg-primary text-primary-foreground shadow-btn hover:bg-ink-soft" : "border border-border hover:bg-muted")}>Try 14 days</Link>
              </div>
            );
          })}
        </div></Reveal>
        <p className="mt-5 text-center text-xs text-muted-foreground">During the 14-day trial you get the full Agency plan, with no credit card. Add a card only if you want to continue. VAT is included where it applies; outside Europe, checkout shows your local currency.</p>
      </section>

      <section id="faq" className="scroll-mt-16 mx-auto max-w-3xl px-6 pb-24">
        <p className="eyebrow">FAQ</p>
        <h2 className="mt-2 font-display text-3xl md:text-4xl">Questions before you sign up</h2>
        <Reveal><div className="mt-8"><Faq /></div></Reveal>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-6 border-t border-foreground pt-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            <h2 className="max-w-2xl font-display text-3xl md:text-[2.75rem] md:leading-[1.05]">Use Lockcopy for your next client's website.</h2>
            <p className="mt-3 text-sm text-muted-foreground">Free for 14 days, no card needed. Set up your first request in a few minutes.</p>
          </div>
          <Link to="/login" search={{ mode: "signup" }} className="press w-fit shrink-0 rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-btn hover:bg-ink-soft">Start your free trial</Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Feature({ t, d, children }: { t: string; d: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6 bg-card p-8 transition-colors hover:bg-background">
      <div><h3 className="text-lg font-bold tracking-tight">{t}</h3><p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{d}</p></div>
      <div className="mt-auto">{children}</div>
    </div>
  );
}
