import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type DragEvent } from "react";
import { FileUp } from "lucide-react";
import { SiteShell } from "@/components/site-chrome";
import { download } from "@/components/ui-bits";
import {
  MAX_EXPORT_BYTES, SAMPLE_EXPORT, migrate, slugify, specFromPosts, toFramerCsv, toJson, toWebflowCsv, type Migration,
} from "@/lib/site-migrator";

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

const num = (n: number) => n.toLocaleString("en-US");
const plural = (n: number, one: string, many: string) => `${num(n)} ${n === 1 ? one : many}`;
const day = (iso: string) => (iso ? iso.slice(0, 10) : "No date");
const link = "font-medium text-foreground underline underline-offset-4";

function SiteMigratorTool() {
  const [result, setResult] = useState<Migration>();
  const [source, setSource] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const load = (xml: string, name: string) => {
    try {
      const m = migrate(xml);
      if (m.posts.length === 0) {
        const left = [m.skipped.pages > 0 ? plural(m.skipped.pages, "page", "pages") : "", m.skipped.unpublished > 0 ? plural(m.skipped.unpublished, "unpublished post", "unpublished posts") : ""].filter(Boolean).join(" and ");
        setResult(undefined);
        setError(`This export has no published posts${left ? `, only ${left}` : ""}. In WordPress, export "Posts" or "All content" and try again.`);
        return;
      }
      setError("");
      setSource(name);
      setResult(m);
    } catch (e) {
      setResult(undefined);
      setError(e instanceof Error ? e.message : "This file could not be read. Export it again from WordPress and retry.");
    }
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_EXPORT_BYTES) {
      setResult(undefined);
      setError(`This file is ${Math.round(file.size / 1024 / 1024)} MB and the limit is ${MAX_EXPORT_BYTES / 1024 / 1024} MB. In WordPress, export posts by date range and convert each file.`);
      return;
    }
    setBusy(true);
    try {
      load(await file.text(), file.name);
    } catch {
      setResult(undefined);
      setError("This file could not be opened. Check that it finished downloading and try again.");
    } finally {
      setBusy(false);
    }
  };

  const drop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragging(false);
    void readFile(e.dataTransfer.files[0]);
  };

  const base = result ? slugify(result.site) || "posts" : "posts";
  const saved = result && result.rawChars > 0 ? Math.round((1 - result.cleanChars / result.rawChars) * 100) : 0;
  const leftOut = result ? [
    result.skipped.unpublished > 0 ? plural(result.skipped.unpublished, "unpublished post", "unpublished posts") : "",
    result.skipped.pages > 0 ? plural(result.skipped.pages, "page", "pages") : "",
  ].filter(Boolean).join(" and ") : "";

  return (
    <SiteShell>
      <div className="page page-y">
        <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Free tools</p>
        <h1 className="mt-3 max-w-3xl text-title">WordPress to Webflow and Framer CMS migrator</h1>
        <p className="mt-4 max-w-2xl text-body text-ink-soft">
          Drop the export file from the old WordPress site and get every published post as clean HTML, in a CSV you can import
          into the Webflow or Framer CMS. Free, no sign-up, and the file never leaves your browser.
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
          <div className="min-w-0">
            <label
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={drop}
              className={`block cursor-pointer rounded-lg border border-dashed bg-card px-6 py-10 text-center transition-colors duration-200 focus-within:border-foreground/40 motion-reduce:transition-none ${dragging ? "border-foreground/50 bg-muted" : "border-input hover:border-foreground/30"}`}
            >
              <FileUp aria-hidden className="mx-auto h-6 w-6 text-muted-foreground" />
              <span className="mt-3 block text-base font-semibold">{busy ? "Reading the file" : "Drop the WordPress export here"}</span>
              <span className="mt-1 block text-meta">or choose the .xml file, up to {MAX_EXPORT_BYTES / 1024 / 1024} MB</span>
              <input type="file" accept=".xml,text/xml,application/xml" className="sr-only" aria-label="WordPress export file" onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <p className="min-w-0 text-meta">No export at hand? See the result with a made-up studio blog.</p>
              <button type="button" onClick={() => load(SAMPLE_EXPORT, "Sample export")} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">Use a sample export</button>
            </div>
            {error && <p role="alert" className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
            <p role="status" className="sr-only">{result ? `${plural(result.posts.length, "post", "posts")} ready to download.` : ""}</p>
          </div>

          <aside aria-label="How to get the export file" className="min-w-0 text-sm leading-relaxed text-muted-foreground">
            <h2 className="text-sm font-semibold text-foreground">How to get the export file</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              <li>In the WordPress admin, open <span className="font-medium text-foreground">Tools</span>, then <span className="font-medium text-foreground">Export</span>.</li>
              <li>Choose <span className="font-medium text-foreground">Posts</span> or <span className="font-medium text-foreground">All content</span>. All content also carries the featured images.</li>
              <li>Download the file and drop it here.</li>
            </ol>
            <p className="mt-3">No admin access? Ask the client for this one file. It takes them a minute and needs no plugin.</p>
          </aside>
        </div>

        {result && (
          <section aria-label="Converted posts" className="surface-sheet mt-10 overflow-hidden rounded-xl">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-5 py-3">
              <h2 className="min-w-0 truncate text-sm font-semibold">{result.site || "Converted posts"}</h2>
              <span className="min-w-0 truncate text-meta">{source}</span>
            </div>

            <dl className="grid grid-cols-3 divide-x divide-border border-b border-border">
              <div className="min-w-0 px-5 py-4"><dt className="text-meta">Posts</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{num(result.posts.length)}</dd></div>
              <div className="min-w-0 px-5 py-4"><dt className="text-meta">Images found</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{num(result.imageCount)}</dd></div>
              <div className="min-w-0 px-5 py-4"><dt className="text-meta">Markup removed</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{saved > 0 ? `${saved}%` : "None"}</dd></div>
            </dl>

            <ul className="divide-y divide-border">
              {result.posts.slice(0, 3).map((p) => (
                <li key={p.slug} className="grid gap-1 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.title}</p>
                    <p className="truncate text-meta">/{p.slug}</p>
                  </div>
                  <p className="text-meta tabular-nums">{day(p.date)} · {plural(p.textLength, "character", "characters")} · {p.image ? "main image" : "no image"}</p>
                </li>
              ))}
            </ul>
            {(result.posts.length > 3 || leftOut) && (
              <p className="border-t border-border px-5 py-3 text-meta">
                {result.posts.length > 3 ? `Plus ${plural(result.posts.length - 3, "more post", "more posts")} in the download. ` : ""}
                {leftOut ? `Left out: ${leftOut}.` : ""}
              </p>
            )}

            {result.sample && (
              <div className="grid gap-px border-t border-border bg-border md:grid-cols-2">
                <div className="min-w-0 bg-card px-5 py-4">
                  <h3 className="text-meta font-medium">First post, as exported</h3>
                  <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-muted-foreground">{result.sample.before.slice(0, 700)}</pre>
                </div>
                <div className="min-w-0 bg-card px-5 py-4">
                  <h3 className="text-meta font-medium">After cleaning</h3>
                  <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-foreground">{result.sample.after.slice(0, 700)}</pre>
                </div>
              </div>
            )}

            <div className="space-y-3 border-t border-border bg-muted/30 px-5 py-4">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => download(`${base}-webflow.csv`, toWebflowCsv(result.posts), "text/csv;charset=utf-8")} className="btn-primary rounded-md px-4 py-2 text-sm font-medium">Download Webflow CSV</button>
                <button type="button" onClick={() => download(`${base}-framer.csv`, toFramerCsv(result.posts), "text/csv;charset=utf-8")} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium">Download Framer CSV</button>
                <button type="button" onClick={() => download(`${base}.json`, toJson(result.site, result.posts), "application/json")} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium">Download JSON</button>
              </div>
              <p className="text-meta">
                Image columns hold links to the old site, so keep it online until the import has finished.
                {" "}The old posts set the lengths the new blog layout must hold:{" "}
                <Link to="/demo" search={{ spec: specFromPosts(result.posts) }} className={link}>try those limits as your client</Link>.
              </p>
            </div>
          </section>
        )}

        <section className="mt-16 max-w-3xl space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-section text-foreground">What gets cleaned</h2>
          <p>
            Old posts carry years of page-builder leftovers. The migrator removes Elementor, Divi and WPBakery wrappers and
            shortcodes, inline styles, classes, font tags, scripts and empty paragraphs. Headings, paragraphs, lists, links,
            quotes, tables and images stay, so the new site's own styles apply to every post.
          </p>
          <p>
            Only published posts are exported. Drafts and pages are counted and left out. Posts that share a slug get a number
            added, so one never overwrites another on import. Embedded videos become plain links, because a CMS import does not
            accept embeds inside rich text.
          </p>

          <h2 className="pt-6 text-section text-foreground">Import into Webflow</h2>
          <p>
            Open the CMS collection, choose Import and upload the Webflow CSV. Map Name, Slug, Post Body, Post Summary, Main
            Image and Published Date to the collection's fields. Webflow fetches each main image from its link and stores a copy.
            Category and Tags arrive as text, so map them to plain text fields or set up the references afterwards.
          </p>

          <h2 className="pt-6 text-section text-foreground">Import into Framer</h2>
          <p>
            Open the CMS collection, choose Import and upload the Framer CSV. Slug identifies each item, Content goes to a
            formatted text field and Date to a date field. The JSON download holds the same posts for scripts and plugins.
          </p>

          <h2 className="pt-6 text-section text-foreground">What it does not do</h2>
          <p>
            It reads WordPress export files only, not a live address, so it works on sites behind a firewall or a login. It does
            not move or compress the images themselves and it does not rewrite the copy. For the pages your client still has to
            write, set limits with the <Link to="/tools/copy-spec-generator" className={link}>copy spec generator</Link> or
            read <Link to="/guides/collect-website-content" className={link}>how to collect website content from clients</Link>.
          </p>
        </section>

        <div className="mt-16 max-w-3xl border-t border-foreground pt-8">
          <h2 className="text-title">The old posts are moved. The new pages still need copy.</h2>
          <p className="mt-2 text-sm text-muted-foreground">In Lockcopy, clients write each text inside its limit and you approve it text by text, then export it for Webflow or Framer. 14-day trial, no card.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/login" search={{ mode: "signup" }} className="btn-primary inline-block rounded-md px-6 py-3 text-sm font-semibold">Start the trial</Link>
            <Link to="/demo" className="btn-quiet inline-block rounded-md px-6 py-3 text-sm font-semibold">Try the client demo</Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
