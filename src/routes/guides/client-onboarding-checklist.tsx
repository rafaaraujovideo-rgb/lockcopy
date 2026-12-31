import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { SiteShell } from "@/components/site-chrome";
import { Card } from "@/components/ui-bits";

const URL = "https://lockcopy.com/guides/client-onboarding-checklist";
const TITLE = "Client onboarding checklist for web design projects | Lockcopy";
const DESC = "A client onboarding checklist for web designers: agreement, access, onboarding questionnaire, website content and kickoff, in order, with a version to copy.";
const IMG = "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png";
const DATE = "2026-12-31";

export const Route = createFileRoute("/guides/client-onboarding-checklist")({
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
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: "Client onboarding checklist for web design projects",
          description: DESC,
          url: URL,
          author: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
          publisher: { "@type": "Organization", name: "Lockcopy" },
          datePublished: DATE,
          dateModified: DATE,
          image: IMG,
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
            { "@type": "ListItem", position: 3, name: "Client onboarding checklist", item: URL },
          ],
        }),
      },
    ],
  }),
  component: Guide,
});

const PHASES: { title: string; why: string; items: string[] }[] = [
  {
    title: "1. Agreement",
    why: "Settle these before any design work, while both sides are still talking about scope.",
    items: [
      "Contract signed, with the page list and the number of revision rounds.",
      "Deposit invoice paid.",
      "Launch date agreed, with the date the client's content is due.",
      "What happens to the schedule if content arrives late is written down.",
      "Change terms agreed for copy that is rewritten after approval.",
    ],
  },
  {
    title: "2. People and channels",
    why: "If nobody is named to decide, every review waits for someone.",
    items: [
      "One person named to give the final word on copy and design.",
      "Other reviewers listed, with what each of them checks.",
      "One channel chosen for questions, and one place for content.",
      "Meeting rhythm agreed, even if it is one call every two weeks.",
    ],
  },
  {
    title: "3. Access",
    why: "Ask early. The client often has to find an old supplier to get these.",
    items: [
      "Domain registrar and DNS: who holds the login.",
      "Current website and CMS, plus an export of any blog posts to keep.",
      "Analytics and Google Search Console.",
      "Webflow or Framer workspace: who owns it and who pays for hosting.",
      "Form, booking, newsletter and payment tools the site connects to.",
      "Access shared by inviting users, never by sending passwords in email.",
    ],
  },
  {
    title: "4. Brand and goals",
    why: "This is what the onboarding questionnaire below collects.",
    items: [
      "Onboarding questionnaire answered.",
      "Logo files, fonts and brand colors received.",
      "Main goal of the site agreed, and the one action visitors should take.",
      "Pages of the old site whose addresses must keep working are listed.",
    ],
  },
  {
    title: "5. Website content",
    why: "Start this in the first week. It takes the client longer than they expect.",
    items: [
      "Every page split into the texts and images it needs.",
      "Each text given a character limit taken from the design or wireframe.",
      "Content request sent with one link and one due date.",
      "Client knows how copy is reviewed and what approved means.",
      "Reminders scheduled around the due date.",
    ],
  },
  {
    title: "6. Kickoff",
    why: "End onboarding with a short call, so the client knows what comes next.",
    items: [
      "Page list, dates and approver confirmed out loud.",
      "First content page filled in together, as an example.",
      "Summary email sent with the dates, the links and the next step.",
    ],
  },
];

const QUESTIONNAIRE: { title: string; items: string[] }[] = [
  { title: "Business", items: ["What do you sell, in one sentence?", "Who is your best customer, and what were they looking for when they found you?", "Which three competitors do customers compare you with?"] },
  { title: "Website", items: ["What should a visitor do before leaving the site?", "What works on your current site and has to stay?", "Which two or three sites do you like, and what do you like about them?"] },
  { title: "Working together", items: ["Who gives the final approval on copy and design?", "Who will write the text for each page?", "Is there a date the site has to be live, and what happens on that date?", "Which legal or compliance rules does the copy have to follow?"] },
];

const COMMON: { q: string; a: string }[] = [
  { q: "When does client onboarding end in a web design project?", a: "When you can start building without waiting for an answer: the agreement is signed, you have the access you need, the approver is named and the content request has been sent with a date. The content itself can still be coming in." },
  { q: "What is the difference between a checklist and an onboarding questionnaire?", a: "The checklist is yours and tracks what has to be in place. The questionnaire goes to the client and collects their answers. It is one item on the checklist." },
  { q: "Should I wait for all the content before designing?", a: "Not for the first drafts, where realistic sample text is enough. Do wait for approved copy on a page before you build that page, or you will build it twice." },
];

const checklistMarkdown = () => [
  "# Client onboarding checklist: web design project",
  "",
  ...PHASES.flatMap((p) => [`## ${p.title}`, ...p.items.map((i) => `- [ ] ${i}`), ""]),
  "# Client onboarding questionnaire",
  "",
  ...QUESTIONNAIRE.flatMap((g) => [`## ${g.title}`, ...g.items.map((i) => `- ${i}`), ""]),
].join("\n");

const link = "font-medium text-foreground underline underline-offset-4";

function CopyChecklist() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      aria-live="polite"
      className="btn-quiet rounded-md px-4 py-2 text-sm font-semibold"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(checklistMarkdown());
          setState("copied");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("idle"), 2000);
      }}
    >
      {state === "copied" ? "Copied" : state === "failed" ? "Copy blocked by your browser" : "Copy checklist and questionnaire"}
    </button>
  );
}

function Guide() {
  return (
    <SiteShell>
      <div className="page-article page-y">
        <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Guides</p>
        <h1 className="mt-3 text-title">Client onboarding checklist for web design projects</h1>
        <p className="mt-2 text-xs text-muted-foreground">Published <time dateTime={DATE}>December 31, 2026</time></p>
        <p className="mt-4 max-w-2xl text-body text-ink-soft">
          Everything to have in place between a signed proposal and the first day of building: who decides, what you need access to,
          what to ask the client and how their content will arrive. Written for studios and freelancers working in Webflow or Framer.
        </p>

        <Card className="mt-10 p-6">
          <h2 className="text-section">The short version</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Sign the agreement with a content due date in it, name one approver, get access to the domain and accounts, send the questionnaire,
            request the website content in the first week, then confirm it all on a kickoff call.
          </p>
          <div className="mt-4"><CopyChecklist /></div>
          <p className="mt-3 text-xs text-muted-foreground">Copies as Markdown, ready to paste into Notion or a text editor.</p>
        </Card>

        <section className="mt-12 space-y-10">
          <h2 className="text-section text-foreground">The onboarding checklist, in order</h2>
          {PHASES.map((p) => (
            <div key={p.title}>
              <h3 className="text-base font-semibold text-foreground">{p.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.why}</p>
              <ul className="mt-3 divide-y divide-border border-y border-border">
                {p.items.map((i) => <li key={i} className="py-2.5 text-sm leading-relaxed text-foreground">{i}</li>)}
              </ul>
            </div>
          ))}
        </section>

        <section className="mt-14">
          <h2 className="text-section text-foreground">Client onboarding questionnaire</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Ten questions are enough to start. Keep page copy out of this form: it belongs in the content request, where each text has its own limit.
          </p>
          <div className="mt-5 space-y-6">
            {QUESTIONNAIRE.map((g) => (
              <Card key={g.title} className="p-6">
                <h3 className="text-base font-semibold text-foreground">{g.title}</h3>
                <ul className="mt-3 divide-y divide-border">
                  {g.items.map((i) => <li key={i} className="py-2 text-sm leading-relaxed text-foreground">{i}</li>)}
                </ul>
              </Card>
            ))}
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            For search terms, page titles and descriptions, add the <Link to="/guides/seo-website-questionnaire" className={link}>SEO and website content questionnaire</Link>.
          </p>
        </section>

        <section className="mt-14 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">The step that slips: content</h2>
          <p>
            The agreement, access and questionnaire can each be finished in one sitting. Website copy cannot. The client has to write it, check it
            with other people and find the photos, while running their business. That is why the content request goes out during onboarding and not after the design is done.
          </p>
          <p>
            Ask for small pieces instead of a document. A field named "Hero headline, 60 characters" gets an answer. "Please send us the text for the home page"
            gets a delay. The <Link to="/guides/website-content-template" className={link}>website content template</Link> lists the fields for each page,
            and the <Link to="/guides/client-content-email-templates" className={link}>email templates</Link> cover the request and the reminders.
          </p>
        </section>

        <section className="mt-14 space-y-6">
          <h2 className="text-section text-foreground">Common questions</h2>
          {COMMON.map((item) => (
            <div key={item.q}>
              <h3 className="text-sm font-semibold text-foreground">{item.q}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </div>
          ))}
        </section>

        <section className="mt-14 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">What comes after onboarding</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Signing off the copy as it arrives: the <Link to="/guides/website-content-approval-workflow" className={link}>website content approval workflow</Link>.</li>
            <li>Running that review in one place: <Link to="/content-approval-software" className={link}>content approval software for website copy</Link>.</li>
            <li>Before going live: the <Link to="/guides/website-launch-checklist" className={link}>website launch checklist</Link>.</li>
            <li>Giving the site to the client: the <Link to="/guides/website-handover-checklist" className={link}>website handover checklist</Link>.</li>
          </ul>
        </section>

        <div className="mt-16 border-t border-foreground pt-8">
          <h2 className="text-title">Send the content request on day one</h2>
          <p className="mt-2 text-sm text-muted-foreground">In Lockcopy you set the fields, limits and deadline, and the client fills them in from one link. Reminders go out for you. 14-day trial, no card.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/login" search={{ mode: "signup" }} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">Start the trial</Link>
            <Link to="/demo" className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
