import { SiteShell } from "@/components/site-chrome";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { Card } from "@/components/ui-bits";

const URL = "https://lockcopy.com/guides/website-launch-checklist";
const TITLE = "Website launch checklist for Webflow & Framer sites — Lockcopy";
const DESC = "A practical website launch checklist for web designers: client content sign-off, layout checks, SEO basics, forms, performance and handover, in the order to run them before go-live.";
const IMG = "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png";

export const Route = createFileRoute("/guides/website-launch-checklist")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: IMG },
      { name: "twitter:image", content: IMG },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Article",
        headline: "Website launch checklist",
        description: DESC,
        url: URL,
        author: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
        publisher: { "@type": "Organization", name: "Lockcopy" },
        datePublished: "2026-12-09T13:54:24Z",
        dateModified: "2026-12-26",
        image: IMG,
      }),
    }],
  }),
  component: Guide,
});

const STEPS: { stage: string; why: string; items: string[] }[] = [
  { stage: "1. Content sign-off", why: "Most late launches stall here. Nothing else on this list is final until the client's copy is.", items: [
    "Every page has final, client-approved copy — no lorem ipsum, no \"TBC\" left in any field.",
    "Headlines, card titles and buttons fit their design limits on desktop and mobile.",
    "The client has approved the text in writing, field by field — submitted is not signed off.",
    "Images are real, licensed and have alt text describing what they show.",
    "Legal pages exist: privacy policy, cookie notice where required, and terms if the site sells anything.",
  ]},
  { stage: "2. Layout and responsiveness", why: "Real copy behaves differently from placeholder text. Check it at real breakpoints.", items: [
    "Check each template at desktop, tablet and the smallest phone width you support.",
    "Repeated cards and CMS lists still align with the longest real entry.",
    "No text overflows, clips or wraps a button label onto two lines.",
    "Long words, names and email addresses do not break the layout.",
  ]},
  { stage: "3. SEO basics", why: "Cheap to set before launch, slow to fix once pages are indexed.", items: [
    "Each page has a unique title and meta description.",
    "Each page has exactly one H1.",
    "Open Graph image and title are set, so shared links show a preview.",
    "The sitemap is generated and robots.txt does not block the site.",
    "Old URLs from a previous site have 301 redirects to their new pages.",
  ]},
  { stage: "4. Forms, links and integrations", why: "Broken forms lose the client leads silently.", items: [
    "Submit every form and confirm the notification reaches the right inbox.",
    "No broken internal links or links still pointing at the staging domain.",
    "Analytics is installed, and consent is handled where the law requires it.",
    "Phone numbers and email addresses are clickable and correct.",
  ]},
  { stage: "5. Performance and domain", why: "The last technical step before you switch traffic over.", items: [
    "Images are compressed and sized for their slot.",
    "Favicon and social share image are in place.",
    "The custom domain is connected, HTTPS works, and www and non-www go to one version.",
    "The staging domain is excluded from search engines.",
  ]},
  { stage: "6. Handover", why: "A clean handover protects the layout after launch.", items: [
    "The client knows which fields they can edit and the limits that keep the design intact.",
    "Logins and ownership of the domain, hosting plan and analytics are transferred.",
    "A short walkthrough or video is recorded for future edits.",
    "Agree how post-launch changes are requested and billed.",
  ]},
];

const markdown = () => STEPS.map((s) => `## ${s.stage}\n` + s.items.map((i) => `- [ ] ${i}`).join("\n")).join("\n\n");

function CopyChecklist() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-quiet rounded-md px-4 py-2 text-sm font-semibold"
      onClick={async () => {
        await navigator.clipboard.writeText(`# Website launch checklist\n\n${markdown()}\n`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? "Copied" : "Copy checklist"}
    </button>
  );
}

function Guide() {
  return (
    <SiteShell>
    <div className="page-article page-y">
      <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Guides</p>
      <h1 className="mt-3 text-title">Website launch checklist</h1>
      <p className="mt-2 text-xs text-muted-foreground">Published <time dateTime="2026-12-09">December 9, 2026</time> · Updated <time dateTime="2026-12-26">December 26, 2026</time></p>
      <p className="mt-4 max-w-2xl text-body text-ink-soft">
        A website launch checklist is the list of checks to run before a site goes live. This one is written for studios building
        on Webflow or Framer, and it starts where most launches actually slip: getting final, approved copy from the client.
      </p>

      <Card className="mt-10 p-6">
        <h2 className="text-section">How to use it</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Run the stages in order — layout and SEO checks only mean something once the content is final. Copy the list into your
          project tool and tick items off together with the client.
        </p>
        <div className="mt-4"><CopyChecklist /></div>
      </Card>

      {STEPS.map((s) => (
        <section key={s.stage} className="mt-12">
          <h2 className="text-section text-foreground">{s.stage}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.why}</p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            {s.items.map((i) => <li key={i}>{i}</li>)}
          </ul>
        </section>
      ))}

      <section className="mt-12 space-y-4 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-section text-foreground">Related resources</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Bringing an old blog into the new site before launch: the free <Link to="/tools/site-migrator" className="font-medium text-foreground underline underline-offset-4">WordPress to Webflow and Framer migrator</Link> and the <Link to="/tools/webflow-to-framer" className="font-medium text-foreground underline underline-offset-4">Webflow to Framer CMS migrator</Link>.</li>
          <li>At the other end of the project: the <Link to="/guides/client-onboarding-checklist" className="font-medium text-foreground underline underline-offset-4">client onboarding checklist</Link>.</li>
          <li>Getting stage 1 signed off: the <Link to="/guides/website-content-approval-workflow" className="font-medium text-foreground underline underline-offset-4">website content approval workflow</Link>, with one approver and a status for every field.</li>
          <li>What to ask for on each page: the <Link to="/guides/website-content-template" className="font-medium text-foreground underline underline-offset-4">website content template</Link>.</li>
          <li>Running content collection end to end: <Link to="/guides/collect-website-content" className="font-medium text-foreground underline underline-offset-4">how to collect website content from clients</Link>.</li>
          <li>After go-live: the <Link to="/guides/website-handover-checklist" className="font-medium text-foreground underline underline-offset-4">website handover checklist</Link> covers client access, billing ownership, CMS editing and support.</li>
        </ul>
      </section>

      <div className="mt-16 border-t border-foreground pt-8">
        <h2 className="text-title">Get stage 1 done without chasing</h2>
        <p className="mt-2 text-sm text-muted-foreground">Clients write inside each field's limit, you approve field by field. 14-day trial, no card.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/login" search={{ mode: "signup" }} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">Start the trial</Link>
          <Link to="/demo" className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
        </div>
      </div>
    </div>
    </SiteShell>
  );
}
