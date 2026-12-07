import { SiteShell } from "@/components/site-chrome";
import { createFileRoute, Link } from "@tanstack/react-router";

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

function IntakeForm() {
  return (
    <SiteShell>
    <div className="page-article page-y">
      <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Guides</p>
      <h1 className="mt-3 text-title">SEO &amp; website content questionnaire</h1>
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

      <section className="mt-12 space-y-3 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-section text-foreground">Intake form vs discovery questionnaire</h2>
        <p>Discovery asks about goals, audience and budget before you design. The content intake form comes after: each field matches a slot in the layout, so the limit is the space you actually have. Mixing the two produces long answers nobody can place on a page.</p>
        <h2 className="pt-4 text-section text-foreground">How to structure it in Webflow or Framer projects</h2>
        <p>Group fields by page in the order the client will see the site, give every text field a character limit taken from your design, and mark which fields are required. Repeatable groups cover lists such as services or team members without guessing how many there will be.</p>
        <p>Ready-made field sets: <Link to="/templates" className="font-medium text-foreground underline underline-offset-4">website content templates</Link>, or <Link to="/demo" className="font-medium text-foreground underline underline-offset-4">try the client side in the demo</Link>.</p>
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
