import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-chrome";
import { MigratorWorkbench } from "@/components/migrator-workbench";
import { ToolFeedback, useToolTracker } from "@/components/tool-feedback";

const PAGE_URL = "https://lockcopy.com/tools/webflow-to-framer";
const TITLE = "Free Webflow to Framer CMS migrator | Lockcopy";
const DESC = "Drop your Webflow collection exports and get a clean CSV for the Framer CMS: Webflow's own columns removed, rich text cleaned, dates fixed, every field kept. Free, no sign-up.";

export const Route = createFileRoute("/tools/webflow-to-framer")({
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
        name: "Webflow to Framer CMS migrator",
        description: DESC,
        url: PAGE_URL,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@type": "Organization", name: "Lockcopy", url: "https://lockcopy.com" },
      }),
    }],
  }),
  component: WebflowToFramerTool,
});

const link = "font-medium text-foreground underline underline-offset-4";

function WebflowToFramerTool() {
  const track = useToolTracker("webflow-to-framer");
  return (
    <SiteShell>
      <div className="page page-y">
        <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Free tools</p>
        <h1 className="mt-3 max-w-3xl text-title">Webflow to Framer CMS migrator</h1>
        <p className="mt-4 max-w-2xl text-body text-ink-soft">
          Drop the CSV exports of your Webflow collections and get one clean file per collection for the Framer CMS, with
          every field kept. Free, no sign-up, and the files never leave your browser.
        </p>

        <MigratorWorkbench source="webflow" />
        <ToolFeedback tool="webflow-to-framer" prompt="Did a collection come out wrong, or is something missing? Tell the founder." />

        <section className="mt-16 max-w-3xl space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">What changes in the file</h2>
          <p>
            A Webflow export carries columns only Webflow uses: Collection ID, Locale ID, Item ID, Archived, Draft, Created On
            and Updated On. They are removed, so they do not become fields in Framer. Published On stays, because many blogs show
            it as the post date. Every field you created stays, in its original order.
          </p>
          <p>
            Rich text loses Webflow's empty spacer paragraphs, element IDs, classes and inline styles, and keeps headings,
            paragraphs, lists, links, quotes, tables and images. Dates are rewritten from Webflow's long format to the standard
            one a CMS import reads. Slug moves to the first column and Name becomes Title, the names Framer gives its own
            fields. If the collection already has a Title field, Name keeps its name. Slugs are not changed, so old addresses still match.
          </p>
          <p>
            Only live items are exported. Drafts and archived items are counted and left out, and on a translated site each
            file holds one language. Webflow does not name the languages in its export, so the one with the most items comes
            first and you can switch to another.
          </p>

          <h2 className="pt-6 text-section text-foreground">Import into Framer</h2>
          <p>
            Open the CMS in Framer, create or open the collection, choose Import and upload the Framer CSV. Check the field
            types Framer suggests before you confirm: formatted text for the cleaned rich text, date for dates, image for image
            links and toggle for true or false. Import one collection at a time, starting with the ones others point to, such
            as authors and categories.
          </p>

          <h2 className="pt-6 text-section text-foreground">References, images and videos</h2>
          <p>
            Reference fields arrive as the slug of the linked item, the way Webflow exports them, and several values share one
            cell. They import as text; link them to the other collection in Framer afterwards. Image fields hold links to
            Webflow's file servers, so check that the images are in Framer before you cancel the Webflow plan. Videos embedded in
            rich text become plain links.
          </p>

          <h2 className="pt-6 text-section text-foreground">What it does not do</h2>
          <p>
            It moves CMS content only. Layouts, interactions, static pages, forms, Ecommerce products and redirects are not in
            a collection export, so they are not converted. Coming from WordPress? Use
            the <Link to="/tools/site-migrator" className={link}>WordPress to Webflow and Framer migrator</Link>. For the pages your
            client still has to write, set limits with the <Link to="/tools/copy-spec-generator" className={link}>copy spec generator</Link>.
          </p>
        </section>

        <div className="mt-16 max-w-3xl border-t border-foreground pt-8">
          <h2 className="text-title">The old content is moved. The new pages still need copy.</h2>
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
