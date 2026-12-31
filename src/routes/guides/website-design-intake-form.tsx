import { SiteShell } from "@/components/site-chrome";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { Card } from "@/components/ui-bits";

const URL = "https://lockcopy.com/guides/website-design-intake-form";
const TITLE = "Website design intake form: content fields to ask clients \u2014 Lockcopy";
const DESC = "A website design intake form for Webflow and Framer studios: which content fields to ask clients for, with character limits per field, so copy arrives ready for the layout.";
const IMG = "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png";

export const Route = createFileRoute("/guides/website-design-intake-form")({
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
        headline: "Website design intake form",
        description: DESC,
        url: URL,
        author: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
        publisher: { "@type": "Organization", name: "Lockcopy" },
        datePublished: "2026-12-07",
        dateModified: "2026-12-07",
        image: IMG,
      }),
    }],
  }),
  component: IntakeForm,
});

const INTRO = "An intake form for the content phase of a website project: the fields a client fills in after discovery, so headlines, sections and files arrive sized for the layout you designed. Copy the fields, or send them as one Lockcopy link with the limits enforced.";

const groups: { title: string; items: [string, string][] }[] = [
  { title: "Home page", items: [["Main headline", "60 characters"], ["Supporting line under the headline", "140 characters"], ["Primary button label", "24 characters"], ["Three short benefits", "80 characters each"]] },
  { title: "Services or product sections", items: [["Section title", "50 characters"], ["Short description", "220 characters"], ["One image per section", "JPG, PNG or WebP"], ["Add another service (repeatable)", "Same fields again"]] },
  { title: "About and trust", items: [["About paragraph", "500 characters"], ["Customer quotes you may publish", "300 characters each"], ["Team photos and logo", "Files"]] },
  { title: "Search and sharing", items: [["Page title for Google", "60 characters"], ["Meta description", "155 characters"]] },
  { title: "Contact and footer", items: [["Contact email and phone", "Short text"], ["Address or service area", "120 characters"]] },
];

const checklistText = () =>
  ["# Website content intake form", "", ...groups.flatMap((g) => [`## ${g.title}`, ...g.items.map(([q, l]) => `- [ ] ${q} (${l})`), ""])].join("\n");

const sizing: [string, string, string][] = [
  ["Headline (H1)", "1\u20132 lines at desktop size", "Count the characters that fit on one line of your design, double it, then subtract about 10% so the line breaks stay controlled."],
  ["Supporting line", "2\u20133 lines", "Measure a full line in the text box and multiply by the number of lines the layout allows."],
  ["Card text in a grid", "Same height across cards", "Use the narrowest card at the smallest breakpoint you support. One long card makes the whole row taller."],
  ["Button label", "One line, never wraps", "Set the limit from the button at its minimum width, usually 18\u201324 characters."],
  ["Meta description", "Search result snippet", "Around 155 characters is a common guideline, though Google may shorten it."],
];

const breaks: [string, string][] = [
  ["A card description is three times its intended length", "In a three-column grid, every card in that row grows to match it, so the other two get large empty gaps and the buttons no longer line up."],
  ["The headline runs to four lines", "On a phone it can push the main button below the first screen and change how the opening section reads."],
  ["A button label wraps", "The button becomes two lines tall and breaks the alignment with anything next to it."],
  ["A CMS field has no limit", "The first long entry shows up only when the page is published, after the design has been signed off."],
];

const clientNote = "Each field has a character limit that matches the space in the design. If your text fits inside it, the page will look the way you approved it. If something needs more room, add a note on that field and we will look at the layout together.";

function IntakeForm() {
  return (
    <SiteShell>
    <div className="page-article page-y">
      <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Guides</p>
      <h1 className="mt-3 text-title">Website design intake form</h1>
      <p className="mt-2 text-xs text-muted-foreground">Published <time dateTime="2026-12-07">December 7, 2026</time></p>
      <p className="mt-4 max-w-2xl text-body text-ink-soft">{INTRO}</p>

      <section className="mt-10 space-y-6">
        {groups.map((g) => (
          <Card key={g.title} className="p-6">
            <h2 className="text-section">{g.title}</h2>
            <ul className="mt-3 divide-y divide-border">
              {g.items.map(([q, limit]) => (
                <li key={q} className="flex items-start justify-between gap-4 py-2 text-sm">
                  <span className="text-foreground">{q}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{limit}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </section>

      <CopyChecklist />

      <section className="mt-14">
        <h2 className="text-section text-foreground">What breaks when copy has no limit</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Layouts are designed around sample text. When the real copy arrives at a different length, these are the common ways it shows up in a Webflow or Framer build.</p>
        <ul className="mt-5 divide-y divide-border border-y border-border">
          {breaks.map(([what, effect]) => (
            <li key={what} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:gap-6">
              <span className="text-sm font-medium text-foreground">{what}</span>
              <span className="text-sm leading-relaxed text-muted-foreground">{effect}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14">
        <h2 className="text-section text-foreground">How to set each limit from your design</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">The numbers above are starting points. The right limit comes from your own layout: paste sample text into the text box at its real font size and line height, and count what fits.</p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-foreground">
                <th className="py-2 pr-4 font-semibold text-foreground">Field</th>
                <th className="py-2 pr-4 font-semibold text-foreground">Space it fills</th>
                <th className="py-2 font-semibold text-foreground">How to measure</th>
              </tr>
            </thead>
            <tbody>
              {sizing.map(([f, space, how]) => (
                <tr key={f} className="border-b border-border align-top">
                  <td className="py-3 pr-4 font-medium text-foreground">{f}</td>
                  <td className="py-3 pr-4 text-muted-foreground">{space}</td>
                  <td className="py-3 leading-relaxed text-muted-foreground">{how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Measure at the smallest screen size you support: that is where text runs out of room first.</p>
      </section>

      <section className="mt-14">
        <h2 className="text-section text-foreground">How to explain the limits to your client</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Limits can read like rules unless you say why they exist. A short note in your kickoff email is usually enough:</p>
        <blockquote className="mt-4 border-l-2 border-foreground pl-4 text-sm leading-relaxed text-foreground">{clientNote}</blockquote>
      </section>

      <section className="mt-14 space-y-3 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-section text-foreground">Intake form vs discovery questionnaire</h2>
        <p>Discovery asks about goals, audience and budget before you design. The content intake form comes after: each field matches a slot in the layout, so the limit is the space you actually have. Mixing the two produces long answers nobody can place on a page. Discovery questions are part of the <Link to="/guides/client-onboarding-checklist" className="font-medium text-foreground underline underline-offset-4">client onboarding checklist</Link>.</p>
        <h2 className="pt-4 text-section text-foreground">How to structure it in Webflow or Framer projects</h2>
        <p>Group fields by page in the order the client will see the site, give every text field a character limit taken from your design, and mark which fields are required. Repeatable groups cover lists such as services or team members without guessing how many there will be. Name fields the way your CMS collection names them, so moving approved copy into the build is a straight match.</p>
        <p>Ready-made field sets: <Link to="/templates" className="font-medium text-foreground underline underline-offset-4">website content templates</Link>, the <Link to="/guides/client-content-email-templates" className="font-medium text-foreground underline underline-offset-4">emails to request content</Link>, or <Link to="/demo" className="font-medium text-foreground underline underline-offset-4">try the client side in the demo</Link>.</p>
      </section>

      <div className="mt-16 border-t border-foreground pt-8">
        <h2 className="text-title">Send this intake form as one link</h2>
        <p className="mt-2 text-sm text-muted-foreground">Lockcopy sends one link with character limits, saves progress and reminds the client for you. 14-day trial, no card.</p>
        <Link to="/login" search={{ mode: "signup" }} className="btn-primary mt-5 inline-block rounded-md px-6 py-3 text-sm font-semibold">
          Start the trial
        </Link>
      </div>
    </div>
    </SiteShell>
  );
}

function CopyChecklist() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-y border-border py-4">
      <p className="min-w-0 text-sm text-muted-foreground">Use these fields anywhere: copy them as a Markdown checklist for Notion, Google Docs or your own form.</p>
      <button
        type="button"
        className="btn-quiet shrink-0 rounded-md px-4 py-2 text-sm font-semibold"
        onClick={async () => {
          try { await navigator.clipboard.writeText(checklistText()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); }
        }}
      >
        {copied ? "Copied" : "Copy checklist"}
      </button>
    </div>
  );
}
