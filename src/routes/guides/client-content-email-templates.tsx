import { SiteShell } from "@/components/site-chrome";
import { createFileRoute, Link } from "@tanstack/react-router";

import { Card } from "@/components/ui-bits";

const URL = "https://lockcopy.com/guides/client-content-email-templates";
const TITLE = "4 email templates to ask clients for website content \u2014 Lockcopy";
const DESC = "Four copy-ready emails for web designers: the kickoff content request, a reminder 3 days before, deadline day and project on hold. With when to send each one.";
const IMG = "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png";

export const Route = createFileRoute("/guides/client-content-email-templates")({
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
        headline: "4 email templates to ask clients for website content",
        description: DESC,
        url: URL,
        author: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
        publisher: { "@type": "Organization", name: "Lockcopy" },
        datePublished: "2026-11-26",
        dateModified: "2026-12-26",
        image: IMG,
      }),
    }],
  }),
  component: EmailTemplates,
});

const INTRO = "Four short emails that cover the whole content chase, from kickoff to a stalled project. These examples use a fictional client, Alex, and designer, Sam. Before sending, replace their names, the example.com content link, dates, progress counts and missing items with your project details.";

const emails: { title: string; subject: string; body: string }[] = [{"title": "1. Kickoff: asking for content", "subject": "Content for your new website", "body": "Hi Alex,\n\nTo start building your site, I need the texts and photos for each page. I've listed exactly what goes where, with a short example for each field: https://example.com/content-request.\n\nCould you have it ready by 15 January? Your progress saves as you go, so you can do it in a few sittings.\n\nThanks,\nSam"}, {"title": "2. Friendly reminder (3 days before)", "subject": "Quick reminder: website content due 15 January", "body": "Hi Alex,\n\nJust a reminder that the website content is due on 15 January. You've finished 8 of 12 items, and the rest is here: https://example.com/content-request.\n\nIf any field is unclear, reply to this email and I'll help.\n\nSam"}, {"title": "3. Deadline day", "subject": "Today: the last items for your website", "body": "Hi Alex,\n\nToday is the content deadline. Still missing: the About page introduction and team photos. Once these arrive I can move to the build stage and keep the launch date of 29 January.\n\nhttps://example.com/content-request\n\nSam"}, {"title": "4. Project on hold", "subject": "Your website is paused until content arrives", "body": "Hi Alex,\n\nThe design is ready, but I can't finish the build without the remaining content. I've paused the project for now, and the launch date will move by however long the content takes.\n\nAs soon as you send the missing items here, I'll pick it back up: https://example.com/content-request.\n\nSam"}];

const timing: { email: string; when: string }[] = [
  { email: "Kickoff", when: "As soon as the page list is agreed. State one due date and link to the full list of what you need." },
  { email: "Friendly reminder", when: "Three days before the deadline. Show how much is done and link to what is left." },
  { email: "Deadline day", when: "On the due date itself. Name the missing items and the launch date that depends on them." },
  { email: "Project on hold", when: "After the deadline has passed and the build cannot continue. Say what is paused and what restarts it, using the terms in your agreement." },
];

function EmailTemplates() {
  return (
    <SiteShell>
    <div className="page-article page-y">
      <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Guides</p>
      <h1 className="mt-3 text-title">Email templates to ask clients for website content</h1>
      <p className="mt-2 text-xs text-muted-foreground">Published <time dateTime="2026-11-26">November 26, 2026</time> · Updated <time dateTime="2026-12-26">December 26, 2026</time></p>
      <p className="mt-4 max-w-2xl text-body text-ink-soft">{INTRO}</p>

      <section className="mt-10 space-y-6">
        {emails.map((e) => (
          <Card key={e.title} className="p-6">
            <h2 className="text-section">{e.title}</h2>
            <p className="mt-2 text-xs text-muted-foreground">Subject: <span className="text-foreground">{e.subject}</span></p>
            <pre className="mt-3 whitespace-pre-wrap rounded-md bg-muted p-4 font-sans text-sm leading-relaxed text-foreground">{e.body}</pre>
          </Card>
        ))}
      </section>

      <section className="mt-12">
        <h2 className="text-section text-foreground">When to send each email</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Agree the content deadline at kickoff and write it into the first email. The other three only work when the client already knows that date.</p>
        <div className="mt-4 divide-y divide-border border-y border-border">
          {timing.map((t) => (
            <div key={t.email} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-6">
              <h3 className="text-sm font-medium text-foreground">{t.email}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{t.when}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Keep every reminder short and specific: the date, what is done, what is still missing. A client who sees two missing items acts sooner than one who is asked for "the rest of the content".</p>
      </section>

      <section className="mt-12 space-y-3 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-section text-foreground">Make every email point to one link</h2>
        <p>Each email works better when it links to one place that lists every missing item. Need the questions themselves? Use the <Link to="/guides/seo-website-questionnaire" className="font-medium text-foreground underline underline-offset-4">SEO & website content questionnaire</Link>.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>The whole process, from kickoff to export: <Link to="/guides/collect-website-content" className="font-medium text-foreground underline underline-offset-4">how to collect website content from clients</Link>.</li>
          <li>What happens after the content arrives: the <Link to="/guides/website-content-approval-workflow" className="font-medium text-foreground underline underline-offset-4">website content approval workflow</Link>.</li>
          <li>Where the final wording lives once it arrives: the <Link to="/guides/website-copy-deck-template" className="font-medium text-foreground underline underline-offset-4">website copy deck template</Link>.</li>
          <li>A brief with a character limit for every text, to attach to the kickoff email: the <Link to="/tools/copy-spec-generator" className="font-medium text-foreground underline underline-offset-4">free copy spec generator</Link>.</li>
        </ul>
      </section>

      <div className="mt-16 border-t border-foreground pt-8">
        <h2 className="text-title">Stop sending these by hand</h2>
        <p className="mt-2 text-sm text-muted-foreground">Lockcopy sends one link with character limits, saves progress and reminds the client for you. 14-day trial, no card.</p>
        <Link to="/login" search={{ mode: "signup" }} className="btn-primary mt-5 inline-block rounded-md px-6 py-3 text-sm font-semibold">
          Start the trial
        </Link>
      </div>
    </div>
    </SiteShell>
  );
}
