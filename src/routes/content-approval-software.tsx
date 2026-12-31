import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock, MessageSquare } from "lucide-react";

import { SiteShell } from "@/components/site-chrome";
import { money, useCurrency } from "@/lib/currency";
import { PLANS } from "@/lib/store";

const URL = "https://lockcopy.com/content-approval-software";
const TITLE = "Content approval software for website copy | Lockcopy";
const DESC = "Content approval software for web design studios: clients write inside your character limits, you approve each field, and approved copy locks before the build.";
const IMG = "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png";

const QUESTIONS: { q: string; a: string }[] = [
  { q: "Who approves the content, the client or the studio?", a: "The client writes and sends the copy from a private link. Your studio reviews it and approves each field or asks for a change. If the client has several people involved, agree on one person who sends the final wording." },
  { q: "Do clients need an account?", a: "No. They open a private link, fill in each page and everything saves as they type. Anyone they share the link with sees the same progress." },
  { q: "Can approved copy still be changed?", a: "The client can no longer edit a field once it is approved. If something has to change, your studio asks for a change on that field, the client rewrites it and you approve it again." },
  { q: "What happens to the copy after approval?", a: "Copy it straight from the page, download a Webflow CMS CSV, a Framer JSON file or a ZIP organized by page, or create drafts in your Webflow CMS. The ZIP works with any site builder." },
  { q: "Does it work for social media posts or design proofs?", a: "It is not built for that. There is no posting calendar and no drawing on images or PDFs. Lockcopy handles the text and images that go into a website." },
];

export const Route = createFileRoute("/content-approval-software")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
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
          "@type": "SoftwareApplication",
          name: "Lockcopy",
          url: URL,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: DESC,
          offers: [PLANS.solo, PLANS.agency].map((p) => ({ "@type": "Offer", name: p.name, price: String(p.month), priceCurrency: "USD" })),
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: QUESTIONS.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Lockcopy", item: "https://lockcopy.com/" },
            { "@type": "ListItem", position: 2, name: "Content approval software", item: URL },
          ],
        }),
      },
    ],
  }),
  component: ContentApprovalSoftware,
});

type Example = { field: string; text: string; limit: number; state: "approved" | "change"; note?: string };

const EXAMPLE: Example[] = [
  { field: "Hero headline", text: "Quiet buildings, made to last.", limit: 40, state: "approved" },
  { field: "Button label", text: "See our work", limit: 24, state: "approved" },
  { field: "Contact line", text: "Book a site visit. We reply within two working days.", limit: 60, state: "change", note: "Add the phone number for site visits." },
];

const STEPS: { title: string; body: string }[] = [
  { title: "Set the fields and their limits", body: "Start from a template or build your own pages. Every text field gets a character limit that you match to the space in your design." },
  { title: "Send one private link", body: "The client writes page by page, on a phone or a computer. A counter shows how much room is left, and text over the limit cannot be sent." },
  { title: "Approve or ask for a change", body: "Approve a field with one click, or send it back with a note. The client sees which field needs work and why. The rest stays as it is." },
  { title: "Build from locked copy", body: "The client can no longer edit approved fields. Export them for Webflow or Framer, or copy them straight into the page." },
];

const KINDS: { kind: string; approves: string; fits: string }[] = [
  { kind: "Social media approval", approves: "A finished post, with its image and publishing date", fits: "Teams that plan and schedule posts for clients" },
  { kind: "Design proofing", approves: "A finished image, PDF or video, with comments drawn on it", fits: "Studios that need sign-off on artwork" },
  { kind: "Website copy approval", approves: "Each text and image a page needs, before the page is built", fits: "Studios that wait on clients for website content" },
];

const link = "font-medium text-foreground underline underline-offset-4";

function ReviewExample() {
  const approved = EXAMPLE.filter((e) => e.state === "approved").length;
  return (
    <figure className="overflow-hidden rounded-lg border border-border bg-card">
      <figcaption className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-5 py-4">
        <span className="min-w-0 truncate text-sm font-semibold text-foreground">Example: home page</span>
        <span className="text-meta shrink-0 tabular-nums">{approved} of {EXAMPLE.length} approved</span>
      </figcaption>
      <ul className="divide-y divide-border">
        {EXAMPLE.map((e) => (
          <li key={e.field} className="px-5 py-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 text-sm font-medium text-foreground">{e.field}</p>
              <p className="text-meta shrink-0 tabular-nums">{e.text.length} / {e.limit}</p>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{e.text}</p>
            {e.state === "approved" ? (
              <p className="text-meta mt-2 flex items-center gap-1.5 text-seal"><Lock className="size-3.5 shrink-0" aria-hidden />Approved and locked</p>
            ) : (
              <p className="text-meta mt-2 flex items-start gap-1.5 text-foreground"><MessageSquare className="mt-0.5 size-3.5 shrink-0" aria-hidden />Change requested: {e.note}</p>
            )}
          </li>
        ))}
      </ul>
    </figure>
  );
}

function ContentApprovalSoftware() {
  const currency = useCurrency();
  return (
    <SiteShell>
      <div className="page-article page-y">
        <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Content approval software</p>
        <h1 className="mt-3 text-title">Content approval software for website copy</h1>
        <p className="mt-4 max-w-2xl text-body text-ink-soft">
          Get every headline, paragraph and image approved before you build the page. Clients write inside your character limits,
          you approve or send back each field, and approved copy locks. Made for Webflow and Framer studios.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link to="/login" search={{ mode: "signup" }} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">Start your free trial</Link>
          <Link to="/demo" className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
        </div>
        <p className="text-meta mt-4">14 days free on the Agency plan. No credit card.</p>

        <div className="mt-10"><ReviewExample /></div>

        <section className="mt-14">
          <h2 className="text-section text-foreground">How approval works in Lockcopy</h2>
          <ol className="mt-5 divide-y divide-border border-y border-border">
            {STEPS.map((s) => (
              <li key={s.title} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:gap-6">
                <h3 className="text-sm font-semibold text-foreground">{s.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            If pages are still missing, Lockcopy emails the client 3 days before the deadline you set, on the day, and again 2 days after.
          </p>
        </section>

        <section className="mt-14">
          <h2 className="text-section text-foreground">Which kind of approval software do you need?</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Tools with the same name do different jobs. The useful question is what gets approved, and when.
          </p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-foreground">
                  <th className="py-2 pr-4 font-semibold text-foreground">Type</th>
                  <th className="py-2 pr-4 font-semibold text-foreground">What gets approved</th>
                  <th className="py-2 font-semibold text-foreground">Best for</th>
                </tr>
              </thead>
              <tbody>
                {KINDS.map((k) => (
                  <tr key={k.kind} className="border-b border-border align-top">
                    <td className="py-3 pr-4 font-medium text-foreground">{k.kind}</td>
                    <td className="py-3 pr-4 leading-relaxed text-muted-foreground">{k.approves}</td>
                    <td className="py-3 leading-relaxed text-muted-foreground">{k.fits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Lockcopy is the third kind. If you need clients to sign off a finished layout or a contract, use a proofing or e-signature tool for that step.
          </p>
        </section>

        <section className="mt-14 space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">Price</h2>
          <p>
            Solo is {money(PLANS.solo.month, currency)} per month for one person and {PLANS.solo.requests} active requests.
            Agency is {money(PLANS.agency.month, currency)} per month for up to {PLANS.agency.users} people and {PLANS.agency.requests} active requests,
            so you can assign each request to someone on the team. <Link to="/" hash="pricing" className={link}>Compare the plans</Link>.
          </p>
        </section>

        <section className="mt-14 space-y-6">
          <h2 className="text-section text-foreground">Common questions</h2>
          {QUESTIONS.map((item) => (
            <div key={item.q}>
              <h3 className="text-sm font-semibold text-foreground">{item.q}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </div>
          ))}
        </section>

        <section className="mt-14 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">Plan the process first</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>The steps and statuses to agree with the client: <Link to="/guides/website-content-approval-workflow" className={link}>website content approval workflow</Link>.</li>
            <li>What to settle before the project starts: <Link to="/guides/client-onboarding-checklist" className={link}>client onboarding checklist for web design projects</Link>.</li>
            <li>Choosing between tools: <Link to="/compare/content-snare" className={link}>Lockcopy and Content Snare compared</Link>.</li>
          </ul>
        </section>

        <div className="mt-16 border-t border-foreground pt-8">
          <h2 className="text-title">Approve your next site's copy field by field</h2>
          <p className="mt-2 text-sm text-muted-foreground">Set the limits, send the link and review what comes back. 14-day trial, no card.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/login" search={{ mode: "signup" }} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">Start the trial</Link>
            <Link to="/demo" className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
