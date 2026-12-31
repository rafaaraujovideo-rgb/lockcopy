import { SiteShell } from "@/components/site-chrome";
import { HScroll } from "@/components/h-scroll";
import { createFileRoute, Link } from "@tanstack/react-router";
import { money, useCurrency, type Currency } from "@/lib/currency";

import { Card } from "@/components/ui-bits";
import { PLANS } from "@/lib/store";

export const Route = createFileRoute("/compare/brieflasso")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "BriefLasso alternative for Webflow & Framer agencies — Lockcopy" },
      { name: "description", content: "BriefLasso alternative for Webflow and Framer designers: enforced character limits, WebP images, direct Webflow CMS publishing, from $19/month." },
      { property: "og:title", content: "BriefLasso alternative for Webflow & Framer agencies — Lockcopy" },
      { property: "og:description", content: "BriefLasso alternative for Webflow and Framer designers: enforced character limits, WebP images, direct Webflow CMS publishing, from $19/month." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://lockcopy.com/compare/brieflasso" },
      { property: "og:image", content: "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png" },
      { name: "twitter:image", content: "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png" },
    ],
    links: [{ rel: "canonical", href: "https://lockcopy.com/compare/brieflasso" }],
  }),
  component: Comparar,
});

const rows = (c: Currency): [string, string, string][] => [
  ["Entry price", `Solo ${money(PLANS.solo.month, c)}/month, Agency ${money(PLANS.agency.month, c)}/month, 14-day trial`, "From US$15/month"],
  ["Client portal", "Private link, no account, autosaves as they type", "Private link, no account"],
  ["Reminders", "3 days before the deadline, on the day and 2 days after", "Day 3, 7 and 14"],
  ["Character limits", "Per-field counter and over-limit warning; saving and sending require text within the limit", "Not confirmed in our review"],
  ["Images", "Converted to WebP (max 2048px) in the client's browser", "Not confirmed in our review"],
  ["Logins and passwords", "Not a feature: Lockcopy collects content, not credentials", "Encrypted secure-note field"],
  ["Field-by-field approval", "Approve or request a change with a note, field by field", "Not confirmed in our review"],
  ["Export", "Webflow CMS drafts or CSV, Framer JSON, ZIP by page and field", "Not confirmed in our review"],
];

function Comparar() {
  const currency = useCurrency();
  return (
    <SiteShell>
    <div className="page-article page-y">
      <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Comparisons</p>
      <h1 className="mt-3 text-title">Lockcopy vs BriefLasso: two ways to collect website content from clients</h1>
      <p className="mt-4 max-w-2xl text-body text-ink-soft">
        Both tools send your client one link to a checklist, with no account. BriefLasso focuses on chasing everything a project needs,
        logins included. Lockcopy focuses on content that fits your layout and goes straight into Webflow or Framer.
      </p>

      <Card className="mt-10 overflow-hidden p-0">
        <HScroll hint="Swipe the table to compare →" left={false}>
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="sticky left-0 z-10 bg-card p-4 font-medium text-muted-foreground shadow-[inset_-1px_0_0_0_var(--border)]"></th>
              <th className="p-4 font-semibold">Lockcopy</th>
              <th className="p-4 font-semibold">BriefLasso</th>
            </tr>
          </thead>
          <tbody>
            {rows(currency).map(([k, a, b]) => (
              <tr key={k} className="border-b border-border last:border-0">
                <td className="sticky left-0 z-10 bg-card p-4 font-medium shadow-[inset_-1px_0_0_0_var(--border)]">{k}</td>
                <td className="p-4 text-muted-foreground">{a}</td>
                <td className="p-4 text-muted-foreground">{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </HScroll>
      </Card>

      <section className="mt-12 space-y-4 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-section text-foreground">When to choose Lockcopy</h2>
        <p>
          If your designs have tight text areas and you build in Webflow or Framer, Lockcopy keeps every answer inside its limit,
          lets you approve field by field and exports in the format your site builder imports.
        </p>
        <h2 className="text-section text-foreground">When BriefLasso may make more sense</h2>
        <p>
          If you mainly need to collect logos, files and client logins in one place at the lowest price, BriefLasso is built for that.
        </p>
        <p className="text-xs">Comparison based on public information available in December 2026 (BriefLasso homepage); confirm current prices and features on the respective sites.</p>
      </section>

      <div className="mt-16 border-t border-foreground pt-8">
        <h2 className="text-title">Try it with no commitment</h2>
        <p className="mt-2 text-sm text-muted-foreground">14-day trial. Nothing is charged during the trial.</p>
        <Link to="/login" search={{ mode: "signup" }} className="btn-primary mt-5 inline-block rounded-md px-6 py-3 text-sm font-semibold">
          Start the trial
        </Link>
      </div>
    </div>
    </SiteShell>
  );
}
