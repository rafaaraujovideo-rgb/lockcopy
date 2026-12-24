import { SiteShell } from "@/components/site-chrome";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { Card } from "@/components/ui-bits";

const URL = "https://lockcopy.com/guides/website-content-template";
const TITLE = "Website content template: what to ask for on every page — Lockcopy";
const DESC = "A free, page-by-page website content template for web designers: the exact fields to request for home, about, services and contact pages, with starting character limits and examples.";
const IMG = "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png";

export const Route = createFileRoute("/guides/website-content-template")({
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
        headline: "Website content template",
        description: DESC,
        url: URL,
        author: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
        publisher: { "@type": "Organization", name: "Lockcopy" },
        datePublished: "2026-12-07T22:50:28Z",
        dateModified: "2026-12-21",
        image: IMG,
      }),
    }],
  }),
  component: Guide,
});

type Field = { label: string; limit: string; example: string };
const PAGES: { page: string; why: string; fields: Field[] }[] = [
  { page: "Home", why: "Visitors decide in seconds whether they are in the right place, so every field here is short.", fields: [
    { label: "Headline", limit: "60 characters", example: "Family dental care in Austin since 1998" },
    { label: "Subheadline", limit: "140 characters", example: "Check-ups, implants and emergency visits, with evening appointments for working families." },
    { label: "Main button label", limit: "24 characters", example: "Book a visit" },
    { label: "Three reasons to choose you (title + one sentence each)", limit: "40 + 120 characters", example: "Same-week appointments — Most new patients are seen within five days." },
    { label: "Hero photo", limit: "1 image, landscape", example: "Real photo of the team or space, not stock" },
  ]},
  { page: "About", why: "This is where clients over-write. A limit keeps the story readable and the layout intact.", fields: [
    { label: "Short story", limit: "600 characters", example: "Who started it, when, and why it matters to customers" },
    { label: "Team members (name, role, short bio, photo)", limit: "Bio 160 characters", example: "Dr. Ana Silva — Lead dentist. 20 years in implantology." },
    { label: "Values or approach", limit: "3 items, 100 characters each", example: "We explain every treatment before we start." },
  ]},
  { page: "Services", why: "Repeated cards break first when one entry is three times longer than the others.", fields: [
    { label: "Service name", limit: "40 characters", example: "Dental implants" },
    { label: "Card summary", limit: "120 characters", example: "Permanent replacement for missing teeth, planned with a 3D scan." },
    { label: "Detail page text", limit: "1,200 characters", example: "What it is, who it is for, how long it takes" },
    { label: "Price or 'from' price (optional)", limit: "20 characters", example: "From $1,900" },
  ]},
  { page: "Contact", why: "Small fields, but the ones most often missing on launch day.", fields: [
    { label: "Address, phone, email", limit: "Exact values", example: "As they should appear on the site" },
    { label: "Opening hours", limit: "One line per day", example: "Mon–Fri 9:00–19:00" },
    { label: "Form intro sentence", limit: "120 characters", example: "Tell us what you need and we reply within one working day." },
  ]},
];

const markdown = () =>
  PAGES.map((p) => `## ${p.page}\n` + p.fields.map((f) => `- [ ] ${f.label} (${f.limit}) — e.g. ${f.example}`).join("\n")).join("\n\n");

function CopyTemplate() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-quiet rounded-md px-4 py-2 text-sm font-semibold"
      onClick={async () => {
        await navigator.clipboard.writeText(`# Website content template\n\n${markdown()}\n`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? "Copied" : "Copy template"}
    </button>
  );
}

function Guide() {
  return (
    <SiteShell>
    <div className="page-article page-y">
      <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Guides</p>
      <h1 className="mt-3 text-title">Website content template</h1>
      <p className="mt-2 text-xs text-muted-foreground">Published <time dateTime="2026-12-07">December 7, 2026</time> · Updated <time dateTime="2026-12-21">December 21, 2026</time></p>
      <p className="mt-4 max-w-2xl text-body text-ink-soft">
        A website content template lists every piece of copy and every image a client must supply, page by page, before the site
        can launch. Send it at kickoff and nobody has to guess what "send me the texts" means.
      </p>

      <Card className="mt-10 p-6">
        <h2 className="text-section">How to use it</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Remove the pages your project does not have, adjust each limit to your actual design, and give the client one deadline for
          everything. The limits below are starting points for a typical marketing site, not fixed rules.
        </p>
        <div className="mt-4"><CopyTemplate /></div>
      </Card>

      {PAGES.map((p) => (
        <section key={p.page} className="mt-12">
          <h2 className="text-section text-foreground">{p.page} page</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.why}</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted-foreground"><tr><th className="py-2 pr-4 font-medium">Field</th><th className="py-2 pr-4 font-medium">Limit</th><th className="py-2 font-medium">Example</th></tr></thead>
              <tbody>
                {p.fields.map((f) => (
                  <tr key={f.label} className="border-t border-border align-top">
                    <td className="py-2 pr-4 text-foreground">{f.label}</td>
                    <td className="py-2 pr-4 whitespace-nowrap text-muted-foreground">{f.limit}</td>
                    <td className="py-2 text-muted-foreground">{f.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <section className="mt-12 space-y-4 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-section text-foreground">Related resources</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Setting limits from your own layout: the <Link to="/guides/website-design-intake-form" className="font-medium text-foreground underline underline-offset-4">website design intake form guide</Link>.</li>
          <li>Running the whole process: <Link to="/guides/collect-website-content" className="font-medium text-foreground underline underline-offset-4">how to collect website content from clients</Link>.</li>
          <li>Presenting final copy for approval: the <Link to="/guides/website-copy-deck-template" className="font-medium text-foreground underline underline-offset-4">website copy deck template</Link>.</li>
          <li>Before go-live: the <Link to="/guides/website-launch-checklist" className="font-medium text-foreground underline underline-offset-4">website launch checklist</Link>.</li>
          <li>Industry versions: the <Link to="/templates" className="font-medium text-foreground underline underline-offset-4">content checklist templates</Link>.</li>
        </ul>
      </section>

      <div className="mt-16 border-t border-foreground pt-8">
        <h2 className="text-title">Send this template as one link</h2>
        <p className="mt-2 text-sm text-muted-foreground">Clients fill each field inside its limit, you approve field by field. 14-day trial, no card.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/login" search={{ mode: "signup" }} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">Start the trial</Link>
          <Link to="/demo" className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
        </div>
      </div>
    </div>
    </SiteShell>
  );
}
