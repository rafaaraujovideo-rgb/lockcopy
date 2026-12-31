import { SiteShell } from "@/components/site-chrome";
import { HScroll } from "@/components/h-scroll";
import { createFileRoute, Link } from "@tanstack/react-router";
import { money, useCurrency, type Currency } from "@/lib/currency";

import { Card } from "@/components/ui-bits";
import { HeroStage } from "@/components/hero-stage";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { PLANS } from "@/lib/store";

export const Route = createFileRoute("/compare/content-snare")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Content Snare alternative for Webflow & Framer agencies — Lockcopy" },
      { name: "description", content: "Content Snare alternative for Webflow and Framer designers: enforced character limits, WebP images, direct Webflow CMS publishing, from $19/month." },
      { property: "og:title", content: "Content Snare alternative for Webflow & Framer agencies — Lockcopy" },
      { property: "og:description", content: "Content Snare alternative for Webflow and Framer designers: enforced character limits, WebP images, direct Webflow CMS publishing, from $19/month." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://lockcopy.com/compare/content-snare" },
      { property: "og:image", content: "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png" },
      { name: "twitter:image", content: "https://lockcopy.com/__l5e/assets-v1/f34de8e1-53db-4fe4-b79f-315644e44562/lockcopy-share.png" },
    ],
    links: [{ rel: "canonical", href: "https://lockcopy.com/compare/content-snare" }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org", "@type": "Article",
      headline: "Content Snare alternative for Webflow & Framer agencies",
      description: "Content Snare alternative for Webflow and Framer designers: enforced character limits, WebP images, direct Webflow CMS publishing, from $19/month.",
      mainEntityOfPage: "https://lockcopy.com/compare/content-snare",
      author: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
      publisher: { "@type": "Organization", name: "Lockcopy" },
      datePublished: "2026-11-23", dateModified: "2026-12-12",
    }) }],
  }),
  component: Comparar,
});

const rows = (c: Currency): [string, string, string][] => [
  ["Entry price", `Solo ${money(PLANS.solo.month, c)}/month, Agency ${money(PLANS.agency.month, c)}/month, 14-day trial`, "Basic $35/month billed yearly or $42 monthly, for 20 active requests and 2 users"],
  ["Character limits", "Per-field counter and over-limit warning; saving and sending require text within the limit", "Not documented in its public help center"],
  ["Images", "Converted to WebP (max 2048px) in the client's browser", "Not documented in its public help center"],
  ["Client portal", "Direct link, no account, with deadline and reminders", "Also account-free, with unlimited reminders"],
  ["Send to Webflow", "Creates CMS drafts directly via the Webflow API, or CSV", "Generic exports; Webflow via integration"],
  ["Export to Framer", "JSON ready to paste into Framer", "Not a focus of the product"],
  ["Organized ZIP", "Files grouped by page and field", "File download per request"],
  ["Field-by-field approval", "Approve or request a change with a note, field by field", "Approval per section/field"],
  ["Team size", "New product, focused on small web agencies", "Established product, more general features"],
];

function Comparar() {
  const currency = useCurrency();
  return (
    <SiteShell>
    <div className="page-article page-y">
      <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Comparisons</p>
      <h1 className="mt-3 text-title">A Content Snare alternative for Webflow and Framer agencies</h1>
      <p className="mt-2 text-xs text-muted-foreground">Published <time dateTime="2026-11-23">November 23, 2026</time> · Updated <time dateTime="2026-12-12">December 12, 2026</time></p>
      <p className="mt-4 max-w-2xl text-body text-ink-soft">
        Content Snare is a reference in client content collection. Lockcopy was born smaller and more focused:
        agencies and freelancers who build sites in Webflow or Framer and want content to arrive already in import format.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button asChild><Link to="/login" search={{ mode: "signup" }}>Start your free trial <ArrowRight /></Link></Button>
        <Button asChild variant="outline"><Link to="/demo">Try the client demo</Link></Button>
      </div>
      <div className="mt-10"><HeroStage /></div>

      <Card className="mt-10 overflow-hidden p-0">
        <HScroll hint="Swipe the table to compare →" left={false}>
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="sticky left-0 z-10 bg-card p-4 font-medium text-muted-foreground shadow-[inset_-1px_0_0_0_var(--border)]"></th>
              <th className="p-4 font-semibold">Lockcopy</th>
              <th className="p-4 font-semibold">Content Snare</th>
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
          If your workflow ends in Webflow or Framer, Lockcopy saves the reformatting step: approved content goes straight into Webflow CMS as
          drafts and the JSON is ready for Framer, with files organized by page in a ZIP.
        </p>
        <h2 className="text-section text-foreground">When Content Snare may make more sense</h2>
        <p>
          If you need a more mature product, with more generic integrations, more client languages and a larger support
          team, Content Snare is a solid, proven choice.
        </p>
        <h2 className="text-section text-foreground">Free resources</h2>
        <p>
          See what sets it apart: <Link to="/content-approval-software" className="font-medium text-foreground underline underline-offset-4">content approval software for website copy</Link>. Read <Link to="/guides/collect-website-content" className="font-medium text-foreground underline underline-offset-4">how to collect website content from clients</Link>,
          start from the <Link to="/templates/$slug" params={{ slug: "web-design-intake-form" }} className="font-medium text-foreground underline underline-offset-4">web design intake form</Link>,
          or <Link to="/demo" className="font-medium text-foreground underline underline-offset-4">try the client portal demo</Link>.
        </p>
        <p className="text-xs">Comparison based on public information available in December 2026 (Content Snare help center, plans and limits); confirm current prices and features on the respective sites.</p>
      </section>

      <div className="mt-16 border-t border-foreground pt-8">
        <h2 className="text-title">Try it with no commitment</h2>
        <p className="mt-2 text-sm text-muted-foreground">14-day trial. Nothing is charged during the trial.</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button asChild><Link to="/login" search={{ mode: "signup" }}>Start the trial <ArrowRight /></Link></Button>
          <Button asChild variant="outline"><Link to="/demo">Try the client demo</Link></Button>
        </div>
      </div>
    </div>
    </SiteShell>
  );
}
