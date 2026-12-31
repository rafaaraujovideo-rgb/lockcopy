import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Check, Copy, Search } from "lucide-react";
import { siFramer, siWebflow, siWordpress } from "simple-icons";
import { download, inputClass } from "@/components/ui-bits";
import { FeedbackDialog, useToolTracker } from "@/components/tool-feedback";
import { IMPORT_TARGETS, type ImportTarget } from "@/lib/tool-insights";
import {
  MAX_EXPORT_BYTES, SAMPLE_EXPORT, SAMPLE_WEBFLOW, SAMPLE_WEBFLOW_NAME,
  basePath, contentTypes, convert, convertWebflow, parseWebflowCsv, parseWxr, previewDocument, redirectsFor, slugify, specFromPosts,
  toFramerCsv, toJson, toTableCsv, toRedirectsCsv, toTableJson, toWebflowCsv, webflowLocales, webflowTypes,
  type ContentType, type MigratedPost, type Migration, type ParsedExport, type PreviewTheme, type WebflowFile,
} from "@/lib/site-migrator";

export type MigratorSource = "wordpress" | "webflow";
type Loaded = { kind: "wordpress"; data: ParsedExport } | { kind: "webflow"; files: WebflowFile[] };
type Input = { name: string; text: string };

const num = (n: number) => n.toLocaleString("en-US");
const plural = (n: number, one: string, many: string) => `${num(n)} ${n === 1 ? one : many}`;
const day = (iso: string) => (iso ? iso.slice(0, 10) : "No date");
const link = "font-medium text-foreground underline underline-offset-4";
const strong = "font-medium text-foreground";
const LIST_LIMIT = 200;
const SLUG_LIMIT = 100;
const CODE_LIMIT = 20000;
const MAX_FILES = 30;
const MB = MAX_EXPORT_BYTES / 1024 / 1024;
const VIEWS = [["preview", "Preview"], ["clean", "Clean HTML"], ["original", "Original"]] as const;
type View = (typeof VIEWS)[number][0];

const COPY = {
  wordpress: {
    logo: siWordpress.path,
    drop: "Drop the WordPress export here",
    hint: `.xml file from Tools, Export. Up to ${MB} MB, read in your browser only.`,
    sample: "No export at hand? See the result with a made-up studio site.",
  },
  webflow: {
    logo: siWebflow.path,
    drop: "Drop the Webflow collection exports here",
    hint: `.csv files from the CMS Export button, one per collection. Up to ${MB} MB each, read in your browser only.`,
    sample: "No export at hand? See the result with a made-up studio blog.",
  },
} as const;

const Logo = ({ path, className = "h-4 w-4" }: { path: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={`${className} shrink-0 fill-current`} aria-hidden><path d={path} /></svg>
);

/** The page's own colours, so the isolated preview matches the brand without a second palette. */
function readTheme(): PreviewTheme {
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(name).trim();
  return { text: token("--foreground"), soft: token("--muted-foreground"), line: token("--border"), fill: token("--muted"), page: token("--card") };
}

const defaultFolder = (type: string) => (type === "post" ? "/blog" : `/${slugify(type)}`);
const tableName = (m: Migration) => [slugify(m.site), slugify(m.collection ?? "")].filter(Boolean).join("-") || "collection";

/** Items in the small file people import first. */
const TEST_ITEMS = 3;
const FRAMER_ONLY: readonly ImportTarget[] = ["Framer"];

/** Upload, inspection and downloads for both sources. The page around it sets which one the copy speaks about. */
export function MigratorWorkbench({ source }: { source: MigratorSource }) {
  const [loaded, setLoaded] = useState<Loaded>();
  const [types, setTypes] = useState<ContentType[]>([]);
  const [type, setType] = useState("post");
  const [fileNote, setFileNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("");
  const [view, setView] = useState<View>("preview");
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState("");
  const [locale, setLocale] = useState("");
  const [folder, setFolder] = useState("/blog");
  const [zipping, setZipping] = useState(false);
  const [reporting, setReporting] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const copy = COPY[source];
  const tool = source === "webflow" ? "webflow-to-framer" : "site-migrator";
  const track = useToolTracker(tool);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  // Only runs after a file was read in the browser, so the cleaner's DOM work never reaches the server.
  const result = useMemo(() => {
    if (!loaded) return undefined;
    if (loaded.kind === "wordpress") return convert(loaded.data, type);
    const file = loaded.files.find((f) => f.name === type) ?? loaded.files[0];
    return file ? convertWebflow(file, locale) : undefined;
  }, [loaded, type, locale]);
  const locales = useMemo(() => (loaded?.kind === "webflow" ? webflowLocales(loaded.files) : []), [loaded]);
  const theme = useMemo(() => (result ? readTheme() : undefined), [result]);

  const fail = (message: string) => { setLoaded(undefined); setError(message); track("file_error"); };
  const show = (next: Loaded, found: ContentType[], note: string) => {
    const first = found[0];
    if (!first) return;
    setError("");
    setFileNote(note);
    setTypes(found);
    setType(first.type);
    setFolder(defaultFolder(first.type));
    setLocale(next.kind === "webflow" ? webflowLocales(next.files)[0]?.id ?? "" : "");
    setQuery("");
    setPicked("");
    setSaved("");
    setView("preview");
    setLoaded(next);
  };

  const load = (inputs: Input[], sample = false) => {
    const csvs = inputs.filter((f) => /\.csv$/i.test(f.name));
    try {
      if (csvs.length === 0) {
        const only = inputs[0];
        if (!only) return;
        if (inputs.length > 1) { fail("Convert one WordPress export at a time."); return; }
        const data = parseWxr(only.text);
        const found = contentTypes(data.items);
        if (found.length === 0) { fail('This export has no public content. Drafts, private and password-protected items are left out. In WordPress, export "All content" and try again.'); return; }
        track(sample ? "sample_loaded" : "file_loaded");
        show({ kind: "wordpress", data }, found, only.name);
        return;
      }
      if (csvs.length < inputs.length) { fail("Drop one WordPress .xml export, or Webflow .csv files only, not both together."); return; }
      const files: WebflowFile[] = [];
      for (const f of csvs) {
        if (files.some((x) => x.name === f.name)) continue;
        try {
          files.push(parseWebflowCsv(f.text, f.name));
        } catch (e) {
          fail(`${csvs.length > 1 ? `${f.name}: ` : ""}${e instanceof Error ? e.message : "This file could not be read."}`);
          return;
        }
      }
      const found = webflowTypes(files, webflowLocales(files)[0]?.id);
      if (found.length === 0) { fail("These collections have no published items. Drafts and archived items are left out."); return; }
      track(sample ? "sample_loaded" : "file_loaded");
      show({ kind: "webflow", files }, found, files.length === 1 ? files[0]?.name ?? "" : `${files.length} Webflow collection files`);
    } catch (e) {
      fail(e instanceof Error ? e.message : "This file could not be read. Export it again and retry.");
    }
  };

  const readFiles = async (list: FileList | null | undefined) => {
    const files = Array.from(list ?? []);
    if (files.length === 0) return;
    const big = files.find((f) => f.size > MAX_EXPORT_BYTES);
    if (big) {
      setError(`${big.name} is ${Math.round(big.size / 1024 / 1024)} MB and the limit is ${MB} MB. Export a smaller part, such as posts by date range, and convert each file.`);
      track("file_error");
      return;
    }
    if (files.length > MAX_FILES) { setError(`Drop up to ${MAX_FILES} files at a time.`); track("file_error"); return; }
    setBusy(true);
    try {
      load(await Promise.all(files.map(async (f) => ({ name: f.name, text: await f.text() }))));
    } catch {
      setError("This file could not be opened. Check that it finished downloading and try again.");
      track("file_error");
    } finally {
      setBusy(false);
    }
  };

  const dragProps = {
    onDragOver: (e: DragEvent<HTMLElement>) => { e.preventDefault(); setDragging(true); },
    onDragLeave: () => setDragging(false),
    onDrop: (e: DragEvent<HTMLElement>) => { e.preventDefault(); setDragging(false); void readFiles(e.dataTransfer.files); },
  };
  const fileInput = (
    <input type="file" multiple accept=".xml,.csv,text/xml,application/xml,text/csv" className="sr-only" aria-label="Export file" onChange={(e) => { void readFiles(e.target.files); e.target.value = ""; }} />
  );

  const posts = result?.posts ?? [];
  const table = result?.table;
  const q = query.trim().toLowerCase();
  const matches = q ? posts.filter((p) => `${p.title} ${p.slug} ${p.categories.join(" ")}`.toLowerCase().includes(q)) : posts;
  const shown = matches.slice(0, LIST_LIMIT);
  const current: MigratedPost | undefined = matches.find((p) => p.slug === picked) ?? matches[0];
  const active = types.find((t) => t.type === type);
  const noun = table || (type !== "post" && type !== "page") ? ["item", "items"] as const : type === "post" ? ["post", "posts"] as const : ["page", "pages"] as const;
  const removed = result && result.rawChars > 0 ? Math.round((1 - result.cleanChars / result.rawChars) * 100) : 0;
  const base = table
    ? result ? tableName(result) : ""
    : [slugify(result?.site ?? "") || "site", type === "post" ? "" : slugify(type)].filter(Boolean).join("-");
  const unpublished = result?.skipped.unpublished ?? 0;
  const moved = table ? [] : redirectsFor(posts, folder);
  const unusual = moved.filter((r) => /[^\w\-./~]/.test(r.from)).length;
  const newSlugs = posts.filter((p) => p.slugChanged);
  const incomplete = posts.filter((p) => p.lost && p.lost.images + p.lost.links > 0);
  const lostParts = (images: number, links: number) => [images > 0 ? plural(images, "image", "images") : "", links > 0 ? plural(links, "link", "links") : ""].filter(Boolean).join(" and ");
  const lostTotal = lostParts(incomplete.reduce((n, p) => n + (p.lost?.images ?? 0), 0), incomplete.reduce((n, p) => n + (p.lost?.links ?? 0), 0));
  const locked = result?.skipped.locked ?? 0;
  const leftOut = [
    unpublished > 0 ? (table ? plural(unpublished, "draft or archived item", "draft or archived items") : plural(unpublished, "unpublished item", "unpublished items")) : "",
    locked > 0 ? plural(locked, "password-protected item", "password-protected items") : "",
  ].filter(Boolean).join(" and ");

  const pick = (slug: string) => { setPicked(slug); setCopied(false); };
  const switchType = (next: string) => { setType(next); setFolder(defaultFolder(next)); setQuery(""); setPicked(""); setSaved(""); setCopied(false); };
  const switchLocale = (next: string) => {
    if (loaded?.kind !== "webflow") return;
    const found = webflowTypes(loaded.files, next);
    setLocale(next);
    setTypes(found);
    switchType(found.some((t) => t.type === type) ? type : found[0]?.type ?? type);
  };
  const saveAll = async () => {
    if (loaded?.kind !== "webflow" || zipping) return;
    setZipping(true);
    // Large collections hold the page while they convert, so the browser gets a moment to show the new label first.
    const paint = () => new Promise((done) => setTimeout(done, 30));
    try {
      const { zipSync, strToU8 } = await import("fflate");
      const files: Record<string, Uint8Array> = {};
      for (const t of types) {
        const file = loaded.files.find((f) => f.name === t.type);
        if (!file) continue;
        await paint();
        const m = convertWebflow(file, locale);
        if (!m.table) continue;
        const name = tableName(m);
        let path = `${name}-framer.csv`;
        for (let i = 2; path in files; i++) path = `${name}-${i}-framer.csv`;
        files[path] = strToU8(toTableCsv(m.table));
      }
      save(`${slugify(result?.site ?? "") || "webflow"}-framer-collections.zip`, new Uint8Array(zipSync(files)), "application/zip");
    } catch {
      setError("The ZIP could not be made. Download each collection on its own instead.");
    } finally {
      setZipping(false);
    }
  };
  const save = (name: string, content: BlobPart, mime: string) => { download(name, content, mime); setSaved(name); track("exported"); };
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
    <>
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
                  <Logo path={copy.logo} className="h-5 w-5" />
                </span>
                <span className="mt-4 block text-base font-semibold">{busy ? "Reading the file" : dragging ? "Release to convert" : copy.drop}</span>
                <span className="mt-1 block text-meta">{copy.hint}</span>
                <span className="btn-quiet mt-5 inline-block rounded-md px-3.5 py-2 text-sm font-medium">{source === "webflow" ? "Choose files" : "Choose file"}</span>
                {fileInput}
              </label>
            </div>
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <p className="min-w-0 text-meta">{copy.sample}</p>
              <button type="button" onClick={() => load([source === "webflow" ? { name: SAMPLE_WEBFLOW_NAME, text: SAMPLE_WEBFLOW } : { name: "Sample export", text: SAMPLE_EXPORT }], true)} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">Use a sample export</button>
            </div>
          </div>

          {source === "wordpress" ? (
            <aside aria-label="How to get the export file" className="min-w-0 text-sm leading-relaxed text-muted-foreground">
              <h2 className="text-sm font-semibold text-foreground">How to get the export file</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5">
                <li>In the WordPress admin, open <span className={strong}>Tools</span>, then <span className={strong}>Export</span>.</li>
                <li>Choose <span className={strong}>All content</span>. It carries posts, pages, custom types and the featured images.</li>
                <li>Download the file and drop it here.</li>
              </ol>
              <p className="mt-3">No admin access? Ask the client for this one file. It takes them a minute and needs no plugin.</p>
            </aside>
          ) : (
            <aside aria-label="How to get the export files" className="min-w-0 text-sm leading-relaxed text-muted-foreground">
              <h2 className="text-sm font-semibold text-foreground">How to get the export files</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5">
                <li>In Webflow, open the <span className={strong}>CMS</span> panel and pick a collection.</li>
                <li>Choose <span className={strong}>Export</span>. Webflow downloads one .csv file with every item.</li>
                <li>Repeat for each collection, then drop all the files here together.</li>
              </ol>
              <p className="mt-3">Keep the file names Webflow gives them. The collection name is read from the file name.</p>
            </aside>
          )}
        </div>
      )}

      {result && (
        <section aria-label="Converted content" {...dragProps} className={`surface-sheet animate-lc-in mt-10 overflow-hidden rounded-xl transition-shadow duration-300 motion-reduce:transition-none ${dragging ? "ring-2 ring-foreground/40" : ""}`}>
          <div className="window-chrome grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-5 py-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">{result.site || result.collection || "Converted content"}</h2>
              <p className="truncate text-meta">{fileNote}</p>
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
              <div role="group" aria-label={table ? "Collection" : "Content type"} className="segmented flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-md p-0.5 text-sm">
                {types.map((t) => (
                  <button key={t.type} type="button" aria-pressed={t.type === type} onClick={() => switchType(t.type)}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-2.5 py-1 transition-colors duration-200 motion-reduce:transition-none ${t.type === type ? "tab-active font-medium text-foreground" : "text-ink-soft hover:text-foreground"}`}>
                    {t.label}<span className="font-mono text-xs tabular-nums text-muted-foreground">{num(t.count)}</span>
                  </button>
                ))}
              </div>
            )}
            {locales.length > 1 && (
              <div className="grid min-w-0 gap-1.5 md:col-span-2 md:row-start-2">
                <div role="group" aria-label="Language" className="segmented flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-md p-0.5 text-sm">
                  {locales.map((l, i) => (
                    <button key={l.id} type="button" aria-pressed={l.id === locale} onClick={() => switchLocale(l.id)}
                      className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 transition-colors duration-200 motion-reduce:transition-none ${l.id === locale ? "tab-active font-medium text-foreground" : "text-ink-soft hover:text-foreground"}`}>Language {i + 1}</button>
                  ))}
                </div>
                <p className="text-meta">Webflow does not name the languages in its export. Check the titles below to see which one you have.</p>
              </div>
            )}
            <label className="relative block min-w-0 md:col-start-2 md:justify-self-end md:w-72">
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPicked(""); }} placeholder={table ? "Search name or slug" : "Search title, slug or category"} aria-label={`Search ${noun[1]}`}
                className="w-full rounded-md border border-input bg-card py-2 pl-9 pr-3 text-base shadow-field outline-hidden transition-shadow focus:border-ring focus:ring-4 focus:ring-ring/15 sm:text-sm" />
            </label>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:divide-x lg:divide-border">
            <div className="min-w-0 border-b border-border lg:border-b-0">
              {shown.length === 0 ? (
                <p className="px-5 py-8 text-sm text-muted-foreground">Nothing matches "{query.trim()}". Try part of a {table ? "name or a slug" : "title or a category"}.</p>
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
              {(matches.length > LIST_LIMIT || q !== "" || leftOut !== "") && (
                <p className="border-t border-border px-5 py-2.5 text-meta">
                  {matches.length > LIST_LIMIT ? `Showing the first ${LIST_LIMIT} of ${num(matches.length)}. Search to narrow the list; the download holds them all. ` : q !== "" ? `${plural(matches.length, "match", "matches")} of ${num(posts.length)}. ` : ""}
                  {leftOut ? `Left out: ${leftOut}.` : ""}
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
                  <button type="button" disabled={current.body === ""} onClick={() => void copyHtml()} className="btn-quiet inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium disabled:opacity-50 sm:px-3">
                    {copied ? <Check aria-hidden className="h-4 w-4 text-seal" /> : <Copy aria-hidden className="h-4 w-4" />}<span className="sr-only sm:not-sr-only">{copied ? "Copied" : "Copy HTML"}</span>
                  </button>
                </div>
                <div className="h-96 lg:h-104">
                  {view === "preview" && theme ? (
                    // No sandbox permissions: the cleaned markup is shown, but nothing in it can run or reach this page.
                    <iframe key={`${type}/${current.slug}`} title={`Preview of ${current.title}`} sandbox="" srcDoc={previewDocument(current, theme)} className="h-full w-full bg-card" />
                  ) : code === "" ? (
                    <p className="px-5 py-4 text-sm text-muted-foreground">This item has no formatted text. Its fields are listed in the Preview.</p>
                  ) : (
                    <pre tabIndex={0} aria-label={view === "original" ? "Markup as exported" : "Markup after cleaning"}
                      className={`h-full overflow-auto whitespace-pre-wrap break-all px-5 py-4 font-mono text-xs leading-relaxed ${view === "original" ? "bg-muted/40 text-muted-foreground" : "text-foreground"}`}>
                      {code.length > CODE_LIMIT ? `${code.slice(0, CODE_LIMIT)}\n\n(Long item: the first ${num(CODE_LIMIT)} characters are shown. The download holds all of it.)` : code}
                    </pre>
                  )}
                </div>
                <p className="border-t border-border px-5 py-2.5 font-mono text-xs tabular-nums text-muted-foreground">
                  {current.source === "" && current.fields ? `${plural(current.fields.length, "field", "fields")}, no formatted text` : `${num(current.source.length)} → ${num(current.body.length)} characters of markup`}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-border bg-muted/30 px-5 py-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="flex flex-wrap gap-2">
                {table ? (
                  <>
                    <button type="button" onClick={() => save(`${base}-framer.csv`, toTableCsv(table), "text/csv;charset=utf-8")} className="btn-primary inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium"><Logo path={siFramer.path} />Download Framer CSV</button>
                    <button type="button" onClick={() => save(`${base}.json`, toTableJson(result.collection ?? "", table), "application/json")} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium">Download JSON</button>
                    {types.length > 1 && <button type="button" disabled={zipping} onClick={() => void saveAll()} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50">{zipping ? "Preparing the ZIP" : `Download all ${types.length} collections`}</button>}
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => save(`${base}-webflow.csv`, toWebflowCsv(posts), "text/csv;charset=utf-8")} className="btn-primary inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium"><Logo path={siWebflow.path} />Download Webflow CSV</button>
                    <button type="button" onClick={() => save(`${base}-framer.csv`, toFramerCsv(posts), "text/csv;charset=utf-8")} className="btn-quiet inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium"><Logo path={siFramer.path} />Download Framer CSV</button>
                    <button type="button" onClick={() => save(`${base}.json`, toJson(result.site, posts), "application/json")} className="btn-quiet rounded-md px-4 py-2 text-sm font-medium">Download JSON</button>
                  </>
                )}
              </div>
              <p className="min-w-0 text-meta sm:text-right">
                {saved ? <span className="inline-flex max-w-full items-center gap-1.5 text-foreground"><Check aria-hidden className="h-4 w-4 shrink-0 text-seal" /><span className="truncate">Saved {saved}</span></span> : table ? `All ${plural(posts.length, noun[0], noun[1])} and ${plural(table.columns.length, "field", "fields")}` : `All ${plural(posts.length, noun[0], noun[1])} in every file`}
              </p>
            </div>
            <div className="grid gap-3 border-t border-border pt-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <p className="text-sm font-medium">{posts.length > TEST_ITEMS ? `Import ${TEST_ITEMS} ${noun[1]} first` : "Check the import"}</p>
                <p className="mt-1 text-meta">
                  {posts.length > TEST_ITEMS ? "Check the text, images and dates, delete them, then import the full file." : "Look at the text, images and dates before you publish."}
                  {" "}Something wrong?{" "}
                  <button type="button" onClick={() => setReporting(true)} className={link}>Report an import problem</button>
                </p>
              </div>
              {posts.length > TEST_ITEMS && (
                <div className="flex flex-wrap gap-2">
                  {table ? (
                    <button type="button" onClick={() => save(`${base}-framer-test.csv`, toTableCsv({ ...table, rows: table.rows.slice(0, TEST_ITEMS) }), "text/csv;charset=utf-8")} className="btn-quiet rounded-md px-3 py-2 text-sm font-medium">Framer test file</button>
                  ) : (
                    <>
                      <button type="button" onClick={() => save(`${base}-webflow-test.csv`, toWebflowCsv(posts.slice(0, TEST_ITEMS)), "text/csv;charset=utf-8")} className="btn-quiet rounded-md px-3 py-2 text-sm font-medium">Webflow test file</button>
                      <button type="button" onClick={() => save(`${base}-framer-test.csv`, toFramerCsv(posts.slice(0, TEST_ITEMS)), "text/csv;charset=utf-8")} className="btn-quiet rounded-md px-3 py-2 text-sm font-medium">Framer test file</button>
                    </>
                  )}
                </div>
              )}
              <FeedbackDialog tool={tool} open={reporting} setOpen={setReporting} targets={source === "webflow" ? FRAMER_ONLY : IMPORT_TARGETS} />
            </div>
            <div className="space-y-2 border-t border-border pt-3" aria-label="Next steps">
              <h3 className="text-sm font-medium">Where to import the CSV</h3>
              {!table && <p className="text-meta"><span className={strong}>Webflow:</span> CMS → open your collection → Import. Match Post Body to rich text, Main Image to image, and Published Date to date.</p>}
              <p className="text-meta"><span className={strong}>Framer:</span> CMS → create or open a collection → Import. Check the suggested field types before confirming: formatted text, image and date.</p>
              {!table && types.length > 1 && <p className="text-meta">This download contains {active?.label ?? type} only. Choose each other content type above and download it separately.</p>}
              {table && <p className="text-meta">Import linked collections such as authors first. Reference fields arrive as text; connect them in Framer afterwards.</p>}
              <p className="text-meta">Keep the old site online until you have checked the imported images.</p>
            </div>
            <details className="border-t border-border pt-3">
              <summary className="w-fit cursor-pointer text-sm font-medium">Review images, links and {table ? "fields" : "redirects"}{incomplete.length > 0 ? ` · ${lostTotal} missing` : ""}{newSlugs.length > 0 ? ` · ${newSlugs.length} changed slugs` : ""}{result.relativeImages ? ` · ${result.relativeImages} images need a domain` : ""}{result.siteLinks?.count ? ` · ${result.siteLinks.count} internal links to check` : ""}</summary>
              <div className="mt-3 space-y-3">
            {!table && posts.some((p) => p.oldPath) && (
              <div className="grid gap-3 border-y border-border py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                <div className="min-w-0">
                  <label htmlFor="new-folder" className="block text-sm font-medium">New folder for these {noun[1]}</label>
                  <input id="new-folder" type="text" value={folder} maxLength={120} onChange={(e) => { setFolder(e.target.value); setSaved(""); }} placeholder="/blog" className={inputClass + " mt-1.5 max-w-xs"} />
                  <p className="mt-1.5 break-words text-meta">
                    {moved[0] ? `${plural(moved.length, "old address changes", "old addresses change")}, for example ${moved[0].from} to ${moved[0].to}.` : `No address changes with ${basePath(folder) || "/"}, so no redirects are needed.`}
                    {unusual > 0 ? ` Check ${plural(unusual, "old address", "old addresses")} with special characters before you import.` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={moved.length === 0} onClick={() => save(`${base}-redirects-webflow.csv`, toRedirectsCsv(moved, "webflow"), "text/csv;charset=utf-8")} className="btn-quiet rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50">Webflow redirects</button>
                  <button type="button" disabled={moved.length === 0} onClick={() => save(`${base}-redirects-framer.csv`, toRedirectsCsv(moved, "framer"), "text/csv;charset=utf-8")} className="btn-quiet rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50">Framer redirects</button>
                </div>
              </div>
            )}
            {!table && newSlugs.length > 0 && (
              <details className="text-meta">
                <summary className="w-fit cursor-pointer font-medium text-foreground">{plural(newSlugs.length, "slug is", "slugs are")} different from the old site</summary>
                <ul aria-label="Changed slugs" className="mt-2 max-h-48 divide-y divide-border overflow-y-auto border-y border-border">
                  {newSlugs.slice(0, SLUG_LIMIT).map((p) => <li key={p.slug} className="break-words py-2"><span className="text-foreground">{p.title}</span>: {p.oldSlug} is now {p.slug}</li>)}
                </ul>
                <p className="mt-2">Accents and symbols are removed, and a repeated slug gets a number.{newSlugs.length > SLUG_LIMIT ? ` The first ${SLUG_LIMIT} are shown.` : ""}</p>
              </details>
            )}
            {incomplete.length > 0 && (
              <details className="text-meta">
                <summary className="w-fit cursor-pointer font-medium text-foreground">Not in the file: {lostTotal} without a usable address</summary>
                <ul aria-label="Items with missing images or links" className="mt-2 max-h-48 divide-y divide-border overflow-y-auto border-y border-border">
                  {incomplete.slice(0, SLUG_LIMIT).map((p) => <li key={p.slug} className="break-words py-2"><span className="text-foreground">{p.title}</span>: {lostParts(p.lost?.images ?? 0, p.lost?.links ?? 0)}</li>)}
                </ul>
                <p className="mt-2">The export gives no full web address for these. Add the images again after the import; the text of each link is kept.{incomplete.length > SLUG_LIMIT ? ` The first ${SLUG_LIMIT} are shown.` : ""}</p>
              </details>
            )}
            <p className="break-words text-meta">
              {table ? (
                <>
                  {result.dropped && result.dropped.length > 0 ? `Left out of the file: ${result.dropped.join(", ")}. ` : ""}
                  {result.otherLocales ? `${plural(result.otherLocales, "translated item was", "translated items were")} left out; the file holds the chosen language. ` : ""}
                  {result.relativeImages ? `${plural(result.relativeImages, "image in the text has", "images in the text have")} no domain in the address: kept in the file, but to be added again in Framer. ` : ""}
                  {result.siteLinks && result.siteLinks.count > 0 ? `${plural(result.siteLinks.count, "link in the text points", "links in the text point")} to a page on the same site, such as ${result.siteLinks.example}. Keep those addresses in Framer, or update the links. ` : ""}
                  Image fields hold links to Webflow's file servers, so keep the Webflow site until the images are in Framer.
                </>
              ) : (
                <>
                  {result.siteLinks && result.siteLinks.count > 0 ? `${plural(result.siteLinks.count, "link in the text points", "links in the text point")} to the old site, such as ${result.siteLinks.example}. If the domain stays the same, redirects cover the pages that move. Update links to files, and every link if the domain changes. ` : ""}
                  Images are links to the old site, so keep it online until the import has finished.
                </>
              )}
            </p>
              </div>
            </details>
            <p className="text-meta">The old content sets the lengths the new layout must hold:{" "}
              <Link to="/demo" search={{ spec: specFromPosts(posts) }} onClick={() => track("demo_clicked")} className={link}>try those limits as your client</Link>.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
