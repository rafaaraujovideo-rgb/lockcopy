import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Check, Copy, Search } from "lucide-react";
import { siFramer, siWebflow, siWordpress } from "simple-icons";
import { SiteShell } from "@/components/site-chrome";
import { download } from "@/components/ui-bits";
import {
  MAX_EXPORT_BYTES, SAMPLE_EXPORT, contentTypes, convert, parseWxr, previewDocument, slugify, specFromPosts, toFramerCsv, toJson, toWebflowCsv,
  type ContentType, type MigratedPost, type ParsedExport, type PreviewTheme,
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
const LIST_LIMIT = 200;
const CODE_LIMIT = 20000;
const VIEWS = [["preview", "Preview"], ["clean", "Clean HTML"], ["original", "Original"]] as const;
type View = (typeof VIEWS)[number][0];

const Logo = ({ path, className = "h-4 w-4" }: { path: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={`${className} shrink-0 fill-current`} aria-hidden><path d={path} /></svg>
);

/** The page's own colours, so the isolated preview matches the brand without a second palette. */
function readTheme(): PreviewTheme {
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(name).trim();
  return { text: token("--foreground"), soft: token("--muted-foreground"), line: token("--border"), fill: token("--muted"), page: token("--card") };
}

function SiteMigratorTool() {
  const [parsed, setParsed] = useState<ParsedExport>();
  const [types, setTypes] = useState<ContentType[]>([]);
  const [type, setType] = useState("post");
  const [source, setSource] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("");
  const [view, setView] = useState<View>("preview");
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState("");
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  // Only runs after a file was read in the browser, so the cleaner's DOM work never reaches the server.
  const result = useMemo(() => (parsed ? convert(parsed, type) : undefined), [parsed, type]);
  const theme = useMemo(() => (result ? readTheme() : undefined), [result]);

  const load = (xml: string, name: string) => {
    try {
      const next = parseWxr(xml);
      const found = contentTypes(next.items);
      const first = found[0];
      if (!first) {
        setParsed(undefined);
        setError('This export has no published content. In WordPress, export "All content" and try again.');
        return;
      }
      setError("");
      setSource(name);
      setTypes(found);
      setType(first.type);
      setQuery("");
      setPicked("");
      setSaved("");
      setView("preview");
      setParsed(next);
    } catch (e) {
      setParsed(undefined);
      setError(e instanceof Error ? e.message : "This file could not be read. Export it again from WordPress and retry.");
    }
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_EXPORT_BYTES) {
      setError(`This file is ${Math.round(file.size / 1024 / 1024)} MB and the limit is ${MAX_EXPORT_BYTES / 1024 / 1024} MB. In WordPress, export posts by date range and convert each file.`);
      return;
    }
    setBusy(true);
    try {
      load(await file.text(), file.name);
    } catch {
      setError("This file could not be opened. Check that it finished downloading and try again.");
    } finally {
      setBusy(false);
    }
  };

  const drop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setDragging(false);
    void readFile(e.dataTransfer.files[0]);
  };
  const dragProps = {
    onDragOver: (e: DragEvent<HTMLElement>) => { e.preventDefault(); setDragging(true); },
    onDragLeave: () => setDragging(false),
    onDrop: drop,
  };
  const fileInput = (
    <input type="file" accept=".xml,text/xml,application/xml" className="sr-only" aria-label="WordPress export file" onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = ""; }} />
  );

  const posts = result?.posts ?? [];
  const q = query.trim().toLowerCase();
  const matches = q ? posts.filter((p) => `${p.title} ${p.slug} ${p.categories.join(" ")}`.toLowerCase().includes(q)) : posts;
  const shown = matches.slice(0, LIST_LIMIT);
  const current: MigratedPost | undefined = matches.find((p) => p.slug === picked) ?? matches[0];
  const active = types.find((t) => t.type === type);
  const noun = type === "post" ? ["post", "posts"] as const : type === "page" ? ["page", "pages"] as const : ["item", "items"] as const;
  const removed = result && result.rawChars > 0 ? Math.round((1 - result.cleanChars / result.rawChars) * 100) : 0;
  const base = [slugify(result?.site ?? "") || "site", type === "post" ? "" : slugify(type)].filter(Boolean).join("-");

  const pick = (slug: string) => { setPicked(slug); setCopied(false); };
  const switchType = (next: string) => { setType(next); setQuery(""); setPicked(""); setSaved(""); setCopied(false); };
  const save = (name: string, content: string, mime: string) => { download(name, content, mime); setSaved(name); };
  const copyHtml = async () => {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(current.body);
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Copying was blocked by the browser. Open the Clean HTML view and copy it from there.");
    }
  };
  // Arrow keys move through the list like a mail client, so a long export can be checked without the mouse.
  const listKeys = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const i = shown.findIndex((p) => p.slug === current?.slug);
    const next = shown[i + (e.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    e.preventDefault();
    pick(next.slug);
    e.currentTarget.querySelectorAll("button")[shown.indexOf(next)]?.focus();
  };

  const code = view === "original" ? current?.source ?? "" : current?.body ?? "";

  return (
    <SiteShell>
      <div className="page page-y">
        <p className="spec-label"><Link to="/" className="text-foreground hover:text-seal">Lockcopy</Link><span aria-hidden className="text-border">/</span>Free tools</p>
        <h1 className="mt-3 max-w-3xl text-title">WordPress to Webflow and Framer CMS migrator</h1>
        <p className="mt-4 max-w-2xl text-body text-ink-soft">
          Drop the export file from the old WordPress site and get every published post as clean HTML, in a CSV you can import
          into the Webflow or Framer CMS. Free, no sign-up, and the file never leaves your browser.
        </p>

        {error && <p role="alert" className="mt-8 max-w-3xl rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
        <p role="status" className="sr-only">{result ? `${plural(posts.length, noun[0], noun[1])} ready to download.` : ""}</p>

        {!result && (
          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
            <div className="min-w-0">
              <div className="bezel rounded-xl p-1.5">
                <label
                  {...dragProps}
                  className={`block cursor-pointer rounded-lg border border-dashed bg-card px-6 py-12 text-center transition-[border-color,background-color,box-shadow] duration-300 focus-within:border-foreground/50 motion-reduce:transition-none ${dragging ? "border-foreground/60 bg-secondary shadow-field" : "border-input hover:border-foreground/35"}`}
                >
                  <span className={`mx-auto grid h-11 w-11 place-items-center rounded-lg bg-card text-ink-soft shadow-quiet transition-transform duration-300 motion-reduce:transition-none ${dragging ? "-translate-y-1" : ""}`}>
                    <Logo path={siWordpress.path} className="h-5 w-5" />
                  </span>
                  <span className="mt-4 block text-base font-semibold">{busy ? "Reading the file" : dragging ? "Release to convert" : "Drop the WordPress export here"}</span>
                  <span className="mt-1 block text-meta">.xml file from Tools, Export. Up to {MAX_EXPORT_BYTES / 1024 / 1024} MB, read in your browser only.</span>
                  <span className="btn-quiet mt-5 inline-block rounded-md px-3.5 py-2 text-sm font-medium">Choose file</span>
                  {fileInput}
                </label>
              </div>
              <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <p className="min-w-0 text-meta">No export at hand? See the result with a made-up studio site.</p>
                <button type="button" onClick={() => load(SAMPLE_EXPORT, "Sample export")} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">Use a sample export</button>
              </div>
            </div>

            <aside aria-label="How to get the export file" className="min-w-0 text-sm leading-relaxed text-muted-foreground">
              <h2 className="text-sm font-semibold text-foreground">How to get the export file</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5">
                <li>In the WordPress admin, open <span className="font-medium text-foreground">Tools</span>, then <span className="font-medium text-foreground">Export</span>.</li>
                <li>Choose <span className="font-medium text-foreground">All content</span>. It carries posts, pages, custom types and the featured images.</li>
                <li>Download the file and drop it here.</li>
              </ol>
              <p className="mt-3">No admin access? Ask the client for this one file. It takes them a minute and needs no plugin.</p>
            </aside>
          </div>
        )}

        {result && (
          <section aria-label="Converted content" {...dragProps} className={`surface-sheet animate-lc-in mt-10 overflow-hidden rounded-xl transition-shadow duration-300 motion-reduce:transition-none ${dragging ? "ring-2 ring-foreground/40" : ""}`}>
            <div className="window-chrome grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-5 py-3">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold">{result.site || "Converted content"}</h2>
                <p className="truncate text-meta">{source}</p>
              </div>
              <label className="btn-quiet shrink-0 cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium focus-within:ring-2 focus-within:ring-ring">
                Convert another file{fileInput}
              </label>
            </div>

            <dl className="grid grid-cols-3 divide-x divide-border border-b border-border">
              <div className="min-w-0 px-4 py-4 sm:px-5"><dt className="text-meta">{active?.label ?? "Items"}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{num(posts.length)}</dd></div>
              <div className="min-w-0 px-4 py-4 sm:px-5"><dt className="text-meta">Images found</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{num(result.imageCount)}</dd></div>
              <div className="min-w-0 px-4 py-4 sm:px-5"><dt className="text-meta">Markup removed</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{removed > 0 ? `${removed}%` : "None"}</dd></div>
            </dl>

            <div className="grid gap-3 border-b border-border px-5 py-3 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
              {types.length > 1 && (
                <div role="group" aria-label="Content type" className="segmented flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-md p-0.5 text-sm">
                  {types.map((t) => (
                    <button key={t.type} type="button" aria-pressed={t.type === type} onClick={() => switchType(t.type)}
                      className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-2.5 py-1 transition-colors duration-200 motion-reduce:transition-none ${t.type === type ? "tab-active font-medium text-foreground" : "text-ink-soft hover:text-foreground"}`}>
                      {t.label}<span className="font-mono text-xs tabular-nums text-muted-foreground">{num(t.count)}</span>
                    </button>
                  ))}
                </div>
              )}
              <label className="relative block min-w-0 md:col-start-2 md:justify-self-end md:w-72">
                <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPicked(""); }} placeholder="Search title, slug or category" aria-label={`Search ${noun[1]}`}
                  className="w-full rounded-md border border-input bg-card py-2 pl-9 pr-3 text-base shadow-field outline-hidden transition-shadow focus:border-ring focus:ring-4 focus:ring-ring/15 sm:text-sm" />
              </label>
            </div>

            <div className="grid lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:divide-x lg:divide-border">
              <div className="min-w-0 border-b border-border lg:border-b-0">
                {shown.length === 0 ? (
                  <p className="px-5 py-8 text-sm text-muted-foreground">Nothing matches "{query.trim()}". Try part of a title or a category.</p>
                ) : (
                  <ul aria-label={`Converted ${noun[1]}`} onKeyDown={listKeys} className="max-h-64 divide-y divide-border overflow-y-auto lg:max-h-128">
                    {shown.map((p) => {
                      const on = p.slug === current?.slug;
                      return (
                        <li key={p.slug}>
                          <button type="button" aria-current={on ? "true" : undefined} onClick={() => pick(p.slug)}
                            className={`block w-full px-5 py-3 text-left transition-colors duration-200 motion-reduce:transition-none ${on ? "cell-lead shadow-[inset_2px_0_0_var(--primary)]" : "hover:bg-secondary"}`}>
                            <span className={`block truncate text-sm ${on ? "font-semibold" : "font-medium"}`}>{p.title}</span>
                            <span className="mt-0.5 block truncate text-meta tabular-nums">{day(p.date)} · {plural(p.textLength, "character", "characters")}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {(matches.length > LIST_LIMIT || q !== "" || result.skipped.unpublished > 0) && (
                  <p className="border-t border-border px-5 py-2.5 text-meta">
                    {matches.length > LIST_LIMIT ? `Showing the first ${LIST_LIMIT} of ${num(matches.length)}. Search to narrow the list; the download holds them all. ` : q !== "" ? `${plural(matches.length, "match", "matches")} of ${num(posts.length)}. ` : ""}
                    {result.skipped.unpublished > 0 ? `Left out: ${plural(result.skipped.unpublished, "unpublished item", "unpublished items")}.` : ""}
                  </p>
                )}
              </div>

              {current && (
                <div className="min-w-0">
                  <div className="px-5 pt-4">
                    <h3 className="text-section text-balance">{current.title}</h3>
                    <p className="mt-1 truncate text-meta">/{current.slug}{current.categories.length > 0 ? ` · ${current.categories.join(", ")}` : ""}{current.author ? ` · ${current.author}` : ""}</p>
                    <p className="mt-1 truncate text-meta">{current.image ? `Main image: ${current.image.split("/").pop() ?? current.image}` : "No main image"}</p>
                  </div>
                  <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-y border-border px-5 py-2.5">
                    <div role="group" aria-label="View" className="segmented flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-md p-0.5 text-sm">
                      {VIEWS.map(([id, label]) => (
                        <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
                          className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 transition-colors duration-200 motion-reduce:transition-none ${view === id ? "tab-active font-medium text-foreground" : "text-ink-soft hover:text-foreground"}`}>{label}</button>
                      ))}
                    </div>
                    <button type="button" onClick={() => void copyHtml()} className="btn-quiet inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium sm:px-3">
                      {copied ? <Check aria-hidden className="h-4 w-4 text-seal" /> : <Copy aria-hidden className="h-4 w-4" />}<span className="sr-only sm:not-sr-only">{copied ? "Copied" : "Copy HTML"}</span>
                    </button>
                  </div>
                  <div className="h-96 lg:h-104">
                    {view === "preview" && theme ? (
                      // No sandbox permissions: the cleaned markup is shown, but nothing in it can run or reach this page.
                      <iframe key={current.slug} title={`Preview of ${current.title}`} sandbox="" srcDoc={previewDocument(current, theme)} className="h-full w-full bg-card" />
                    ) : (
                      <pre tabIndex={0} aria-label={view === "original" ? "Markup as exported" : "Markup after cleaning"}
                        className={`h-full overflow-auto whitespace-pre-wrap break-all px-5 py-4 font-mono text-xs leading-relaxed ${view === "original" ? "bg-muted/40 text-muted-foreground" : "text-foreground"}`}>
                        {code.length > CODE_LIMIT ? `${code.slice(0, CODE_LIMIT)}\n\n(Long item: the first ${num(CODE_LIMIT)} characters are shown. The download holds all of it.)` : code}
                      </pre>
                    )}
                  </div>
                  <p className="border-t border-border px-5 py-2.5 font-mono text-xs tabular-nums text-muted-foreground">
                    {num(current.source.length)} → {num(current.body.length)} characters of markup
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-border bg-muted/30 px-5 py-4">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => save(`${base}-webflow.csv`, toWebflowCsv(posts), "text/csv;charset=utf-8")} className="btn-primary inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium"><Logo path={siWebflow.path} />Download Webflow CSV</button>
                  <button type="button" onClick={() => save(`${base}-framer.csv`, toFramerCsv(posts), "text/csv;charset=utf-8")} className="btn-quiet inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium"><Logo path={siFramer.path} />Download Framer CSV</button>
                  <button type="button" onClick={() => save(`${base}.json`, toJson(result.site, posts), "application/json")} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium">Download JSON</button>
                </div>
                <p className="min-w-0 text-meta sm:text-right">
                  {saved ? <span className="inline-flex max-w-full items-center gap-1.5 text-foreground"><Check aria-hidden className="h-4 w-4 shrink-0 text-seal" /><span className="truncate">Saved {saved}</span></span> : `All ${plural(posts.length, noun[0], noun[1])} in every file`}
                </p>
              </div>
              <p className="text-meta">
                Image columns hold links to the old site, so keep it online until the import has finished.
                {" "}The old content sets the lengths the new layout must hold:{" "}
                <Link to="/demo" search={{ spec: specFromPosts(posts) }} className={link}>try those limits as your client</Link>.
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
            Posts, pages and custom types such as projects or team members are converted one type at a time, each into its
            own file. Only published items are exported; drafts are counted and left out. Items that share a slug get a number
            added, so one never overwrites another on import. Embedded videos become plain links, because a CMS import does not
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
