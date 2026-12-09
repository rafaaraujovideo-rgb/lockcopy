import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { SiteShell } from "@/components/site-chrome";
import { Card } from "@/components/ui-bits";
import { findSeoTemplate, SEO_TEMPLATES, type SeoTemplate } from "@/lib/seo-templates";

export const Route = createFileRoute("/templates_/$slug")({
  staticData: { sitemap: true },
  loader: ({ params }) => {
    const t = findSeoTemplate(params.slug);
    if (!t) throw notFound();
    return t;
  },
  head: ({ params, loaderData }) => {
    const url = `https://lockcopy.com/templates/${params.slug}`;
    if (!loaderData) return { meta: [{ title: "Template not found — Lockcopy" }, { name: "robots", content: "noindex" }] };
    return {
      meta: [
        { title: loaderData.title },
        { name: "description", content: loaderData.description },
        { property: "og:title", content: loaderData.title },
        { property: "og:description", content: loaderData.description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Templates", item: "https://lockcopy.com/templates" },
            { "@type": "ListItem", position: 2, name: loaderData.keyword, item: url },
          ],
        }),
      }],
    };
  },
  notFoundComponent: () => (
    <SiteShell><div className="page-read page-y"><h1 className="text-title">Template not found</h1>
      <Link to="/templates" className="mt-4 inline-block text-sm underline">See all templates</Link></div></SiteShell>
  ),
  component: TemplatePage,
});

function TemplatePage() {
  const t = Route.useLoaderData();
  const pages = [...new Set(t.fields.map((f) => f.page))];
  const others = SEO_TEMPLATES.filter((x) => x.slug !== t.slug);
  return (
    <SiteShell>
      <div className="page-article page-y">
        <p className="text-sm text-muted-foreground">
          <Link to="/templates" className="hover:text-foreground">Templates</Link> · Free
        </p>
        <h1 className="mt-3 text-title">{t.keyword}</h1>
        <p className="mt-4 max-w-2xl text-body text-ink-soft">{t.intro}</p>

        {t.summary && (
          <Card className="mt-8 p-6">
            <h2 className="text-section">The short answer</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.summary}</p>
          </Card>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <CopyChecklist t={t} />
          <Link to="/demo" search={{ template: t.slug }} className="btn-primary rounded-md px-4 py-2 text-sm font-medium">Try this template as your client</Link>
        </div>

        <div className="mt-10 space-y-6">
          {pages.map((p) => (
            <Card key={p} className="p-0">
              <h2 className="border-b border-border px-5 py-3 font-display text-base font-semibold">{p}</h2>
              <ul className="divide-y divide-border">
                {t.fields.filter((f) => f.page === p).map((f) => (
                  <li key={f.label} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-baseline sm:justify-between">
                    <div>
                      <p className="text-sm font-medium">{f.label}</p>
                      <p className="text-xs text-muted-foreground">{f.note}</p>
                      {f.example && <p className="mt-1 text-xs text-ink-soft"><span className="font-medium">Sample answer:</span> {f.example}</p>}
                    </div>
                    <p className="shrink-0 font-mono text-xs text-muted-foreground">
                      {f.type}{f.limit ? ` · max ${f.limit} chars` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>

        <section className="mt-12 space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">How to use it</h2>
          <ul className="list-disc space-y-2 pl-5">{t.tips.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>

        {t.mistakes && t.mistakes.length > 0 && (
          <section className="mt-12 space-y-3 text-sm leading-relaxed text-muted-foreground">
            <h2 className="text-section text-foreground">Common mistakes to avoid</h2>
            <ul className="list-disc space-y-2 pl-5">{t.mistakes.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        )}

        {t.guidance?.map((section) => (
          <section key={section.heading} className="mt-12 max-w-3xl space-y-3 text-sm leading-relaxed text-muted-foreground">
            <h2 className="text-section text-foreground">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}

        {t.slug === "web-design-intake-form" && (
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            Ready to collect the page copy? Use the{" "}
            <Link to="/templates/$slug" params={{ slug: "website-content-questionnaire" }} className="font-medium text-foreground underline underline-offset-4">
              website content questionnaire
            </Link>{" "}
            after agreeing the sitemap.
          </p>
        )}

        <div className="mt-16 border-t border-foreground pt-8">
          <h2 className="text-title">Send this as a link, with the limits enforced</h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            In Lockcopy the client fills it without an account, cannot go over the character limits, and photos arrive as WebP.
            You approve field by field and send it to Webflow CMS. 14-day trial.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/demo" search={{ template: t.slug }} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">
              Try it in the live demo
            </Link>
            <Link to="/login" search={{ mode: "signup" }} className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">
              Start free trial
            </Link>
          </div>
        </div>

        <section className="mt-12 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">Related reading</h2>
          <ul className="mt-3 space-y-2">
            <li><Link to="/guides/collect-website-content" className="font-medium text-foreground underline underline-offset-4">How to collect website content from clients</Link></li>
            {(t.related ?? []).map((slug) => SEO_TEMPLATES.find((x) => x.slug === slug)).filter((x): x is SeoTemplate => !!x).map((r) => (
              <li key={r.slug}><Link to="/templates/$slug" params={{ slug: r.slug }} className="font-medium text-foreground underline underline-offset-4">{r.keyword}</Link></li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-section">Other templates</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {others.map((o) => (
              <li key={o.slug}><Link to="/templates/$slug" params={{ slug: o.slug }} className="underline-offset-4 hover:underline">{o.keyword}</Link></li>
            ))}
          </ul>
        </section>
      </div>
    </SiteShell>
  );
}

function checklistText(t: SeoTemplate) {
  const pages = [...new Set(t.fields.map((f) => f.page))];
  return [t.keyword, "", ...pages.flatMap((p) => [
    p,
    ...t.fields.filter((f) => f.page === p).map((f) => `- ${f.label} (${f.type}${f.limit ? `, max ${f.limit} chars` : ""}): ${f.note}`),
    "",
  ])].join("\n").trim();
}

function CopyChecklist({ t }: { t: SeoTemplate }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      className="btn-quiet rounded-md px-4 py-2 text-sm font-medium"
      onClick={() => {
        navigator.clipboard.writeText(checklistText(t)).then(
          () => setState("copied"),
          () => setState("failed"),
        );
      }}
    >
      <span aria-live="polite">{state === "copied" ? "Checklist copied" : state === "failed" ? "Copy failed, select the text instead" : "Copy checklist"}</span>
    </button>
  );
}
