import { SiteShell } from "@/components/site-chrome";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Privacy policy — Lockcopy" },
      { name: "description", content: "How Lockcopy collects, uses and protects the data of agencies and their clients." },
      { property: "og:title", content: "Privacy policy — Lockcopy" },
      { property: "og:description", content: "How Lockcopy collects, uses and protects the data of agencies and their clients." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://lockcopy.com/privacy" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://lockcopy.com/privacy" }],
  }),
  component: Privacidade,
});

const sections: [string, string[]][] = [
  [
    "Who is responsible for the data",
    [
      "Lockcopy is the data controller for the agency account data (name, email, billing details).",
      "For the content clients submit through the portals, the agency is the data controller and Lockcopy acts as a processor, under the data processing agreement (DPA).",
    ],
  ],
  [
    "What data we collect",
    [
      "Account: agency name, email and password (stored only as a hash by the authentication provider).",
      "Billing: handled by Stripe; Lockcopy never sees or stores card numbers.",
      "Request content: texts and files clients submit, plus the client's email for reminders.",
      "Technical data: access and error logs, used only to operate and protect the service.",
      "Free tools: files you open are read in your browser and are never uploaded. We keep anonymous daily counts of how each tool is used (for example, how many visits ended in a download), with no cookie and nothing that identifies you. A copy spec draft is saved in your own browser until you choose Start over or clear its data.",
      "Feedback sent from a free tool: the message, the email address if you choose to leave one, and a one-way code derived from your connection, kept only to limit spam.",
    ],
  ],
  [
    "What we use the data for",
    [
      "Providing the service: creating requests, showing portals, storing answers and files, exporting content.",
      "Sending operational emails: account confirmation, delivery reminders and approval notices.",
      "Charging the subscription and meeting tax obligations.",
      "We do not sell data, show advertising or use client content to train models.",
    ],
  ],
  [
    "Where the data lives and for how long",
    [
      "Data lives in a PostgreSQL database (Supabase) and files in private storage accessed through short-lived signed URLs.",
      "Client portals have an expiry date and can be switched off by the agency at any time.",
      "When a request is archived or the account is closed, content is deleted within a maximum of 90 days, unless a legal obligation requires otherwise.",
    ],
  ],
  [
    "People's rights",
    [
      "Anyone can request access, rectification, erasure, portability or object to the processing of their data.",
      "For content sent to an agency, the request must be made to the agency; Lockcopy helps the agency fulfil it.",
      "For Lockcopy account data, write to privacy@lockcopy.com.",
      "You also have the right to complain to your data protection authority.",
    ],
  ],
  [
    "Security",
    [
      "Encrypted connections (TLS), row-level access rules in the database (RLS), random and revocable portal tokens, and private file storage.",
      "Administrative access is limited to what is strictly necessary to operate the service.",
    ],
  ],
];

function Privacidade() {
  return (
    <SiteShell>
    <div className="page-read page-y">
      <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Legal document</p>
      <h1 className="mt-3 text-title">Privacy policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: 21 November 2026</p>
      <div className="mt-10 space-y-10">
        {sections.map(([title, paras]) => (
          <section key={title}>
            <h2 className="font-display text-xl font-semibold">{title}</h2>
            {paras.map((p) => <p key={p.slice(0, 40)} className="mt-3 text-sm leading-relaxed text-muted-foreground">{p}</p>)}
          </section>
        ))}
      </div>
      <p className="mt-12 text-sm text-muted-foreground">
        See also: <Link to="/terms" className="underline hover:text-foreground">Terms of service</Link> · <Link to="/dpa" className="underline hover:text-foreground">Data processing agreement</Link>
      </p>
    </div>
    </SiteShell>
  );
}
