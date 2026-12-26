import { SiteShell } from "@/components/site-chrome";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

const URL = "https://lockcopy.com/guides/website-handover-checklist";
const TITLE = "Website handover checklist & document template — Lockcopy";
const DESC = "A website handover checklist and a copy-ready handover document template for Webflow and Framer projects: account access, billing ownership, CMS edits, content and support terms.";
const DATE = "2026-12-21";
const UPDATED = "2026-12-26";

export const Route = createFileRoute("/guides/website-handover-checklist")({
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
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Article",
        headline: "Website handover checklist and document template",
        description: DESC,
        url: URL,
        author: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
        publisher: { "@type": "Organization", name: "Lockcopy" },
        datePublished: DATE,
        dateModified: UPDATED,
      }),
    }],
  }),
  component: Guide,
});

const STAGES = [
  {
    title: "Confirm ownership and access",
    explanation: "An invitation sent is not access verified. Ask the client to sign in with their own account before you mark this complete.",
    items: [
      "Record the owner of the domain registrar, Webflow or Framer project, hosting plan, analytics and every connected service.",
      "Write down who pays each bill, the renewal date and where the client can change billing details.",
      "Verify that the client can reach project settings and the domain account with the agreed permissions.",
      "Use individual account invitations, not passwords in the handover document. Agree which agency access remains and when to remove it.",
    ],
  },
  {
    title: "Deliver the approved content and assets",
    explanation: "Keep the final wording separate from the operational handover. Accepting a site does not mean every draft was approved.",
    items: [
      "Give the client the final copy deck, approved images and design files included in your agreement.",
      "Record any stock-image, font or template licenses and who is responsible for renewing them.",
      "List the editable CMS fields, their purpose and the content limits used in the design.",
      "Record where the final files and available content exports are stored. Note what those exports do not include; a CMS CSV is not a full site backup.",
    ],
  },
  {
    title: "Rehearse one safe edit with the client",
    explanation: "Use a draft item or a safe preview. The client should do the edit themselves, rather than only watch a walkthrough.",
    items: [
      "Have the client update a title, summary and image in one CMS item using their own account.",
      "Check the longest allowed title and summary on a narrow phone layout, including real words that wrap differently.",
      "Show how to preview the change, where publishing happens and which actions require the designer's help.",
      "Document how to undo an edit or restore an available version in this project. Do not promise recovery you have not checked.",
    ],
  },
  {
    title: "Check the live site after the transfer",
    explanation: "Ownership changes are not the end of the checklist. Verify the working site and its connected services again.",
    items: [
      "Open the primary domain and a CMS detail page. Confirm HTTPS and the expected canonical domain.",
      "Send a clearly labelled test inquiry and ask the business owner to confirm receipt in the intended inbox.",
      "Verify analytics access and record who investigates a broken form or failed integration.",
      "Confirm the hosting plan is active and record any third-party connections the client must reconnect or authorize.",
    ],
  },
  {
    title: "Agree support and accept the handover",
    explanation: "Make the next request predictable. A defect, a new page and a copy change should not silently become the same support commitment.",
    items: [
      "Record the agreed support window, its end date, contact method and what is included.",
      "Separate repairs from paid content changes or new design work, using the terms in your actual agreement.",
      "List unresolved items with a named owner and target date; do not mark them complete because the site is live.",
      "Ask the client to confirm receipt of files, verified access, editing instructions and the remaining responsibilities in writing.",
    ],
  },
];

const DOCUMENT: { heading: string; note?: string; lines: string[] }[] = [
  { heading: "Project", lines: ["Project name", "Client", "Handover date", "Prepared by", "Client acceptance owner"] },
  { heading: "Accounts and ownership", note: "Repeat this block for every service: domain registrar, Webflow or Framer project, hosting plan, analytics and each connected service. Leave passwords out.", lines: ["Service", "Account owner", "Billing owner", "Renewal date", "Client access verified on", "Agency access retained, and until when", "Remaining action"] },
  { heading: "Content and assets delivered", lines: ["Final copy deck location", "Approved images and design files location", "Stock-image, font and template licenses, and who renews them", "Editable CMS fields and their content limits", "Content exports stored at (a CMS CSV is not a full site backup)"] },
  { heading: "Editing instructions", lines: ["Edit rehearsed by the client on", "How to preview and publish a change", "Actions that need the designer", "How to undo an edit or restore a version, as checked in this project"] },
  { heading: "Live site checks after the transfer", lines: ["Primary domain and HTTPS confirmed on", "Test inquiry received in (inbox and date)", "Analytics access verified on", "Hosting plan active, and connections the client must reauthorize"] },
  { heading: "Support terms", lines: ["Support window and end date", "Contact method", "Repairs included", "Changes billed separately", "Unresolved items, each with an owner and target date"] },
  { heading: "Acceptance", lines: ["Client confirms receipt of files, verified access and editing instructions", "Exceptions to acceptance", "Name and date"] },
];

const documentMarkdown = () => [
  "# Website handover document",
  "",
  ...DOCUMENT.flatMap((part) => [
    `## ${part.heading}`,
    ...(part.note ? ["", part.note] : []),
    "",
    ...part.lines.map((line) => `- ${line}: `),
    "",
  ]),
].join("\n");

function CopyDocument() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-quiet rounded-md px-4 py-2 text-sm font-semibold"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(documentMarkdown());
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? "Copied" : "Copy handover document"}
    </button>
  );
}

function Guide() {
  return (
    <SiteShell>
      <div className="page-article page-y">
        <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Guides</p>
        <h1 className="mt-3 text-title">Website handover checklist and document template</h1>
        <p className="mt-2 text-xs text-muted-foreground">Published <time dateTime={DATE}>December 21, 2026</time> · Updated <time dateTime={UPDATED}>December 26, 2026</time></p>
        <p className="mt-4 text-body text-ink-soft">A website handover checklist records what the client receives, which accounts they control and how they will maintain the site. For a Webflow or Framer project, handover is complete when the client can sign in, make an agreed edit and understand the bills and support terms—not when you send the last link. Work through the five stages, then record the result in the <Link to="/guides/website-handover-checklist" hash="handover-document" className="font-medium text-foreground underline underline-offset-4">website handover document template</Link> further down.</p>

        <section className="mt-10 border-y border-border py-6">
          <h2 className="text-section">Launch checks first, handover second</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Use the <Link to="/guides/website-launch-checklist" className="font-medium text-foreground underline underline-offset-4">website launch checklist</Link> for final copy, layout, SEO and forms before go-live. This checklist covers the next task: transferring control and teaching the client to work safely with the finished site. Agree the ownership model before starting the project; some clients want ongoing agency management instead of a transfer.</p>
        </section>

        {STAGES.map((stage) => (
          <section key={stage.title} className="mt-12">
            <h2 className="text-section">{stage.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{stage.explanation}</p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
              {stage.items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ))}

        <section className="mt-12 space-y-4">
          <h2 className="text-section">Webflow and Framer transfer checks</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">In Webflow, transfer requirements depend on the source and destination Workspace plans and the Site plan. Paid-site transfers from a Freelancer or Agency Workspace to a non-Enterprise Workspace can retain connected domains; free Starter transfers unpublish the staging site and require republishing. Check the <a href="https://help.webflow.com/hc/en-us/articles/33961238786963-Transfer-a-site-to-another-user-or-Workspace" className="font-medium text-foreground underline underline-offset-4">official Webflow transfer instructions</a> for the actual project before arranging the handover.</p>
          <p className="text-sm leading-relaxed text-muted-foreground">In Framer, the recipient becomes the owner after accepting the transfer. An active Site subscription is canceled on acceptance, and the new owner selects a Site plan if paid features are needed. Agree that billing step with the client before sending the invitation. Follow the <a href="https://www.framer.com/help/articles/how-to-transfer-your-site-to-someone-else/" className="font-medium text-foreground underline underline-offset-4">official Framer project transfer instructions</a>.</p>
          <p className="text-meta">Platform instructions checked December 21, 2026. Requirements can change; neither transferring the project nor granting editor access transfers every external account.</p>
        </section>

        <section id="handover-document" className="mt-12 scroll-mt-24">
          <h2 className="text-section">Website handover document template</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">A handover document is the written record of the checklist above: who owns each account, what was delivered, how the client edits the site and what support remains. Copy the blank template into Google Docs, Notion or your project tool, fill it in with the client and keep credentials out of it.</p>
          <div className="mt-4"><CopyDocument /></div>
          <div className="mt-6 divide-y divide-border border-y border-border">
            {DOCUMENT.map((part) => (
              <div key={part.heading} className="py-5">
                <h3 className="text-sm font-semibold text-foreground">{part.heading}</h3>
                {part.note && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{part.note}</p>}
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
                  {part.lines.map((line) => <li key={line}>{line}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-4 text-meta">This is a working record, not a legal agreement. Ownership, fees and support terms come from your contract with the client.</p>
        </section>

        <section className="mt-12 space-y-4">
          <h2 className="text-section">Keep content approval separate</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">Use a <Link to="/guides/website-copy-deck-template" className="font-medium text-foreground underline underline-offset-4">website copy deck</Link> to record final wording and approval by field. The <Link to="/tools/copy-spec-generator" className="font-medium text-foreground underline underline-offset-4">free copy spec generator</Link> helps document the limits for each text slot. Character counts are guardrails, not a substitute for checking the actual layout.</p>
          <p className="text-sm leading-relaxed text-muted-foreground">Lockcopy handles collecting, reviewing and exporting client content. It does not transfer Webflow or Framer ownership, manage domain accounts or replace your support agreement.</p>
        </section>

        <div className="mt-16 border-t border-foreground pt-8">
          <h2 className="text-title">Get the copy approved before handover</h2>
          <p className="mt-2 text-sm text-muted-foreground">See how clients write within field limits and your studio reviews the result.</p>
          <Link to="/demo" className="btn-primary mt-5 inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
        </div>
      </div>
    </SiteShell>
  );
}