import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-chrome";
import { MigratorWorkbench } from "@/components/migrator-workbench";
import { ToolFeedback, useToolTracker } from "@/components/tool-feedback";

const PAGE_URL = "https://lockcopy.com/tools/site-migrator";
const TITLE = "Free WordPress to Webflow and Framer CMS migrator | Lockcopy";
const DESC = "Drop a WordPress export file and get every published post as clean HTML in a CSV ready for the Webflow or Framer CMS. Free, no sign-up, runs in your browser.";

export const Route = createFileRoute("/tools/site-migrator")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "WordPress to Webflow and Framer CMS migrator",
        description: DESC,
        url: PAGE_URL,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
      }),
    }],
  }),
  component: SiteMigratorTool,
});

const link = "font-medium text-foreground underline underline-offset-4";

function SiteMigratorTool() {
  const track = useToolTracker("site-migrator");
  return (
    <SiteShell>
      <div className="page page-y">
        <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Free tools</p>
        <h1 className="mt-3 max-w-3xl text-title">WordPress to Webflow and Framer CMS migrator</h1>
        <p className="mt-4 max-w-2xl text-body text-ink-soft">
          Drop the export file from the old WordPress site and get every published post as clean HTML, in a CSV you can import
          into the Webflow or Framer CMS. Free, no sign-up, and the file never leaves your browser.
        </p>

        <MigratorWorkbench source="wordpress" />
        <ToolFeedback tool="site-migrator" prompt="Did an export come out wrong, or is something missing? Tell the founder." />

        <section className="mt-16 max-w-3xl space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">What gets cleaned</h2>
          <p>
            Old posts carry years of page-builder leftovers. The migrator removes Elementor, Divi and WPBakery wrappers and
            shortcodes, inline styles, classes, font tags, scripts and empty paragraphs. Code samples are left as they are. Headings, paragraphs, lists, links,
            quotes, tables and images stay, so the new site's own styles apply to every post.
          </p>
          <p>
            Posts, pages and custom types such as projects or team members are converted one type at a time, each into its
            own file. Only published items are exported; drafts, scheduled, pending, private, password-protected and trashed items are counted and
            left out. Items that share a slug get a number added, so one never overwrites another on import. A summary written
            in WordPress is kept whole; without one, the first 160 characters of the text are used. Embedded videos become plain links, because a CMS import does not
            accept embeds inside rich text.
          </p>

          <h2 className="pt-6 text-section text-foreground">Import into Webflow</h2>
          <p>
            Open the CMS collection, choose Import and upload the Webflow CSV. Map Name, Slug, Post Body, Post Summary, Main
            Image and Published Date to the collection's fields. Webflow fetches each main image from its link and stores a copy.
            Category and Tags arrive as text, so map them to plain text fields or set up the references afterwards. Pages
            import as items of a CMS collection, not as static Webflow pages.
          </p>

          <h2 className="pt-6 text-section text-foreground">Import into Framer</h2>
          <p>
            Open the CMS collection, choose Import and upload the Framer CSV. Slug identifies each item, Content goes to a
            formatted text field and Date to a date field. The JSON download holds the same posts for scripts and plugins.
          </p>

          <h2 className="pt-6 text-section text-foreground">Keep the old addresses working</h2>
          <p>
            Old links break when a post moves from, say, /2024/03/post-name to /blog/post-name. Type the new folder under the
            converted posts and download the redirects file. In Webflow, import it under Site settings, Publishing, 301
            redirects. That import replaces the redirects already on the site, so export those first. In Framer, import it with
            Framer's own Redirect Sync plugin. Both need a paid plan for redirects.
          </p>

          <h2 className="pt-6 text-section text-foreground">Moving from Webflow instead</h2>
          <p>
            The same tool reads Webflow collection exports. Drop the .csv files here, or open
            the <Link to="/tools/webflow-to-framer" className={link}>Webflow to Framer CMS migrator</Link> for the steps.
          </p>

          <h2 className="pt-6 text-section text-foreground">What it does not do</h2>
          <p>
            It reads export files only, not a live address, so it works on sites behind a firewall or a login. It does
            not move or compress the images themselves and it does not rewrite the copy. For the pages your client still has to
            write, set limits with the <Link to="/tools/copy-spec-generator" className={link}>copy spec generator</Link> or
            read <Link to="/guides/collect-website-content" className={link}>how to collect website content from clients</Link>.
          </p>
        </section>

        <div className="mt-16 max-w-3xl border-t border-foreground pt-8">
          <h2 className="text-title">The old posts are moved. The new pages still need copy.</h2>
          <p className="mt-2 text-sm text-muted-foreground">In Lockcopy, clients write each text inside its limit and you approve it text by text, then export it for Webflow or Framer. 14-day trial, no card.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/login" search={{ mode: "signup" }} onClick={() => track("trial_clicked")} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">Start the trial</Link>
            <Link to="/demo" onClick={() => track("demo_clicked")} className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
