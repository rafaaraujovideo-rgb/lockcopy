import { SiteShell } from "@/components/site-chrome";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { Card } from "@/components/ui-bits";

const URL = "https://lockcopy.com/guides/website-content-approval-workflow";
const TITLE = "Website content approval workflow: steps, statuses and checklist — Lockcopy";
const DESC = "A content approval workflow for website projects: one approver, four field statuses, five steps and a checklist to copy, so copy is signed off before you build.";
const IMG = "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png";
const DATE = "2026-12-26";

export const Route = createFileRoute("/guides/website-content-approval-workflow")({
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
          headline: "Website content approval workflow",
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
            { "@type": "ListItem", position: 3, name: "Website content approval workflow", item: URL },
          ],
        }),
      },
    ],
  }),
  component: Guide,
});

const STEPS: { title: string; body: string }[] = [
  { title: "1. Name one approver before kickoff", body: "Ask the client who has the final say on wording and write that name into the project agreement. Other people can comment, but only one person approves. Two approvers means two versions of the home page." },
  { title: "2. Split the site into fields, each with a limit", body: "List every page and, inside it, every text slot: headline, supporting text, button label, service summary. Take each character limit from the real layout at the narrowest screen you support. A field with a limit can be approved on its own; a twelve-page document cannot." },
  { title: "3. Collect in one place, with a date", body: "Give the client a single place to write and one due date. Copy that arrives in email threads, chat messages and shared folders has no status, so nobody can say what is approved." },
  { title: "4. Review field by field", body: "Approve what is ready. Send back only what needs work, with a short note that says what to change. The client fixes one field instead of resending the whole page, and both sides can see what is still open." },
  { title: "5. Lock approved copy and build only from it", body: "Approved wording is frozen. The build uses approved fields and nothing else. If the client wants to change approved text, that is a deliberate reopening handled under the change terms of your agreement, not a quiet edit in the live site." },
];

const STATUSES: { name: string; meaning: string; next: string }[] = [
  { name: "Waiting for client", meaning: "The field is empty or still being written.", next: "The client writes it. Reminders go out before the due date." },
  { name: "Submitted", meaning: "The client has sent their wording and it fits the limit.", next: "The studio reviews it. Submitted is not approved." },
  { name: "Needs changes", meaning: "The studio sent it back with a note.", next: "The client rewrites that one field and sends it again." },
  { name: "Approved", meaning: "The wording is final and locked.", next: "It goes into the build. Changing it means reopening the field on purpose." },
];

const RULES: { title: string; body: string }[] = [
  { title: "No approvals by chat message", body: "\"Looks good\" in a call or a message does not say which version, which page or which field. Approval is recorded on the field itself." },
  { title: "Check the fit before you approve", body: "Paste the wording into the real component at phone width first. Text that is approved and then wraps a button onto two lines comes straight back as rework." },
  { title: "One round of notes at a time", body: "Collect everything that needs changing on a page and send it together. Drip-fed comments keep a page open for weeks." },
  { title: "Start each page when its copy is approved", body: "A page with approved copy can be built while another is still in review. Field-level status lets the project move without treating unfinished text as final." },
];

const QUESTIONS: { q: string; a: string }[] = [
  { q: "Who should approve website content?", a: "One person on the client side with the authority to sign off wording, usually the owner or the marketing lead. Name them at kickoff. Legal or compliance reviewers comment before that person approves, not after." },
  { q: "When should approval happen in a website project?", a: "Before the build of each page starts. Design can run on realistic draft copy, but moving a page into Webflow or Framer with unapproved text is where rework comes from." },
  { q: "What happens when the client wants to change approved copy?", a: "Reopen the field deliberately, agree the new wording and approve it again. Whether that is included or billed depends on the change terms in your agreement, so decide that before the project starts." },
];

const CHECKLIST: string[] = [
  "One approver is named in the project agreement.",
  "Every page is split into labelled fields.",
  "Every text field has a character limit taken from the layout.",
  "The client has one place to write and one due date.",
  "Reminders are scheduled before, on and after the due date.",
  "Each field is approved or sent back with a note.",
  "Approved fields are locked.",
  "Only approved copy goes into the build.",
  "Changes after approval follow the agreed change terms.",
];

const checklistMarkdown = () => ["# Website content approval checklist", "", ...CHECKLIST.map((item) => `- [ ] ${item}`), ""].join("\n");

const link = "font-medium text-foreground underline underline-offset-4";

function CopyChecklist() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-quiet rounded-md px-4 py-2 text-sm font-semibold"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(checklistMarkdown());
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? "Copied" : "Copy approval checklist"}
    </button>
  );
}

function Guide() {
  return (
    <SiteShell>
      <div className="page-article page-y">
        <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Guides</p>
        <h1 className="mt-3 text-title">Website content approval workflow</h1>
        <p className="mt-2 text-xs text-muted-foreground">Published <time dateTime={DATE}>December 26, 2026</time></p>
        <p className="mt-4 max-w-2xl text-body text-ink-soft">
          A website content approval workflow is the agreed route every piece of copy takes from the client's draft to the live page:
          who writes it, who signs it off, and what counts as final. This one is written for studios building on Webflow or Framer,
          where text has to fit a fixed layout and late rewrites mean rebuilding sections.
        </p>

        <Card className="mt-10 p-6">
          <h2 className="text-section">The short version</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Name one approver, split the site into fields with character limits, collect everything in one place with a due date,
            approve or send back each field, then lock approved copy and build only from it.
          </p>
          <div className="mt-4"><CopyChecklist /></div>
        </Card>

        <section className="mt-12">
          <h2 className="text-section text-foreground">Why approvals stall in email and shared documents</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>A document is approved as a whole, so one unfinished paragraph holds back every finished page.</li>
            <li>Nothing stops the client from writing a headline twice as long as the space designed for it.</li>
            <li>Approval lives in a reply somewhere in a thread, attached to a version nobody can find again.</li>
            <li>Approved text stays editable, so it changes after the page has been built.</li>
          </ul>
        </section>

        <section className="mt-12 space-y-8">
          <h2 className="text-section text-foreground">The workflow in five steps</h2>
          {STEPS.map((step) => (
            <div key={step.title}>
              <h3 className="text-base font-semibold text-foreground">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </div>
          ))}
        </section>

        <section className="mt-12">
          <h2 className="text-section text-foreground">The four statuses every field moves through</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Keep the list this short. Each status answers one question: who has to act next.
          </p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-foreground">
                  <th className="py-2 pr-4 font-semibold text-foreground">Status</th>
                  <th className="py-2 pr-4 font-semibold text-foreground">What it means</th>
                  <th className="py-2 font-semibold text-foreground">What happens next</th>
                </tr>
              </thead>
              <tbody>
                {STATUSES.map((status) => (
                  <tr key={status.name} className="border-b border-border align-top">
                    <td className="py-3 pr-4 font-medium whitespace-nowrap text-foreground">{status.name}</td>
                    <td className="py-3 pr-4 leading-relaxed text-muted-foreground">{status.meaning}</td>
                    <td className="py-3 leading-relaxed text-muted-foreground">{status.next}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-12 space-y-6">
          <h2 className="text-section text-foreground">Rules that prevent rework</h2>
          {RULES.map((rule) => (
            <div key={rule.title}>
              <h3 className="text-sm font-semibold text-foreground">{rule.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{rule.body}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">Why a website needs its own approval workflow</h2>
          <p>
            Approval tools made for social media posts or design proofs sign off one finished item at a time: a post, an image, a PDF.
            A website is different. It is dozens of small texts that each have to fit a fixed slot, arrive at different times and stay
            unchanged once the page is built. The unit that gets approved is the field, and the approval has to carry its character limit with it.
          </p>
          <p>
            You can run this by hand. The <Link to="/guides/website-copy-deck-template" className={link}>website copy deck template</Link> has
            a status line under every field, and the <Link to="/tools/copy-spec-generator" className={link}>free copy spec generator</Link> builds
            the list of fields and limits for your own pages. What a document cannot do is stop text that is too long or freeze text that is approved.
          </p>
        </section>

        <section className="mt-12 space-y-6">
          <h2 className="text-section text-foreground">Common questions</h2>
          {QUESTIONS.map((item) => (
            <div key={item.q}>
              <h3 className="text-sm font-semibold text-foreground">{item.q}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">Related resources</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Running it in a tool: <Link to="/content-approval-software" className={link}>content approval software for website copy</Link>.</li>
            <li>Naming the approver before kickoff: the <Link to="/guides/client-onboarding-checklist" className={link}>client onboarding checklist</Link>.</li>
            <li>Getting the copy in the first place: <Link to="/guides/collect-website-content" className={link}>how to collect website content from clients</Link>.</li>
            <li>Reminders that keep the due date: <Link to="/guides/client-content-email-templates" className={link}>email templates to request website content</Link>.</li>
            <li>Which fields each page needs: the <Link to="/guides/website-content-template" className={link}>website content template</Link>.</li>
            <li>What to check once content is signed off: the <Link to="/guides/website-launch-checklist" className={link}>website launch checklist</Link>.</li>
          </ul>
          <p>Want to see approval from the client's side? <Link to="/demo" className={link}>Try the client portal demo</Link>, no sign-up needed.</p>
        </section>

        <div className="mt-16 border-t border-foreground pt-8">
          <h2 className="text-title">Run this workflow from one client link</h2>
          <p className="mt-2 text-sm text-muted-foreground">In Lockcopy the client writes inside each field's limit, you approve or send back each field, and approved fields lock. 14-day trial, no card.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/login" search={{ mode: "signup" }} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">Start the trial</Link>
            <Link to="/demo" className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
