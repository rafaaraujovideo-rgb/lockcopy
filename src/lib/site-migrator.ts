// Site migrator: reads a WordPress export file (WXR), cleans the post markup and
// builds CMS import files. Runs in the browser only; nothing is uploaded or saved.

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
};

export type Migration = {
  site: string;
  posts: MigratedPost[];
  skipped: { unpublished: number; pages: number };
  rawChars: number;
  cleanChars: number;
  imageCount: number;
  /** First post before and after cleaning, for the on-page comparison. */
  sample: { before: string; after: string } | undefined;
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
    if (!new RegExp(`domain="${domain}"`).test(m[1] ?? "")) continue;
    const name = value(m[2] ?? "");
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}

/** Reads every item of a WordPress export without building an XML tree, so one stray character does not fail the file. */
export function parseWxr(xml: string): { site: string; link: string; items: RawItem[] } {
  if (!/<rss[\s>]/.test(xml) || !/<channel[\s>]/.test(xml)) {
    throw new Error("This file is not a WordPress export. In WordPress, open Tools, then Export, and download the .xml file.");
  }
  const head = xml.slice(0, xml.search(/<item[\s>]/) === -1 ? xml.length : xml.search(/<item[\s>]/));
  const items: RawItem[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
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
    });
  }
  return { site: tag(head, "title"), link: tag(head, "link").replace(/\/+$/, ""), items };
}

export function slugify(v: string): string {
  return v.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 96);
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
  if (u.startsWith("/") && /^https?:\/\//i.test(base)) return base + u;
  return "";
}

const BUILDER_SHORTCODE = /^(vc|et_pb|fusion|av|fl|elementor|su|cs|tdc|mk|nectar)_|^(gallery|caption|embed|audio|video|playlist|more|contact-form-7|toc)$/;

/** Removes page-builder and WordPress shortcodes, keeping the text between them. Plain brackets such as [sic] stay. */
export function stripShortcodes(html: string): string {
  const closed = new Set<string>();
  for (const m of html.matchAll(/\[\/([a-z][a-z0-9_-]*)\]/gi)) closed.add((m[1] ?? "").toLowerCase());
  return html.replace(/\[(\/?)([a-z][a-z0-9_-]*)((?:\s[^\]]*)?)\]/gi, (whole, slash: string, name: string, attrs: string) => {
    const n = name.toLowerCase();
    return slash || closed.has(n) || BUILDER_SHORTCODE.test(n) || n.includes("_") || attrs.includes("=") ? "" : whole;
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

function cleanNode(parent: Element, base: string) {
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === 8) { node.remove(); continue; }
    if (node.nodeType !== 1) continue;
    let el = node as Element;
    const name = el.tagName.toLowerCase();
    if (DROP.has(name)) { el.remove(); continue; }
    if (name === "iframe") {
      // Embeds cannot be imported as rich text, so the video or map survives as a link.
      const src = safeUrl(el.getAttribute("src"), base);
      if (!src) { el.remove(); continue; }
      const p = el.ownerDocument.createElement("p");
      const a = el.ownerDocument.createElement("a");
      a.setAttribute("href", src);
      a.textContent = src;
      p.appendChild(a);
      el.replaceWith(p);
      continue;
    }
    cleanNode(el, base);
    if (name === "h1") el = rename(el, "h2");
    const tagName = el.tagName.toLowerCase();
    if (!KEEP.has(tagName)) {
      if (BOXES.has(tagName) && !el.querySelector(BLOCKS)) rename(el, "p");
      else unwrap(el);
      continue;
    }
    if (tagName === "img") {
      const lazy = el.getAttribute("data-src") ?? el.getAttribute("data-lazy-src") ?? el.getAttribute("data-orig-file");
      const src = safeUrl(el.getAttribute("src"), base) || safeUrl(lazy, base);
      if (!src) { el.remove(); continue; }
      el.setAttribute("src", src);
    }
    if (tagName === "a") {
      const href = safeUrl(el.getAttribute("href"), base);
      if (!href) { unwrap(el); continue; }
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

function dropEmpty(body: HTMLElement) {
  for (let pass = 0; pass < 4; pass++) {
    let removed = 0;
    for (const el of Array.from(body.querySelectorAll("p,h2,h3,h4,h5,h6,li,ul,ol,blockquote,a,strong,em,b,i,u,s,figure,figcaption,pre,code,table"))) {
      if ((el.textContent ?? "").trim() === "" && !el.querySelector("img") && !el.querySelector("hr")) { el.remove(); removed++; }
    }
    if (removed === 0) break;
  }
}

/** Cleans post markup to plain semantic HTML. The parsed document is inert, so nothing in the file ever runs. */
export function cleanHtml(html: string, base = ""): { html: string; text: string; images: string[] } {
  const doc = new DOMParser().parseFromString(`<!doctype html><body>${stripShortcodes(html)}</body>`, "text/html");
  const body = doc.body;
  cleanNode(body, base);
  wrapLooseText(body);
  for (const p of Array.from(body.querySelectorAll("p"))) {
    const first = p.firstChild;
    const last = p.lastChild;
    if (first?.nodeType === 3) first.textContent = (first.textContent ?? "").replace(/^\s+/, "");
    if (last?.nodeType === 3) last.textContent = (last.textContent ?? "").replace(/\s+$/, "");
  }
  dropEmpty(body);
  const images = Array.from(body.querySelectorAll("img")).map((img) => img.getAttribute("src") ?? "").filter(Boolean);
  const out = body.innerHTML.replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n").trim();
  // Blocks sit next to each other in the markup, so the plain text needs a space between them.
  for (const el of Array.from(body.querySelectorAll(`${BLOCKS},li,br,td,th,figcaption`))) el.after(doc.createTextNode(" "));
  return { html: out, text: (body.textContent ?? "").replace(/\s+/g, " ").trim(), images };
}

function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.-]+$/, "")}...`;
}

/** Published posts of an export, cleaned and ready for a CMS import. */
export function migrate(xml: string): Migration {
  const { site, link, items } = parseWxr(xml);
  const attachments = new Map<string, string>();
  for (const it of items) if (it.type === "attachment" && it.id && it.attachmentUrl) attachments.set(it.id, it.attachmentUrl);

  const skipped = { unpublished: 0, pages: 0 };
  const used = new Set<string>();
  const posts: MigratedPost[] = [];
  let rawChars = 0;
  let cleanChars = 0;
  let imageCount = 0;
  let sample: Migration["sample"];

  for (const it of items) {
    if (it.type === "page") { skipped.pages++; continue; }
    if (it.type !== "post") continue;
    if (it.status !== "publish") { skipped.unpublished++; continue; }
    const clean = cleanHtml(it.content, link);
    const title = it.title.trim() || "Untitled post";
    // Two posts must never share a slug, or the second overwrites the first on import.
    const baseSlug = slugify(it.slug) || slugify(title) || "post";
    let slug = baseSlug;
    for (let i = 2; used.has(slug); i++) slug = `${baseSlug}-${i}`;
    used.add(slug);
    const image = safeUrl(attachments.get(it.thumbnailId) ?? "", link) || clean.images[0] || "";
    const excerpt = it.excerpt ? cleanHtml(it.excerpt, link).text : "";
    const postImages = new Set(clean.images);
    if (image) postImages.add(image);
    rawChars += it.content.length;
    cleanChars += clean.html.length;
    imageCount += postImages.size;
    sample ??= { before: it.content.trim(), after: clean.html };
    posts.push({
      title, slug, date: isoDate(it.date), summary: shorten(excerpt || clean.text, 160), body: clean.html, image,
      categories: it.categories, tags: it.tags, author: it.author, textLength: clean.text.length, imageCount: postImages.size,
    });
  }
  return { site, posts, skipped, rawChars, cleanChars, imageCount, sample };
}

function csv(rows: string[][]): string {
  const esc = (v: string) => `"${csvSafe(v).replace(/"/g, '""')}"`;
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

/** A small made-up export so visitors can see the result without a file of their own. */
export const SAMPLE_EXPORT = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:excerpt="http://wordpress.org/export/1.2/excerpt/" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:wp="http://wordpress.org/export/1.2/">
<channel>
<title>Halden Architects (sample)</title>
<link>https://halden.example</link>
<item><title>Timber frame extension, Kew</title><wp:post_id>90</wp:post_id><wp:post_type>attachment</wp:post_type><wp:status>inherit</wp:status><wp:attachment_url>https://halden.example/wp-content/uploads/kew-extension.jpg</wp:attachment_url></item>
<item><title><![CDATA[How long does a house extension take?]]></title><dc:creator>Mara Halden</dc:creator><wp:post_id>101</wp:post_id><wp:post_date_gmt>2024-03-05 09:30:00</wp:post_date_gmt><wp:post_name>how-long-does-a-house-extension-take</wp:post_name><wp:status>publish</wp:status><wp:post_type>post</wp:post_type><category domain="category" nicename="guides"><![CDATA[Guides]]></category><category domain="post_tag" nicename="planning"><![CDATA[Planning]]></category><wp:postmeta><wp:meta_key>_thumbnail_id</wp:meta_key><wp:meta_value>90</wp:meta_value></wp:postmeta>
<content:encoded><![CDATA[[vc_row css=".vc_custom_1{padding:40px}"][vc_column width="1/1"]<div class="elementor-widget-container" data-id="7f3a"><h1 class="elementor-heading-title" style="font-size:38px;color:#222">Plan for eight to twelve months</h1><p style="margin:0 0 20px"><span style="font-family:Arial;font-size:17px">Most single-storey extensions take <strong>eight to twelve months</strong> from first sketch to moving back in.</span></p><p>&nbsp;</p><ul class="elementor-icon-list-items"><li><span class="elementor-icon-list-text">Design and planning: three to four months</span></li><li><span class="elementor-icon-list-text">Building work: four to six months</span></li></ul><img class="alignnone size-large wp-image-90" src="/wp-content/uploads/kew-extension.jpg" alt="Timber frame extension in Kew" width="1024" height="683" /><script>window.track("post")</script></div>[/vc_column][/vc_row]]]></content:encoded></item>
<item><title>Do you need planning permission for a loft conversion?</title><dc:creator>Mara Halden</dc:creator><wp:post_id>102</wp:post_id><wp:post_date_gmt>2024-05-18 14:00:00</wp:post_date_gmt><wp:post_name>loft-conversion-planning-permission</wp:post_name><wp:status>publish</wp:status><wp:post_type>post</wp:post_type><category domain="category" nicename="guides"><![CDATA[Guides]]></category>
<content:encoded><![CDATA[<!-- wp:paragraph --><p class="has-medium-font-size">Many loft conversions fall under permitted development, so they need no planning application.</p><!-- /wp:paragraph -->

You will still need building regulations approval, whatever the size.

Read the <a href="https://www.planningportal.co.uk/" target="_blank" rel="noopener" onclick="ga('send')">Planning Portal guidance</a> before you start.]]></content:encoded></item>
<item><title>What an architect does at each stage</title><dc:creator>Jon Reyes</dc:creator><wp:post_id>103</wp:post_id><wp:post_date_gmt>2024-09-02 08:15:00</wp:post_date_gmt><wp:post_name>what-an-architect-does</wp:post_name><wp:status>publish</wp:status><wp:post_type>post</wp:post_type><category domain="category" nicename="studio"><![CDATA[Studio]]></category>
<excerpt:encoded><![CDATA[From the first survey to the final snag list, stage by stage.]]></excerpt:encoded>
<content:encoded><![CDATA[<div class="et_pb_section et_pb_section_0"><div class="et_pb_text_inner"><h2 style="text-align:center"><span style="color:#0a3d62">Survey and brief</span></h2><p><font face="Georgia">We measure the house and agree what the project must do.</font></p><h2>Drawings and approvals</h2><p>We prepare the drawings and handle the applications.</p></div></div>]]></content:encoded></item>
<item><title>Notes for the autumn newsletter</title><wp:post_id>104</wp:post_id><wp:post_name>autumn-newsletter</wp:post_name><wp:status>draft</wp:status><wp:post_type>post</wp:post_type><content:encoded><![CDATA[<p>Unfinished.</p>]]></content:encoded></item>
<item><title>About</title><wp:post_id>12</wp:post_id><wp:post_name>about</wp:post_name><wp:status>publish</wp:status><wp:post_type>page</wp:post_type><content:encoded><![CDATA[<p>About the studio.</p>]]></content:encoded></item>
</channel>
</rss>`;
