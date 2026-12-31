// Site migrator: reads a WordPress export file (WXR) or Webflow collection exports (CSV), cleans the
// markup and builds CMS import files. Runs in the browser only; nothing is uploaded or saved.

import { csvSafe } from "@/lib/exports";
import { clampLimit, type SpecSection } from "@/lib/copy-spec";

export const MAX_EXPORT_BYTES = 40 * 1024 * 1024;

export type RawItem = {
  id: string;
  type: string;
  status: string;
  title: string;
  slug: string;
  date: string;
  author: string;
  content: string;
  excerpt: string;
  categories: string[];
  tags: string[];
  thumbnailId: string;
  attachmentUrl: string;
  /** Address of the item on the old site. */
  link: string;
  /** True when visitors need a password to read it. WordPress still marks these as published. */
  locked: boolean;
};

export type MigratedPost = {
  title: string;
  slug: string;
  /** ISO 8601 in UTC, or "" when the export has no usable date. */
  date: string;
  summary: string;
  body: string;
  image: string;
  categories: string[];
  tags: string[];
  author: string;
  textLength: number;
  imageCount: number;
  /** The markup as it was in the export, for the before and after view. */
  source: string;
  /** The other fields of a Webflow item, as name and short value, for the preview. */
  fields?: [string, string][];
  /** Path on the old WordPress site, or "" when the export has no real address for it. */
  oldPath?: string;
  /** True when the new slug differs from the one the old site used. */
  slugChanged?: boolean;
  oldSlug?: string;
  /** Images and links in the text that had no address a new site could use, so they are not in the file. */
  lost?: { images: number; links: number };
};

export type ContentType = { type: string; label: string; count: number };
export type ParsedExport = { site: string; link: string; items: RawItem[] };

export type Migration = {
  site: string;
  /** The content type these items came from: "post", "page" or a custom type. */
  type: string;
  posts: MigratedPost[];
  skipped: { unpublished: number; pages: number; locked: number };
  rawChars: number;
  cleanChars: number;
  imageCount: number;
  /** Set for Webflow collections: the file to import, with every field the collection has. */
  table?: { columns: string[]; rows: string[][] };
  collection?: string;
  /** Columns left out of the file because only Webflow uses them. */
  dropped?: string[];
  otherLocales?: number;
  /** Rich text images whose address has no domain. They stay in the file, but an import cannot fetch them. */
  relativeImages?: number;
  /** Text links to the site being moved, which break when that page or the old site goes. */
  siteLinks?: { count: number; example: string };
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decodeXml(v: string): string {
  return v.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code.startsWith("#")) {
      const n = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

/** Text of an XML element. WordPress splits a literal "]]>" across two CDATA blocks. */
function value(raw: string): string {
  const t = raw.trim();
  if (!t.includes("<![CDATA[")) return decodeXml(t);
  return t.replace(/\]\]\]\]><!\[CDATA\[>/g, "\u0000").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/\u0000/g, "]]>");
}

function tag(block: string, name: string): string {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(block);
  return m?.[1] === undefined ? "" : value(m[1]);
}

function terms(block: string, domain: string): string[] {
  const out: string[] = [];
  for (const m of block.matchAll(/<category\s([^>]*)>([\s\S]*?)<\/category>/g)) {
    if (!new RegExp(`(?:^|\\s)domain\\s*=\\s*["']${domain}["']`).test(m[1] ?? "")) continue;
    const name = value(m[2] ?? "");
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}

/** Reads every item of a WordPress export without building an XML tree, so one stray character does not fail the file. */
export function parseWxr(xml: string): ParsedExport {
  if (!/<rss[\s>]/.test(xml) || !/<channel[\s>]/.test(xml)) {
    throw new Error("This file is not a WordPress export. In WordPress, open Tools, then Export, and download the .xml file.");
  }
  const head = xml.slice(0, xml.search(/<item[\s>]/) === -1 ? xml.length : xml.search(/<item[\s>]/));
  const items: RawItem[] = [];
  for (const m of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)) {
    const block = m[1] ?? "";
    let thumbnailId = "";
    for (const meta of block.matchAll(/<wp:postmeta>([\s\S]*?)<\/wp:postmeta>/g)) {
      if (tag(meta[1] ?? "", "wp:meta_key") === "_thumbnail_id") thumbnailId = tag(meta[1] ?? "", "wp:meta_value");
    }
    const gmt = tag(block, "wp:post_date_gmt");
    items.push({
      id: tag(block, "wp:post_id"),
      type: tag(block, "wp:post_type") || "post",
      status: tag(block, "wp:status") || "publish",
      title: tag(block, "title"),
      slug: tag(block, "wp:post_name"),
      date: /^[1-9]\d{3}-/.test(gmt) ? gmt : tag(block, "wp:post_date"),
      author: tag(block, "dc:creator"),
      content: tag(block, "content:encoded"),
      excerpt: tag(block, "excerpt:encoded"),
      categories: terms(block, "category"),
      tags: terms(block, "post_tag"),
      thumbnailId,
      attachmentUrl: tag(block, "wp:attachment_url"),
      link: tag(block, "link"),
      locked: tag(block, "wp:post_password") !== "",
    });
  }
  // Some exports leave the site address empty, and without one every address inside the site would be lost.
  const web = (v: string) => /^https?:\/\/[^/]/i.test(v);
  const link = [tag(head, "link"), tag(head, "wp:base_blog_url"), tag(head, "wp:base_site_url")].find(web)
    ?? /^https?:\/\/[^/?#]+/i.exec(items.find((it) => web(it.link))?.link ?? "")?.[0] ?? "";
  return { site: tag(head, "title"), link: link.replace(/\/+$/, ""), items };
}

export function slugify(v: string): string {
  return v.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 96);
}

/** WordPress stores accented and non-Latin slugs percent-encoded. */
function decodeSlug(v: string): string {
  try { return decodeURIComponent(v); } catch { return v; }
}

/** Path of a WordPress permalink. Preview addresses such as ?p=12 and the home page have none worth redirecting. */
function pathOf(link: string): string {
  if (!/^https?:\/\//i.test(link)) return "";
  try {
    const u = new URL(link);
    return u.search ? "" : u.pathname.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

function isoDate(v: string): string {
  const m = /^([1-9]\d{3})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(v);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}.000Z` : "";
}

/** Keeps web, mail and phone links; anything else (scripts, inline data) is dropped. */
export function safeUrl(v: string | null, base: string): string {
  const u = (v ?? "").trim();
  if (/^https?:\/\//i.test(u) || /^(mailto|tel):/i.test(u)) return u;
  if (u.startsWith("//")) return `https:${u}`;
  // The base comes from the file too, so it must be a web address before anything is joined to it.
  if (u.startsWith("/") && /^https?:\/\//i.test(base)) {
    // A leading slash means the top of the domain, even when WordPress itself lives in a folder such as /blog.
    try { return new URL(base).origin + u; } catch { return ""; }
  }
  return "";
}

const BUILDER_SHORTCODE = /^(vc|et_pb|fusion|av|fl|elementor|su|cs|tdc|mk|nectar)_|^(gallery|caption|embed|audio|video|playlist|more|contact-form-7|toc)$/;

const BLOCK_TAG = "<\\/?(?:p|div|section|article|h[1-6]|ul|ol|li|td|th|blockquote|figure|center)\\b[^>]*>|<br\\s*\\/?>";
const LINE_START = new RegExp(`(?:^|\\n|\\]|-->|${BLOCK_TAG})\\s*$`, "i");
const LINE_END = new RegExp(`^(?:\\s*$|[ \\t]*\\r?\\n|\\s*\\[|\\s*<!--|\\s*(?:${BLOCK_TAG}))`, "i");
const QUOTED_ATTR = /=\s*(?:["'\u2018-\u201d\u2033]|&quot;|&#8\d{3};)/;

/** WPBakery stores raw HTML blocks encoded, which would otherwise land in the post as a wall of letters. */
function decodeRawBlocks(html: string): string {
  return html.replace(/\[vc_raw_(html|js)\b[^\]]*\]([\s\S]*?)\[\/vc_raw_\1\]/gi, (_whole, kind: string, data: string) => {
    if (kind.toLowerCase() === "js") return "";
    try { return decodeURIComponent(atob(data.replace(/<[^>]*>|\s/g, ""))); } catch { return ""; }
  });
}

/** Removes page-builder and WordPress shortcodes, keeping the text between them. Code samples and plain brackets such as [sic] stay. */
export function stripShortcodes(html: string): string {
  // Splitting on a group keeps the code blocks in the list, at every odd place.
  return decodeRawBlocks(html).split(/(<pre\b[^>]*>[\s\S]*?<\/pre>|<code\b[^>]*>[\s\S]*?<\/code>)/i)
    .map((part, i) => (i % 2 === 1 ? part : stripText(part, html))).join("");
}

function stripText(part: string, html: string): string {
  const closed = new Set<string>();
  for (const m of html.matchAll(/\[\/([a-z][a-z0-9_-]*)\]/gi)) closed.add((m[1] ?? "").toLowerCase());
  return part.replace(/(\[?)\[(\/?)([a-z][a-z0-9_-]*)((?:\s[^\]]*)?)\](\]?)/gi, (whole, open: string, slash: string, name: string, attrs: string, close: string, at: number) => {
    // Doubled brackets are how WordPress writes a shortcode that should be shown as text.
    if (open && close) return whole.slice(1, -1);
    const n = name.toLowerCase();
    if (slash || closed.has(n) || BUILDER_SHORTCODE.test(n) || QUOTED_ATTR.test(attrs)) return open + close;
    // An unknown name is a shortcode only on a line of its own; inside a sentence, [user_id] is text someone wrote.
    const alone = LINE_START.test(part.slice(Math.max(0, at - 300), at)) && LINE_END.test(part.slice(at + whole.length, at + whole.length + 300));
    return alone && (n.includes("_") || attrs.includes("=")) ? open + close : whole;
  });
}

const KEEP = new Set(["p", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "a", "img", "strong", "em", "b", "i", "u", "s", "sup", "sub", "br", "hr", "pre", "code", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td"]);
const DROP = new Set(["script", "style", "noscript", "form", "svg", "object", "embed", "button", "input", "select", "textarea", "link", "meta", "template", "canvas", "head", "title"]);
const BOXES = new Set(["div", "section", "article", "header", "footer", "main", "aside", "center", "address"]);
const BLOCKS = "p,h2,h3,h4,h5,h6,ul,ol,blockquote,pre,figure,table,hr";
const ATTRS: Record<string, string[]> = { a: ["href"], img: ["src", "alt"], td: ["colspan", "rowspan"], th: ["colspan", "rowspan"] };

function rename(el: Element, name: string): Element {
  const next = el.ownerDocument.createElement(name);
  while (el.firstChild) next.appendChild(el.firstChild);
  el.replaceWith(next);
  return next;
}

function unwrap(el: Element) {
  el.replaceWith(...Array.from(el.childNodes));
}

/** Webflow wraps videos in an embed service; the address of the video itself is the useful link. */
function embedTarget(src: string): string {
  try {
    const u = new URL(src);
    const inner = u.hostname.endsWith("embedly.com") ? u.searchParams.get("url") ?? u.searchParams.get("src") : null;
    return inner && /^https?:\/\//i.test(inner) ? inner : src;
  } catch {
    return src;
  }
}

/** An address inside the same site, such as /projects/kew. */
const ROOT_PATH = /^\/(?!\/)\S*$/;

/** Where lazy-loading plugins keep the real picture, before the stand-in they put in src. */
const IMAGE_ATTRS = ["data-lazy-src", "data-src", "data-original", "data-lazy-srcset", "data-srcset", "src", "srcset", "data-orig-file"];

/** Largest picture of a srcset list such as "small.jpg 300w, large.jpg 1024w". */
function largest(srcset: string): string {
  let best = "";
  let size = -1;
  for (const part of srcset.trim().split(/,\s+/)) {
    const [url = "", width = ""] = part.trim().split(/\s+/);
    const n = parseFloat(width) || 0;
    if (url && n > size) { best = url.replace(/,$/, ""); size = n; }
  }
  return best;
}

type Lost = { images: number; links: number };

function cleanNode(parent: Element, base: string, relative: boolean, lost: Lost) {
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === 8) { node.remove(); continue; }
    if (node.nodeType !== 1) continue;
    let el = node as Element;
    const name = el.tagName.toLowerCase();
    if (DROP.has(name)) { el.remove(); continue; }
    if (name === "iframe") {
      // Embeds cannot be imported as rich text, so the video or map survives as a link.
      const found = safeUrl(el.getAttribute("src"), base);
      if (!found) { el.remove(); continue; }
      const src = embedTarget(found);
      const p = el.ownerDocument.createElement("p");
      const a = el.ownerDocument.createElement("a");
      a.setAttribute("href", src);
      a.textContent = src;
      p.appendChild(a);
      el.replaceWith(p);
      continue;
    }
    cleanNode(el, base, relative, lost);
    if (name === "h1") el = rename(el, "h2");
    const tagName = el.tagName.toLowerCase();
    if (!KEEP.has(tagName)) {
      // A box inside a figure only holds the image, so it goes without leaving a paragraph behind.
      if (BOXES.has(tagName) && parent.tagName !== "FIGURE" && !el.querySelector(BLOCKS)) rename(el, "p");
      else unwrap(el);
      continue;
    }
    // A figure left with only a link, such as a video that became one, is not a figure any more.
    if (tagName === "figure" && !el.querySelector("img,table,pre,blockquote")) { unwrap(el); continue; }
    if (tagName === "img") {
      // Lazy-loading plugins put a stand-in in src and the real picture next to it, so the real one is read first.
      const src = IMAGE_ATTRS.map((attr) => {
        const held = (el.getAttribute(attr) ?? "").trim();
        const raw = attr.endsWith("srcset") ? largest(held) : held;
        return safeUrl(raw, base) || (relative && ROOT_PATH.test(raw) ? raw : "");
      }).find(Boolean);
      if (!src) { lost.images++; el.remove(); continue; }
      el.setAttribute("src", src);
    }
    if (tagName === "a") {
      const raw = (el.getAttribute("href") ?? "").trim();
      // Links inside the same site keep their path when the new site keeps its addresses.
      const href = safeUrl(raw, base) || (relative && ROOT_PATH.test(raw) ? raw : "");
      if (!href) {
        // Jumps inside the page and scripts are dropped on purpose; a page address that cannot be completed is a loss.
        if (raw && !/^(?:#|[a-z][a-z0-9+.-]*:)/i.test(raw)) lost.links++;
        unwrap(el);
        continue;
      }
      el.setAttribute("href", href);
    }
    const allowed = ATTRS[tagName] ?? [];
    for (const attr of Array.from(el.attributes)) if (!allowed.includes(attr.name.toLowerCase())) el.removeAttribute(attr.name);
  }
}

/** Classic-editor posts mark paragraphs with blank lines only; this wraps loose text the way WordPress does on display. */
function wrapLooseText(body: HTMLElement) {
  const doc = body.ownerDocument;
  let run: Node[] = [];
  const flush = (before: Node | null) => {
    const nodes = run;
    run = [];
    let p: HTMLElement | undefined;
    const close = () => { if (p && (p.textContent ?? "").trim() !== "" || p?.querySelector("img")) body.insertBefore(p as HTMLElement, before); p = undefined; };
    for (const n of nodes) {
      if (n.nodeType !== 3) { p ??= doc.createElement("p"); p.appendChild(n); continue; }
      const parts = (n.textContent ?? "").split(/\n\s*\n/);
      n.parentNode?.removeChild(n);
      parts.forEach((part, i) => {
        if (i > 0) close();
        if (part.trim() === "" && !p) return;
        p ??= doc.createElement("p");
        p.appendChild(doc.createTextNode(part));
      });
    }
    close();
  };
  for (const node of Array.from(body.childNodes)) {
    const block = node.nodeType === 1 && (node as Element).matches(BLOCKS);
    if (block) flush(node); else run.push(node);
  }
  flush(null);
}

/** True for text made of spaces and invisible characters only, such as the spacer Webflow puts in empty paragraphs. */
const blank = (text: string | null) => (text ?? "").replace(/[\s\u200b-\u200d\u2060\ufeff]/g, "") === "";

function dropEmpty(body: HTMLElement) {
  for (let pass = 0; pass < 4; pass++) {
    let removed = 0;
    for (const el of Array.from(body.querySelectorAll("p,h2,h3,h4,h5,h6,li,ul,ol,blockquote,a,strong,em,b,i,u,s,figure,figcaption,pre,code,table"))) {
      if (blank(el.textContent) && !el.querySelector("img") && !el.querySelector("hr")) { el.remove(); removed++; }
    }
    if (removed === 0) break;
  }
}

/** True for an address on the old site itself, with or without www. */
function onSite(href: string, base: string): boolean {
  const host = (v: string) => { try { return new URL(v).host.replace(/^www\./, ""); } catch { return ""; } };
  return base !== "" && /^https?:/i.test(href) && host(href) !== "" && host(href) === host(base);
}

/** Cleans post markup to plain semantic HTML. The parsed document is inert, so nothing in the file ever runs. */
export function cleanHtml(html: string, base = "", relative = false): { html: string; text: string; images: string[]; siteLinks: string[]; lost: Lost } {
  const doc = new DOMParser().parseFromString(`<!doctype html><body>${stripShortcodes(html)}</body>`, "text/html");
  const body = doc.body;
  const lost: Lost = { images: 0, links: 0 };
  cleanNode(body, base, relative, lost);
  wrapLooseText(body);
  for (const p of Array.from(body.querySelectorAll("p"))) {
    const first = p.firstChild;
    const last = p.lastChild;
    if (first?.nodeType === 3) first.textContent = (first.textContent ?? "").replace(/^\s+/, "");
    if (last?.nodeType === 3) last.textContent = (last.textContent ?? "").replace(/\s+$/, "");
  }
  dropEmpty(body);
  const images = Array.from(body.querySelectorAll("img")).map((img) => img.getAttribute("src") ?? "").filter(Boolean);
  const siteLinks = Array.from(body.querySelectorAll("a")).map((a) => a.getAttribute("href") ?? "").filter((href) => ROOT_PATH.test(href) || onSite(href, base));
  const out = body.innerHTML.replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n").trim();
  // Blocks sit next to each other in the markup, so the plain text needs a space between them.
  for (const el of Array.from(body.querySelectorAll(`${BLOCKS},li,br,td,th,figcaption`))) el.after(doc.createTextNode(" "));
  return { html: out, text: (body.textContent ?? "").replace(/\s+/g, " ").trim(), images, siteLinks, lost };
}

function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.-]+$/, "")}...`;
}

// Items WordPress and page builders store next to the content: menus, revisions, saved layouts, form definitions.
const INTERNAL_TYPE = /^(attachment|revision|nav_menu_item|custom_css|customize_changeset|oembed_cache|user_request|wp_.+|elementor_.+|e-landing-page|et_.+|acf-.+|wpcf7_.+|vc_.+|fl-.+|shop_.+|jp_.+|feedback|scheduled-action|jet-.+)$/;

function typeLabel(type: string): string {
  if (type === "post") return "Posts";
  if (type === "page") return "Pages";
  const words = type.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Content types with at least one published item: posts first, then pages, then custom types by size. */
export function contentTypes(items: RawItem[]): ContentType[] {
  const counts = new Map<string, number>();
  for (const it of items) {
    if (it.status !== "publish" || it.locked || INTERNAL_TYPE.test(it.type)) continue;
    counts.set(it.type, (counts.get(it.type) ?? 0) + 1);
  }
  const rank = (t: string) => (t === "post" ? 0 : t === "page" ? 1 : 2);
  return Array.from(counts, ([type, count]) => ({ type, label: typeLabel(type), count }))
    .sort((a, b) => rank(a.type) - rank(b.type) || b.count - a.count || a.type.localeCompare(b.type));
}

/** Published posts of an export, cleaned and ready for a CMS import. */
export function migrate(xml: string, type = "post"): Migration {
  return convert(parseWxr(xml), type);
}

/** Published items of one content type from an export that was already read. */
export function convert({ site, link, items }: ParsedExport, type = "post"): Migration {
  const attachments = new Map<string, string>();
  for (const it of items) if (it.type === "attachment" && it.id && it.attachmentUrl) attachments.set(it.id, it.attachmentUrl);

  const skipped = { unpublished: 0, pages: 0, locked: 0 };
  const used = new Set<string>();
  const posts: MigratedPost[] = [];
  let rawChars = 0;
  let cleanChars = 0;
  let imageCount = 0;
  const siteLinks = { count: 0, example: "" };

  for (const it of items) {
    if (it.type !== type) { if (it.type === "page") skipped.pages++; continue; }
    if (it.status !== "publish") { skipped.unpublished++; continue; }
    if (it.locked) { skipped.locked++; continue; }
    const clean = cleanHtml(it.content, link);
    const title = it.title.trim() || "Untitled post";
    // Two posts must never share a slug, or the second overwrites the first on import.
    const oldSlug = decodeSlug(it.slug.trim());
    const baseSlug = slugify(oldSlug) || slugify(it.slug) || slugify(title) || "post";
    let slug = baseSlug;
    for (let i = 2; used.has(slug); i++) slug = `${baseSlug}-${i}`;
    used.add(slug);
    const image = safeUrl(attachments.get(it.thumbnailId) ?? "", link) || clean.images[0] || "";
    const excerpt = it.excerpt ? cleanHtml(it.excerpt, link).text : "";
    siteLinks.count += clean.siteLinks.length;
    siteLinks.example ||= clean.siteLinks[0] ?? "";
    const postImages = new Set(clean.images);
    if (image) postImages.add(image);
    rawChars += it.content.length;
    cleanChars += clean.html.length;
    imageCount += postImages.size;
    posts.push({
      title, slug, date: isoDate(it.date), // A summary someone wrote is kept whole; only one made from the text is cut.
      summary: excerpt || shorten(clean.text, 160), body: clean.html, image,
      categories: it.categories, tags: it.tags, author: it.author, textLength: clean.text.length, imageCount: postImages.size, source: it.content.trim(),
      oldPath: pathOf(it.link), slugChanged: oldSlug !== "" && oldSlug !== slug, oldSlug, lost: clean.lost,
    });
  }
  return { site, type, posts, skipped, rawChars, cleanChars, imageCount, siteLinks };
}

/**
 * Neutralises text a spreadsheet would run as a formula. These files go into a CMS, where the added mark would
 * show, so titles such as "+10 tips", handles and numbers are left alone unless they call or reference something.
 */
export function importSafe(v: string): string {
  if (/^[=\t\r]/.test(v)) return csvSafe(v);
  return /^[+\-@]/.test(v) && /[\w.]\(|[|\\[]|'!/.test(v) ? csvSafe(v) : v;
}

function csv(rows: string[][], safe: (v: string) => string = importSafe): string {
  const esc = (v: string) => `"${safe(v).replace(/"/g, '""')}"`;
  return rows.map((r) => r.map(esc).join(",")).join("\r\n");
}

export const WEBFLOW_COLUMNS = ["Name", "Slug", "Post Body", "Post Summary", "Main Image", "Published Date", "Category", "Tags", "Author"];
export const FRAMER_COLUMNS = ["Slug", "Title", "Date", "Summary", "Image", "Category", "Tags", "Author", "Content"];

/** One row per post, with the column names of Webflow's blog collection so they map on import. */
export function toWebflowCsv(posts: MigratedPost[]): string {
  return csv([WEBFLOW_COLUMNS, ...posts.map((p) => [p.title, p.slug, p.body, p.summary, p.image, p.date, p.categories.join("; "), p.tags.join("; "), p.author])]);
}

/** One row per post for Framer's CMS import; Slug comes first because Framer matches items by it. */
export function toFramerCsv(posts: MigratedPost[]): string {
  return csv([FRAMER_COLUMNS, ...posts.map((p) => [p.slug, p.title, p.date, p.summary, p.image, p.categories.join("; "), p.tags.join("; "), p.author, p.body])]);
}

/** Turns what a visitor types, such as "blog" or a full address, into a path without a closing slash. */
export function basePath(v: string): string {
  const path = v.trim().replace(/^https?:\/\/[^/]*/i, "").replace(/[?#].*$/, "").split("/").map((p) => p.trim().replace(/\s+/g, "-")).filter(Boolean).join("/");
  return path ? `/${path}` : "";
}

export type Redirect = { from: string; to: string };

/** Old address to new address for every item whose path changes. An item that keeps its path needs none, and would loop. */
export function redirectsFor(posts: MigratedPost[], base: string): Redirect[] {
  const seen = new Set<string>();
  const out: Redirect[] = [];
  for (const p of posts) {
    const from = p.oldPath ?? "";
    const to = `${basePath(base)}/${p.slug}`;
    if (!from || from === to || seen.has(from)) continue;
    seen.add(from);
    out.push({ from, to });
  }
  return out;
}

/** Webflow reads old path then new path; Framer's Redirect Sync plugin takes a first row of exactly from,to as headers. */
export function toRedirectsCsv(rows: Redirect[], target: "webflow" | "framer"): string {
  const cell = (v: string) => (/[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [target === "webflow" ? "fromUrl,toUrl" : "from,to", ...rows.map((r) => `${cell(r.from)},${cell(r.to)}`)].join("\r\n");
}

export function toJson(site: string, posts: MigratedPost[]): string {
  return JSON.stringify({
    site,
    items: posts.map((p) => ({ title: p.title, slug: p.slug, date: p.date, summary: p.summary, image: p.image, categories: p.categories, tags: p.tags, author: p.author, content: p.body })),
  }, null, 2);
}

/** Limits for the new layout, taken from the longest title and summary the old site really has. */
export function specFromPosts(posts: MigratedPost[]): SpecSection[] {
  const longest = (pick: (p: MigratedPost) => string) => posts.reduce((n, p) => Math.max(n, pick(p).length), 0);
  const round = (n: number) => clampLimit(Math.max(10, Math.ceil(n / 10) * 10));
  return [{ title: "Blog post", fields: [
    { label: "Title", max: round(longest((p) => p.title)) },
    { label: "Summary", max: round(longest((p) => p.summary)) },
  ] }];
}

const escapeHtml = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function fieldTable(post: MigratedPost): string {
  if (!post.fields || post.fields.length === 0) return "";
  return `<table class="fields">${post.fields.map(([name, v]) => `<tr><th>${escapeHtml(name)}</th><td>${escapeHtml(v) || "&ndash;"}</td></tr>`).join("")}</table>`;
}

export type PreviewTheme = { text: string; soft: string; line: string; fill: string; page: string };

/**
 * A standalone page showing one cleaned item, for a sandboxed frame. Its policy allows images, styles and
 * fonts only, so even markup the cleaner missed could not run or reach the page around it.
 */
export function previewDocument(post: MigratedPost, theme: PreviewTheme): string {
  const css = `body{margin:0;padding:20px 24px 32px;background:${theme.page};color:${theme.text};font:15px/1.65 "Plus Jakarta Sans",system-ui,sans-serif;letter-spacing:-.005em;overflow-wrap:anywhere}`
    + `h2{font-size:19px;line-height:1.3;letter-spacing:-.018em;font-weight:600;margin:28px 0 8px}body>:first-child{margin-top:0}h3,h4,h5,h6{font-size:16px;font-weight:600;margin:24px 0 6px}`
    + `p,ul,ol,blockquote,pre,table,figure{margin:0 0 14px}ul,ol{padding-left:22px}li{margin:4px 0}`
    + `a{color:inherit;text-decoration:underline;text-underline-offset:3px;pointer-events:none}`
    + `img{display:block;position:relative;max-width:100%;height:auto;min-height:48px;border-radius:6px;background:${theme.fill};color:${theme.soft};font-size:13px}`
    // Only an image that failed to load draws this, so a missing file reads as a labelled slot instead of a broken icon.
    + `img::after{content:"Image not reachable: " attr(alt);position:absolute;inset:0;display:flex;align-items:center;padding:0 12px;border-radius:6px;background:${theme.fill}}`
    + `blockquote{padding-left:14px;border-left:2px solid ${theme.line};color:${theme.soft}}figcaption{font-size:13px;color:${theme.soft};margin-top:6px}`
    + `pre,code{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:13px}pre{padding:12px;background:${theme.fill};border-radius:6px;overflow-x:auto}`
    + `table{border-collapse:collapse;width:100%}td,th{border:1px solid ${theme.line};padding:6px 8px;text-align:left}hr{border:0;border-top:1px solid ${theme.line};margin:24px 0}`
    + `.fields{font-size:13px;margin-bottom:24px}.fields th{width:32%;font-weight:500;color:${theme.soft};vertical-align:top}.fields td{vertical-align:top}`;
  // An address without a domain would be requested from this site; an empty one shows the "not reachable" slot instead.
  const body = post.body.replace(/(<img\b[^>]*?\ssrc=")\/(?!\/)[^"]*"/g, '$1data:,"');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">`
    + `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http:; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com">`
    + `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400..800&family=JetBrains+Mono:wght@500&display=swap">`
    + `<style>${css.replace(/</g, "")}</style><title>${escapeHtml(post.title)}</title></head><body>${fieldTable(post)}${body}</body></html>`;
}

/** A small made-up export so visitors can see the result without a file of their own. */
export const SAMPLE_EXPORT = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:excerpt="http://wordpress.org/export/1.2/excerpt/" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:wp="http://wordpress.org/export/1.2/">
<channel>
<title>Halden Architects (sample)</title>
<link>https://halden.example</link>
<item><title>Timber frame extension, Kew</title><wp:post_id>90</wp:post_id><wp:post_type>attachment</wp:post_type><wp:status>inherit</wp:status><wp:attachment_url>https://halden.example/wp-content/uploads/kew-extension.jpg</wp:attachment_url></item>
<item><title><![CDATA[How long does a house extension take?]]></title><link>https://halden.example/2024/03/how-long-does-a-house-extension-take/</link><dc:creator>Mara Halden</dc:creator><wp:post_id>101</wp:post_id><wp:post_date_gmt>2024-03-05 09:30:00</wp:post_date_gmt><wp:post_name>how-long-does-a-house-extension-take</wp:post_name><wp:status>publish</wp:status><wp:post_type>post</wp:post_type><category domain="category" nicename="guides"><![CDATA[Guides]]></category><category domain="post_tag" nicename="planning"><![CDATA[Planning]]></category><wp:postmeta><wp:meta_key>_thumbnail_id</wp:meta_key><wp:meta_value>90</wp:meta_value></wp:postmeta>
<content:encoded><![CDATA[[vc_row css=".vc_custom_1{padding:40px}"][vc_column width="1/1"]<div class="elementor-widget-container" data-id="7f3a"><h1 class="elementor-heading-title" style="font-size:38px;color:#222">Plan for eight to twelve months</h1><p style="margin:0 0 20px"><span style="font-family:Arial;font-size:17px">Most single-storey extensions take <strong>eight to twelve months</strong> from first sketch to moving back in.</span></p><p>&nbsp;</p><ul class="elementor-icon-list-items"><li><span class="elementor-icon-list-text">Design and planning: three to four months</span></li><li><span class="elementor-icon-list-text">Building work: four to six months</span></li></ul><img class="alignnone size-large wp-image-90" src="/wp-content/uploads/kew-extension.jpg" alt="Timber frame extension in Kew" width="1024" height="683" /><script>window.track("post")</script></div>[/vc_column][/vc_row]]]></content:encoded></item>
<item><title>Do you need planning permission for a loft conversion?</title><link>https://halden.example/2024/05/loft-conversion-planning-permission/</link><dc:creator>Mara Halden</dc:creator><wp:post_id>102</wp:post_id><wp:post_date_gmt>2024-05-18 14:00:00</wp:post_date_gmt><wp:post_name>loft-conversion-planning-permission</wp:post_name><wp:status>publish</wp:status><wp:post_type>post</wp:post_type><category domain="category" nicename="guides"><![CDATA[Guides]]></category>
<content:encoded><![CDATA[<!-- wp:paragraph --><p class="has-medium-font-size">Many loft conversions fall under permitted development, so they need no planning application.</p><!-- /wp:paragraph -->

You will still need building regulations approval, whatever the size.

Read the <a href="https://www.planningportal.co.uk/" target="_blank" rel="noopener" onclick="ga('send')">Planning Portal guidance</a> before you start.]]></content:encoded></item>
<item><title>What an architect does at each stage</title><link>https://halden.example/2024/09/what-an-architect-does/</link><dc:creator>Jon Reyes</dc:creator><wp:post_id>103</wp:post_id><wp:post_date_gmt>2024-09-02 08:15:00</wp:post_date_gmt><wp:post_name>what-an-architect-does</wp:post_name><wp:status>publish</wp:status><wp:post_type>post</wp:post_type><category domain="category" nicename="studio"><![CDATA[Studio]]></category>
<excerpt:encoded><![CDATA[From the first survey to the final snag list, stage by stage.]]></excerpt:encoded>
<content:encoded><![CDATA[<div class="et_pb_section et_pb_section_0"><div class="et_pb_text_inner"><h2 style="text-align:center"><span style="color:#0a3d62">Survey and brief</span></h2><p><font face="Georgia">We measure the house and agree what the project must do.</font></p><h2>Drawings and approvals</h2><p>We prepare the drawings and handle the applications.</p></div></div>]]></content:encoded></item>
<item><title>Notes for the autumn newsletter</title><wp:post_id>104</wp:post_id><wp:post_name>autumn-newsletter</wp:post_name><wp:status>draft</wp:status><wp:post_type>post</wp:post_type><content:encoded><![CDATA[<p>Unfinished.</p>]]></content:encoded></item>
<item><title>About</title><link>https://halden.example/about/</link><wp:post_id>12</wp:post_id><wp:post_name>about</wp:post_name><wp:status>publish</wp:status><wp:post_type>page</wp:post_type><content:encoded><![CDATA[<div class="elementor-section"><p style="font-size:18px">Halden is a studio of six architects working on houses in south-west London.</p></div>]]></content:encoded></item>
<item><title>Kew timber extension</title><link>https://halden.example/project/kew-timber-extension/</link><wp:post_id>201</wp:post_id><wp:post_date_gmt>2023-11-20 10:00:00</wp:post_date_gmt><wp:post_name>kew-timber-extension</wp:post_name><wp:status>publish</wp:status><wp:post_type>project</wp:post_type><content:encoded><![CDATA[[et_pb_section][et_pb_text]<p><span style="color:#333">A single-storey oak frame added to a 1930s semi, finished in ten months.</span></p>[/et_pb_text][/et_pb_section]]]></content:encoded></item>
<item><title>Richmond loft studio</title><link>https://halden.example/project/richmond-loft-studio/</link><wp:post_id>202</wp:post_id><wp:post_date_gmt>2024-02-08 10:00:00</wp:post_date_gmt><wp:post_name>richmond-loft-studio</wp:post_name><wp:status>publish</wp:status><wp:post_type>project</wp:post_type><content:encoded><![CDATA[<p class="lead">A dormer loft turned into a painting studio with north light.</p>]]></content:encoded></item>
<item><title>Main menu</title><wp:post_id>301</wp:post_id><wp:status>publish</wp:status><wp:post_type>nav_menu_item</wp:post_type></item>
</channel>
</rss>`;


// ---------------------------------------------------------------------------------------------
// Webflow collection exports (CSV) to a Framer CMS import file.

/** Reads CSV text into rows. Quoted cells may hold commas, quotes and line breaks. */
export function parseCsv(text: string): string[][] {
  const s = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let i = 0;
  const endRow = () => { row.push(cell); cell = ""; if (row.some((v) => v !== "")) rows.push(row); row = []; };
  while (i < s.length) {
    const c = s.charAt(i);
    if (c === '"' && cell === "") {
      // Quoted cell: copy in runs up to each quote instead of one character at a time.
      i++;
      for (;;) {
        const q = s.indexOf('"', i);
        if (q === -1) { cell += s.slice(i); i = s.length; break; }
        cell += s.slice(i, q);
        if (s.charAt(q + 1) === '"') { cell += '"'; i = q + 2; continue; }
        i = q + 1;
        break;
      }
      continue;
    }
    if (c === ",") { row.push(cell); cell = ""; i++; continue; }
    if (c === "\n" || c === "\r") { i += c === "\r" && s.charAt(i + 1) === "\n" ? 2 : 1; endRow(); continue; }
    cell += c;
    i++;
  }
  if (cell !== "" || row.length > 0) endRow();
  return rows;
}

export type WebflowFile = { name: string; site: string; collection: string; header: string[]; rows: string[][] };

// Columns Webflow adds to every export. Framer has no use for them, and its import would turn each into a text field.
export const WEBFLOW_SYSTEM = ["Collection ID", "Locale ID", "Item ID", "Archived", "Draft", "Created On", "Updated On"];
const HTML_CELL = /^\s*<(p|h[1-6]|ul|ol|blockquote|figure|div|img|table|pre)[\s>]/i;
const IMAGE_URL = /^https?:\/\/\S+\.(?:png|jpe?g|webp|gif|avif|svg)(?:\?\S*)?$/i;
const IMAGE_FIELD = /\b(images?|img|photos?|pictures?|thumbnails?|logos?|covers?|banners?|avatars?|headshots?|gallery)\b/i;

/** Image services often leave the file type out of the address, so the field name decides for those. */
function isImage(field: string, v: string): boolean {
  if (IMAGE_URL.test(v)) return true;
  if (!/^https?:\/\/\S+$/i.test(v) || !IMAGE_FIELD.test(field) || /\b(link|url|website|alt|credit)\b/i.test(field)) return false;
  return !/\.(pdf|docx?|xlsx?|zip|mp4|mov|webm|mp3|html?)(?:[?#]|$)/i.test(v);
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Webflow writes dates like "Tue Mar 05 2024 09:30:00 GMT+0000 (Coordinated Universal Time)"; a CMS import needs ISO 8601. */
export function webflowDate(v: string): string {
  const m = /^[A-Z][a-z]{2} ([A-Z][a-z]{2}) (\d{1,2}) (\d{4}) (\d{2}):(\d{2}):(\d{2}) GMT([+-])(\d{2})(\d{2})/.exec(v.trim());
  if (!m) return "";
  const month = MONTHS.indexOf((m[1] ?? "").toLowerCase());
  if (month === -1) return "";
  const offset = (m[7] === "-" ? -1 : 1) * (Number(m[8]) * 60 + Number(m[9])) * 60000;
  const ms = Date.UTC(Number(m[3]), month, Number(m[2]), Number(m[4]), Number(m[5]), Number(m[6])) - offset;
  return Number.isFinite(ms) ? new Date(ms).toISOString() : "";
}

/** Reads one Webflow collection export. The file name carries the site and collection names. */
export function parseWebflowCsv(text: string, fileName: string): WebflowFile {
  const [head, ...rows] = parseCsv(text);
  const header = (head ?? []).map((h) => h.trim());
  const has = (name: string) => header.some((h) => h.toLowerCase() === name);
  if (!has("name") || !has("slug")) {
    throw new Error("This CSV is not a Webflow collection export. In Webflow, open the CMS collection, choose Export and download the .csv file.");
  }
  const parts = fileName.replace(/\.csv$/i, "").replace(/\s\(\d+\)$/, "").split(" - ").map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1 && /^[0-9a-f]{16,}$/i.test(parts[parts.length - 1] ?? "")) parts.pop();
  const site = parts.length > 1 ? parts[0] ?? "" : "";
  const collection = (parts.length > 1 ? parts.slice(1).join(" - ") : parts[0]) || "Collection";
  return { name: fileName, site, collection, header, rows };
}

const columnAt = (file: WebflowFile, name: string) => file.header.findIndex((h) => h.toLowerCase() === name);
const isTrue = (row: string[], i: number) => i >= 0 && (row[i] ?? "").trim().toLowerCase() === "true";

/**
 * Languages with live items, largest first. The export names them by id only and never says which is the main one;
 * it usually has the most items, so it comes first and the visitor can pick another.
 */
export function webflowLocales(files: WebflowFile[]): { id: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const file of files) {
    const locale = columnAt(file, "locale id");
    const archived = columnAt(file, "archived");
    const draft = columnAt(file, "draft");
    if (locale < 0) continue;
    for (const row of file.rows) {
      const id = (row[locale] ?? "").trim();
      if (id && !isTrue(row, archived) && !isTrue(row, draft)) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count);
}

/** Rows that are live in one language: drafts, archived items and the other translations stay out. */
function liveRows(file: WebflowFile, wanted = ""): { rows: string[][]; unpublished: number; otherLocales: number } {
  const archived = columnAt(file, "archived");
  const draft = columnAt(file, "draft");
  const locale = columnAt(file, "locale id");
  const locales = webflowLocales([file]);
  // A collection without the chosen language still converts, in its own largest one.
  const main = locales.find((l) => l.id === wanted)?.id ?? locales[0]?.id ?? "";
  const rows: string[][] = [];
  let unpublished = 0;
  let otherLocales = 0;
  for (const row of file.rows) {
    const rowLocale = locale >= 0 ? (row[locale] ?? "").trim() : "";
    if (main && rowLocale && rowLocale !== main) { otherLocales++; continue; }
    if (isTrue(row, archived) || isTrue(row, draft)) { unpublished++; continue; }
    rows.push(row);
  }
  return { rows, unpublished, otherLocales };
}

/** One entry per collection file that has live items, in the order the files were given. */
export function webflowTypes(files: WebflowFile[], locale = ""): ContentType[] {
  return files.map((f) => ({ type: f.name, label: f.collection, count: liveRows(f, locale).rows.length })).filter((t) => t.count > 0);
}

/** Live items of one Webflow collection with every field kept, cleaned for a Framer CMS import. */
export function convertWebflow(file: WebflowFile, locale = ""): Migration {
  const live = liveRows(file, locale);
  const lower = file.header.map((h) => h.toLowerCase());
  const nameAt = lower.indexOf("name");
  const slugAt = lower.indexOf("slug");
  const system = new Set(WEBFLOW_SYSTEM.map((c) => c.toLowerCase()));
  const kept: number[] = [];
  const dropped: string[] = [];
  file.header.forEach((h, i) => {
    if (i === nameAt || i === slugAt || h === "") return;
    const empty = lower[i] === "published on" && live.rows.every((r) => (r[i] ?? "").trim() === "");
    if (system.has(lower[i] ?? "") || empty) dropped.push(h); else kept.push(i);
  });
  const rich = new Set(kept.filter((i) => live.rows.some((r) => HTML_CELL.test(r[i] ?? ""))));

  // First pass: clean every formatted cell, and find the field that holds the main text.
  const weight = new Map<number, number>();
  let rawChars = 0;
  let cleanChars = 0;
  const cleaned = live.rows.map((row) => {
    const cells = new Map<number, ReturnType<typeof cleanHtml>>();
    for (const i of rich) {
      const c = cleanHtml(row[i] ?? "", "", true);
      cells.set(i, c);
      rawChars += (row[i] ?? "").length;
      cleanChars += c.html.length;
      weight.set(i, (weight.get(i) ?? 0) + c.html.length);
    }
    return cells;
  });
  let bodyAt = -1;
  for (const i of rich) if (bodyAt === -1 || (weight.get(i) ?? 0) > (weight.get(bodyAt) ?? 0)) bodyAt = i;
  const summaryAt = kept.find((i) => !rich.has(i) && /summary|excerpt|description|intro/.test(lower[i] ?? "")) ?? -1;
  const dateAt = kept.find((i) => lower[i] === "published on") ?? -1;

  // Framer's own title field is called Title, so Name maps onto it unless the collection already has a Title.
  const columns = ["Slug", lower.includes("title") ? "Name" : "Title", ...kept.map((i) => file.header[i] ?? "")];
  const used = new Set<string>();
  const posts: MigratedPost[] = [];
  const tableRows: string[][] = [];
  let imageCount = 0;
  let relativeImages = 0;
  const siteLinks = { count: 0, example: "" };

  live.rows.forEach((row, n) => {
    const title = (row[nameAt] ?? "").trim() || "Untitled item";
    // Webflow slugs are kept as they are, so old addresses and references to this item still match.
    const baseSlug = (row[slugAt] ?? "").trim() || slugify(title) || "item";
    let slug = baseSlug;
    for (let i = 2; used.has(slug); i++) slug = `${baseSlug}-${i}`;
    used.add(slug);

    const cells = cleaned[n];
    const out = kept.map((i) => cells?.get(i)?.html ?? (webflowDate(row[i] ?? "") || (row[i] ?? "").trim()));
    const body = cells?.get(bodyAt);
    const links = kept.filter((i) => !rich.has(i)).flatMap((i) => (row[i] ?? "").split(";").map((v) => v.trim()).filter((v) => isImage(file.header[i] ?? "", v)));
    const images = new Set([...(body?.images ?? []), ...links]);
    const dates = kept.map((i) => webflowDate(row[i] ?? "")).filter(Boolean);
    imageCount += images.size;
    relativeImages += [...(cells?.values() ?? [])].reduce((sum, c) => sum + c.images.filter((src) => ROOT_PATH.test(src)).length, 0);

    const lost: Lost = { images: 0, links: 0 };
    for (const c of cells?.values() ?? []) {
      lost.images += c.lost.images;
      lost.links += c.lost.links;
      siteLinks.count += c.siteLinks.length;
      siteLinks.example ||= c.siteLinks[0] ?? "";
    }

    const fields: [string, string][] = [];
    kept.forEach((i, k) => {
      if (i === bodyAt) return;
      fields.push([file.header[i] ?? "", shorten(cells?.get(i)?.text ?? out[k] ?? "", 140)]);
    });
    posts.push({
      title, slug, date: (dateAt >= 0 ? webflowDate(row[dateAt] ?? "") : "") || dates[0] || "",
      summary: summaryAt >= 0 && (row[summaryAt] ?? "").trim() ? (row[summaryAt] ?? "").trim() : shorten(body?.text ?? "", 160),
      body: body?.html ?? "", image: links[0] ?? body?.images.find((src) => !ROOT_PATH.test(src)) ?? "", categories: [], tags: [], author: "",
      textLength: body?.text.length ?? 0, imageCount: images.size, source: bodyAt >= 0 ? (row[bodyAt] ?? "").trim() : "", fields, lost,
    });
    tableRows.push([slug, title, ...out]);
  });

  return {
    site: file.site, type: file.name, posts, skipped: { unpublished: live.unpublished, pages: 0, locked: 0 }, rawChars, cleanChars, imageCount,
    table: { columns, rows: tableRows }, collection: file.collection, dropped, otherLocales: live.otherLocales, relativeImages, siteLinks,
  };
}

/** A collection as a CSV for Framer's CMS import; Slug comes first because Framer matches items by it. */
export function toTableCsv(table: { columns: string[]; rows: string[][] }): string {
  // Phone numbers such as "+44 (0)20" hold brackets but no formula.
  return csv([table.columns, ...table.rows], (v) => (/^[+-][\d\s().,-]*$/.test(v) ? v : importSafe(v)));
}

export function toTableJson(collection: string, table: { columns: string[]; rows: string[][] }): string {
  return JSON.stringify({ collection, items: table.rows.map((r) => Object.fromEntries(table.columns.map((c, i) => [c, r[i] ?? ""]))) }, null, 2);
}

/** A small made-up Webflow collection export so visitors can see the result without a file of their own. */
export const SAMPLE_WEBFLOW_NAME = "Halden Architects (sample) - Blog Posts.csv";
export const SAMPLE_WEBFLOW = `Name,Slug,Collection ID,Locale ID,Item ID,Archived,Draft,Created On,Updated On,Published On,Post Body,Post Summary,Main Image,Featured,Author
How long does a house extension take?,how-long-does-a-house-extension-take,65f0a1b2c3d4e5f6a7b8c9d0,65f0a1b2c3d4e5f6a7b8c9d1,65f0a1b2c3d4e5f6a7b8c9e1,false,false,Tue Mar 05 2024 09:30:00 GMT+0000 (Coordinated Universal Time),Mon Apr 08 2024 16:12:44 GMT+0000 (Coordinated Universal Time),Tue Mar 05 2024 10:02:11 GMT+0000 (Coordinated Universal Time),"<h2 id="""">Plan for eight to twelve months</h2><p id="""">Most single-storey extensions take <strong id="""">eight to twelve months</strong> from first sketch to moving back in.</p><p id="""">\u200d</p><ul role=""list""><li id="""">Design and planning: three to four months</li><li id="""">Building work: four to six months</li></ul><p id="""">See <a href=""/projects/kew-timber-extension"" id="""">the Kew extension</a> for a real timeline.</p>","Most single-storey extensions take eight to twelve months, from first sketch to moving back in.",https://cdn.prod.website-files.com/65f0a1b2c3d4e5f6a7b8c9aa/65f0a1b2c3d4e5f6a7b8c9ab_kew-extension.jpg,true,mara-halden
Do you need planning permission for a loft conversion?,loft-conversion-planning-permission,65f0a1b2c3d4e5f6a7b8c9d0,65f0a1b2c3d4e5f6a7b8c9d1,65f0a1b2c3d4e5f6a7b8c9e2,false,false,Sat May 18 2024 14:00:00 GMT+0000 (Coordinated Universal Time),Sat May 18 2024 14:20:09 GMT+0000 (Coordinated Universal Time),Sat May 18 2024 14:21:30 GMT+0000 (Coordinated Universal Time),"<p id="""">Many loft conversions fall under permitted development, so they need no planning application.</p><p id="""">You will still need building regulations approval, whatever the size.</p><figure class=""w-richtext-figure-type-video w-richtext-align-fullwidth"" style=""padding-bottom:56.25%"" data-rt-type=""video"" data-rt-align=""fullwidth""><div id=""""><iframe allowfullscreen=""true"" frameborder=""0"" scrolling=""no"" src=""https://www.youtube.com/embed/halden-loft-tour"" title=""Loft tour""></iframe></div></figure><p id="""">Read the <a href=""https://www.planningportal.co.uk/"" target=""_blank"" id="""">Planning Portal guidance</a> before you start.</p>","Many loft conversions need no planning application, but all of them need building regulations approval.",https://cdn.prod.website-files.com/65f0a1b2c3d4e5f6a7b8c9aa/65f0a1b2c3d4e5f6a7b8c9ac_loft.jpg,false,mara-halden
What an architect does at each stage,what-an-architect-does,65f0a1b2c3d4e5f6a7b8c9d0,65f0a1b2c3d4e5f6a7b8c9d1,65f0a1b2c3d4e5f6a7b8c9e3,false,false,Mon Sep 02 2024 08:15:00 GMT+0000 (Coordinated Universal Time),Mon Sep 02 2024 08:40:00 GMT+0000 (Coordinated Universal Time),Mon Sep 02 2024 09:15:00 GMT+0100 (British Summer Time),"<h2 id="""">Survey and brief</h2><p id="""">We measure the house and agree what the project must do.</p><h2 id="""">Drawings and approvals</h2><p id="""">We prepare the drawings and handle the applications.</p><p id="""">\u200d</p>","From the first survey to the final snag list, stage by stage.",https://cdn.prod.website-files.com/65f0a1b2c3d4e5f6a7b8c9aa/65f0a1b2c3d4e5f6a7b8c9ad_stages.jpg,false,jon-reyes
Notes for the autumn newsletter,autumn-newsletter,65f0a1b2c3d4e5f6a7b8c9d0,65f0a1b2c3d4e5f6a7b8c9d1,65f0a1b2c3d4e5f6a7b8c9e4,false,true,Tue Oct 01 2024 11:00:00 GMT+0000 (Coordinated Universal Time),Tue Oct 01 2024 11:00:00 GMT+0000 (Coordinated Universal Time),,"<p id="""">Unfinished.</p>",,,false,jon-reyes
Our first office,our-first-office,65f0a1b2c3d4e5f6a7b8c9d0,65f0a1b2c3d4e5f6a7b8c9d1,65f0a1b2c3d4e5f6a7b8c9e5,true,false,Fri Jan 13 2023 09:00:00 GMT+0000 (Coordinated Universal Time),Fri Jan 13 2023 09:00:00 GMT+0000 (Coordinated Universal Time),Fri Jan 13 2023 09:05:00 GMT+0000 (Coordinated Universal Time),"<p id="""">We have moved since.</p>",,,false,mara-halden
`;
