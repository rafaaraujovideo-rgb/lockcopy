import { SiteShell } from "@/components/site-chrome";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { Card } from "@/components/ui-bits";

const URL = "https://lockcopy.com/guides/website-copy-deck-template";
const TITLE = "Free website copy deck template with character limits — Lockcopy";
const DESC = "Copy a blank website copy deck into Google Docs or Notion: page order, field labels, character limits, SEO fields, approval status and a worked example for Webflow and Framer.";
const DATE = "2026-12-21";
const UPDATED = "2026-12-31";

export const Route = createFileRoute("/guides/website-copy-deck-template")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: "Website copy deck template",
          description: DESC,
          url: URL,
          author: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
          publisher: { "@type": "Organization", name: "Lockcopy" },
          datePublished: DATE,
          dateModified: UPDATED,
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Lockcopy", item: "https://lockcopy.com/" },
            { "@type": "ListItem", position: 2, name: "Guides", item: "https://lockcopy.com/guides/collect-website-content" },
            { "@type": "ListItem", position: 3, name: "Website copy deck template", item: URL },
          ],
        }),
      },
    ],
  }),
  component: Guide,
});

type DeckField = { label: string; limit: number; sample?: string };
type DeckSection = { page: string; note: string; fields: DeckField[] };

const SECTIONS: DeckSection[] = [
  { page: "Global", note: "Text that repeats across the site belongs here once, not under every page.", fields: [
    { label: "Navigation labels", limit: 24 },
    { label: "Header button label", limit: 24 },
    { label: "Footer description", limit: 160 },
  ] },
  { page: "Home", note: "Keep search fields and visible page copy in the same page section, but label them separately.", fields: [
    { label: "Search title", limit: 60, sample: "Halden Architects | Timber and stone homes" },
    { label: "Meta description", limit: 155, sample: "Homes and small public buildings in timber and stone, designed in Bristol and built to age well." },
    { label: "Hero headline", limit: 60, sample: "Quiet buildings, made to last." },
    { label: "Hero supporting text", limit: 140, sample: "Halden Architects designs homes and small public buildings in timber and stone, built to age well." },
    { label: "Primary button label", limit: 24, sample: "Book a site visit" },
  ] },
  { page: "About", note: "Use separate fields for each block instead of one long document that the designer has to split.", fields: [
    { label: "Section heading", limit: 50 },
    { label: "Main story", limit: 600 },
    { label: "Team member bio", limit: 160 },
  ] },
  { page: "Services", note: "Repeat the same field group for every service so each card and detail page has a matching slot.", fields: [
    { label: "Service name", limit: 40 },
    { label: "Card summary", limit: 120 },
    { label: "Detail page copy", limit: 1200 },
  ] },
  { page: "Contact", note: "Include the small messages around the form, not just the contact details.", fields: [
    { label: "Form introduction", limit: 120 },
    { label: "Form confirmation message", limit: 120 },
    { label: "Address or service area", limit: 120 },
  ] },
];

const deckMarkdown = () => [
  "# Website copy deck",
  "",
  "Client name: ",
  "Version: v1",
  "Date: ",
  "Prepared by: ",
  "",
  "Keep every text inside its character limit, including spaces. Mark a field Approved only when the client has accepted its final wording.",
  "",
  ...SECTIONS.flatMap((section) => [
    `## ${section.page}`,
    "",
    ...section.fields.flatMap((field) => [
      `### ${field.label} (max ${field.limit} characters)`,
      "Final copy: ",
      "Status: Draft",
      "Client note (optional): ",
      "",
    ]),
  ]),
].join("\n");

const COMPARISONS = [
  { name: "Content questionnaire", job: "Collects business facts, audience details and source material before anyone writes the page." },
  { name: "Content template", job: "Lists the text and files the project needs, page by page, so the client knows what to supply." },
  { name: "Copy deck", job: "Holds the drafted or final wording in page and field order, with limits and approval status, ready for the build." },
];

function CopyDeck() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-quiet rounded-md px-4 py-2 text-sm font-semibold"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(deckMarkdown());
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? "Copied" : "Copy blank template"}
    </button>
  );
}

function Guide() {
  const home = SECTIONS.find((section) => section.page === "Home");
  return (
    <SiteShell>
      <div className="page-article page-y">
        <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Guides</p>
        <h1 className="mt-3 text-title">Website copy deck template</h1>
        <p className="mt-2 text-xs text-muted-foreground">Published <time dateTime={DATE}>December 21, 2026</time> · Updated <time dateTime={UPDATED}>December 31, 2026</time></p>
        <p className="mt-4 max-w-2xl text-body text-ink-soft">
          A website copy deck holds the words for every page in the order the designer needs them. Each text has a clear label,
          a character limit and an approval status, so the client and the Webflow or Framer build work from the same version.
          Use it as a website copy template: fill in the fields for each page and leave out the ones your site doesn't need.
        </p>

        <Card className="mt-10 p-6">
          <h2 className="text-section">The short version</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Create one section per page, one labelled field per text slot, and paste only approved wording into the build.
            The template below is ready for Notion, Google Docs or any writing tool. To build a deck around your own pages and limits,
            use the <Link to="/tools/copy-spec-generator" className="font-medium text-foreground underline underline-offset-4">free copy spec generator</Link>.
          </p>
          <div className="mt-4"><CopyDeck /></div>
        </Card>

        <section className="mt-12">
          <h2 className="text-section text-foreground">What goes into a copy deck</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Project name, version, date and owner, so nobody builds from an old attachment.</li>
            <li>Page names that match the agreed sitemap.</li>
            <li>Section and field labels that match the design or CMS collection.</li>
            <li>Final copy with a character limit taken from the actual layout.</li>
            <li>Search titles and meta descriptions alongside the page they describe.</li>
            <li>A draft, needs-changes or approved status for every field.</li>
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-section text-foreground">Blank website copy deck template</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            The copied template has labelled blank lines for the client name, date, owner, final copy and notes. Fill those in, delete unused pages and adjust the starting limits to your design. Each field starts as Draft; change it to Needs changes or Approved after review.
          </p>
          <div className="mt-5 space-y-5">
            {SECTIONS.map((section) => (
              <Card key={section.page} className="p-5">
                <h3 className="text-base font-semibold text-foreground">{section.page}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{section.note}</p>
                <ul className="mt-4 divide-y divide-border border-y border-border">
                  {section.fields.map((field) => (
                    <li key={field.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 py-2.5 text-sm">
                      <span className="min-w-0 text-foreground">{field.label}</span>
                      <span className="shrink-0 text-meta tabular-nums">max {field.limit}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-meta">For every field: final copy, status and an optional client note.</p>
              </Card>
            ))}
          </div>
        </section>

        {home && (
          <section className="mt-12">
            <h2 className="text-section text-foreground">Worked example: home page</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              This sample uses the same fictional architecture studio as the Lockcopy demo. The counts include spaces.
            </p>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[38rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-foreground">
                    <th className="py-2 pr-4 font-semibold text-foreground">Field</th>
                    <th className="py-2 pr-4 font-semibold text-foreground">Sample final copy</th>
                    <th className="py-2 font-semibold text-foreground">Count / limit</th>
                  </tr>
                </thead>
                <tbody>
                  {home.fields.map((field) => (
                    <tr key={field.label} className="border-b border-border align-top">
                      <td className="py-3 pr-4 font-medium text-foreground">{field.label}</td>
                      <td className="py-3 pr-4 leading-relaxed text-muted-foreground">{field.sample}</td>
                      <td className="py-3 whitespace-nowrap text-meta tabular-nums">{Array.from(field.sample ?? "").length} / {field.limit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="mt-12 space-y-4">
          <h2 className="text-section text-foreground">Copy deck, content template or questionnaire?</h2>
          <div className="divide-y divide-border border-y border-border">
            {COMPARISONS.map((item) => (
              <div key={item.name} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-6">
                <h3 className="text-sm font-medium text-foreground">{item.name}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.job}</p>
              </div>
            ))}
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            They can belong to the same project: discover the facts, request the missing material, then approve the final wording.
            The copy deck starts where a general questionnaire ends.
          </p>
        </section>

        <section className="mt-12 space-y-6">
          <h2 className="text-section text-foreground">How to use the deck in a Webflow or Framer project</h2>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Match the build before writing</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Name each field after its slot in the design or CMS collection. If a service has a name, summary and detail page, keep those as three fields everywhere.</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Take limits from the narrowest layout</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Test the real font size at the smallest supported screen. A limit that works on a desktop headline may still wrap badly on a phone.</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Approve fields, not just the document</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">A client can approve the hero while the services copy still needs work. Field-level status lets the build move without treating unfinished text as final.</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Move only approved copy into the site</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">In Lockcopy, approved text can be copied by page or exported as Webflow CSV and Framer JSON. That removes the need to reconcile several document versions by hand.</p>
          </div>
        </section>

        <section className="mt-12 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">Related resources</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Collecting the source material: <Link to="/guides/collect-website-content" className="font-medium text-foreground underline underline-offset-4">how to collect website content from clients</Link>.</li>
            <li>Who signs off each field and when: the <Link to="/guides/website-content-approval-workflow" className="font-medium text-foreground underline underline-offset-4">website content approval workflow</Link>.</li>
            <li>Listing what every page needs: the <Link to="/guides/website-content-template" className="font-medium text-foreground underline underline-offset-4">website content template</Link>.</li>
            <li>Setting limits before writing: the <Link to="/tools/copy-spec-generator" className="font-medium text-foreground underline underline-offset-4">free copy spec generator</Link>.</li>
            <li>Asking the client for the copy: <Link to="/guides/client-content-email-templates" className="font-medium text-foreground underline underline-offset-4">email templates to request website content</Link>.</li>
            <li>Moving existing blog posts into the new site: the free <Link to="/tools/site-migrator" className="font-medium text-foreground underline underline-offset-4">WordPress to Webflow and Framer migrator</Link>.</li>
          </ul>
          <p>Want to review copy as a client would? <Link to="/demo" className="font-medium text-foreground underline underline-offset-4">Try the client portal demo</Link>, no sign-up needed.</p>
        </section>

        <div className="mt-16 border-t border-foreground pt-8">
          <h2 className="text-title">Turn the deck into one client link</h2>
          <p className="mt-2 text-sm text-muted-foreground">Clients write inside each field's limit and you approve the final wording. 14-day trial, no card.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/login" search={{ mode: "signup" }} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">Start the trial</Link>
            <Link to="/demo" className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
