import { describe, expect, it } from "vitest";
import {
  FRAMER_COLUMNS, SAMPLE_EXPORT, SAMPLE_WEBFLOW, SAMPLE_WEBFLOW_NAME, WEBFLOW_COLUMNS,
  cleanHtml, contentTypes, convert, convertWebflow, importSafe, migrate, parseCsv, parseWebflowCsv, parseWxr, previewDocument, redirectsFor, specFromPosts, stripShortcodes,
  toFramerCsv, toJson, toTableCsv, toRedirectsCsv, toTableJson, toWebflowCsv, webflowDate, webflowLocales, webflowTypes,
} from "@/lib/site-migrator";

const wxr = (items: string) => `<rss version="2.0"><channel><title>Old site</title><link>https://old.example/</link>${items}</channel></rss>`;
const post = (title: string, slug: string, content: string, extra = "") =>
  `<item><title>${title}</title><wp:post_name>${slug}</wp:post_name><wp:status>publish</wp:status><wp:post_type>post</wp:post_type>${extra}<content:encoded><![CDATA[${content}]]></content:encoded></item>`;

describe("site migrator", () => {
  it("exports only published posts and counts what it left out", () => {
    const m = migrate(SAMPLE_EXPORT);
    expect(m.posts.map((p) => p.slug)).toEqual(["how-long-does-a-house-extension-take", "loft-conversion-planning-permission", "what-an-architect-does"]);
    expect(m.skipped).toEqual({ unpublished: 1, pages: 1, locked: 0 });
    expect(m.site).toBe("Halden Architects (sample)");
  });

  it("removes builder markup, inline styles, shortcodes and scripts but keeps the content", () => {
    const body = migrate(SAMPLE_EXPORT).posts[0]?.body ?? "";
    expect(body).not.toMatch(/style=|class=|<span|<div|<script|vc_row|elementor|window\.track|&nbsp;/);
    expect(body).toContain("<h2>Plan for eight to twelve months</h2>");
    expect(body).toContain("<strong>eight to twelve months</strong>");
    expect(body).toContain("<li>Building work: four to six months</li>");
    expect(body).toContain('<img src="https://halden.example/wp-content/uploads/kew-extension.jpg" alt="Timber frame extension in Kew">');
  });

  it("never lets a script or unsafe link through", () => {
    const out = cleanHtml('<p onclick="x()">Hi <a href="javascript:alert(1)">there</a></p><img src="x" onerror="alert(1)"><iframe src="javascript:alert(1)"></iframe><svg onload="alert(1)"></svg>').html;
    expect(out).toBe("<p>Hi there</p>");
  });

  it("ignores a site address in the file that is not a web address", () => {
    const xml = `<rss version="2.0"><channel><title>X</title><link>javascript:alert(1)</link>${post("A", "a", '<p><a href="/about">About</a></p><img src="/a.png">')}</channel></rss>`;
    const m = migrate(xml);
    expect(m.posts[0]?.body).toBe("<p>About</p>");
    expect(m.posts[0]?.image).toBe("");
    expect(toWebflowCsv(m.posts)).not.toContain("javascript:");
  });

  it("turns blank-line paragraphs from the classic editor into real paragraphs", () => {
    const body = migrate(SAMPLE_EXPORT).posts[1]?.body ?? "";
    expect(body).toContain("<p>You will still need building regulations approval, whatever the size.</p>");
    expect(body).toContain('<p>Read the <a href="https://www.planningportal.co.uk/">Planning Portal guidance</a> before you start.</p>');
    expect(body).not.toContain("wp:paragraph");
  });

  it("keeps an embedded video as a link", () => {
    expect(cleanHtml('<iframe src="https://www.youtube.com/embed/abc" width="560"></iframe>').html).toBe('<p><a href="https://www.youtube.com/embed/abc">https://www.youtube.com/embed/abc</a></p>');
  });

  it("leaves ordinary square brackets in the text", () => {
    expect(stripShortcodes('He said it was "fine [sic]" [1]. [gallery ids="1,2"][et_pb_text]Kept[/et_pb_text]')).toBe('He said it was "fine [sic]" [1]. Kept');
  });

  it("uses the featured image, then falls back to the first image in the post", () => {
    const m = migrate(SAMPLE_EXPORT);
    expect(m.posts[0]?.image).toBe("https://halden.example/wp-content/uploads/kew-extension.jpg");
    expect(migrate(wxr(post("A", "a", '<p>x</p><img src="https://old.example/one.png">'))).posts[0]?.image).toBe("https://old.example/one.png");
    expect(m.posts[1]?.image).toBe("");
  });

  it("gives posts with the same slug different slugs", () => {
    const m = migrate(wxr(post("One", "news", "<p>a</p>") + post("Two", "news", "<p>b</p>") + post("Caf\u00e9 life", "", "<p>c</p>")));
    expect(m.posts.map((p) => p.slug)).toEqual(["news", "news-2", "cafe-life"]);
  });

  it("writes the date in ISO format and the summary from the excerpt or the text", () => {
    const m = migrate(SAMPLE_EXPORT);
    expect(m.posts[0]?.date).toBe("2024-03-05T09:30:00.000Z");
    expect(m.posts[2]?.summary).toBe("From the first survey to the final snag list, stage by stage.");
    expect(m.posts[1]?.summary.startsWith("Many loft conversions fall under permitted development")).toBe(true);
    expect((m.posts[1]?.summary ?? "").length).toBeLessThanOrEqual(163);
  });

  it("writes one CSV row per post under the Webflow and Framer column names", () => {
    const { posts } = migrate(wxr(post('Say "hi", twice', "say-hi", "<p>Line one</p>\n<p>Line two</p>") + post("=SUM(A1)", "sum", "<p>x</p>")));
    const webflow = toWebflowCsv(posts);
    expect(webflow.split("\r\n")[0]).toBe(WEBFLOW_COLUMNS.map((c) => `"${c}"`).join(","));
    expect(webflow).toContain('"Say ""hi"", twice","say-hi","<p>Line one</p><p>Line two</p>","Line one Line two"');
    expect(webflow).toContain(`"'=SUM(A1)","sum"`);
    const framer = toFramerCsv(posts);
    expect(framer.split("\r\n")[0]).toBe(FRAMER_COLUMNS.map((c) => `"${c}"`).join(","));
    expect(framer).toContain('"say-hi","Say ""hi"", twice"');
    expect(JSON.parse(toJson("Old site", posts)).items).toHaveLength(2);
  });

  it("reads titles with entities and content split across CDATA blocks", () => {
    const m = migrate(wxr(post("Tom &amp; Ana&#8217;s caf&#xE9;", "tom", "<p>a ]]]]><![CDATA[> b</p>")));
    expect(m.posts[0]?.title).toBe("Tom & Ana\u2019s caf\u00e9");
    expect(m.posts[0]?.body).toBe("<p>a ]]&gt; b</p>");
  });

  it("refuses a file that is not a WordPress export", () => {
    expect(() => parseWxr("<html><body>Hello</body></html>")).toThrow(/not a WordPress export/);
    expect(() => parseWxr("Name,Slug\nA,a")).toThrow(/not a WordPress export/);
  });

  it("lists pages and custom types next to posts and leaves out menus and other internal items", () => {
    const parsed = parseWxr(SAMPLE_EXPORT);
    expect(contentTypes(parsed.items)).toEqual([
      { type: "post", label: "Posts", count: 3 },
      { type: "page", label: "Pages", count: 1 },
      { type: "project", label: "Project", count: 2 },
    ]);
    const projects = convert(parsed, "project");
    expect(projects.posts.map((p) => p.slug)).toEqual(["kew-timber-extension", "richmond-loft-studio"]);
    expect(projects.posts[0]?.body).toBe("<p>A single-storey oak frame added to a 1930s semi, finished in ten months.</p>");
    expect(convert(parsed, "page").posts.map((p) => p.title)).toEqual(["About"]);
  });

  it("keeps the original markup of each item for the before and after view", () => {
    const first = migrate(SAMPLE_EXPORT).posts[0];
    expect(first?.source).toContain("elementor-widget-container");
    expect(first?.body).not.toContain("elementor");
  });

  it("builds a preview page that cannot run scripts and escapes the title", () => {
    const [p] = migrate(wxr(post("Tom &lt;script&gt;alert(1)&lt;/script&gt;", "tom", "<p>Body</p>"))).posts;
    if (!p) throw new Error("no post");
    const doc = previewDocument(p, { text: "black", soft: "gray", line: "silver", fill: "white", page: "white" });
    expect(doc).toContain("default-src 'none'");
    expect(doc).not.toMatch(/script-src|<script/);
    expect(doc).toContain("<title>Tom &lt;script&gt;alert(1)&lt;/script&gt;</title></head><body><p>Body</p></body>");
  });

  it("suggests limits from the longest title and summary found", () => {
    const { posts } = migrate(wxr(post("A title of 22 chars ok", "a", "<p>Short text.</p>")));
    expect(specFromPosts(posts)).toEqual([{ title: "Blog post", fields: [{ label: "Title", max: 30 }, { label: "Summary", max: 20 }] }]);
  });
});

describe("webflow to framer", () => {
  const sample = () => convertWebflow(parseWebflowCsv(SAMPLE_WEBFLOW, SAMPLE_WEBFLOW_NAME));
  const file = (csv: string, name = "Site - Things.csv") => parseWebflowCsv(csv, name);

  it("reads quoted cells with commas, quotes and line breaks", () => {
    expect(parseCsv('\ufeffName,Slug\r\n"A, ""quoted""\nline",a\r\n\r\n"",b\nlast,c')).toEqual([["Name", "Slug"], ['A, "quoted"\nline', "a"], ["", "b"], ["last", "c"]]);
  });

  it("reads the site and collection names from the file name", () => {
    const f = parseWebflowCsv(SAMPLE_WEBFLOW, SAMPLE_WEBFLOW_NAME);
    expect([f.site, f.collection]).toEqual(["Halden Architects (sample)", "Blog Posts"]);
    expect(file("Name,Slug\nA,a", "My Site - Team Members - 65f0a1b2c3d4e5f6a7b8c9d0 (1).csv").collection).toBe("Team Members");
    expect(file("Name,Slug\nA,a", "authors.csv")).toMatchObject({ site: "", collection: "authors" });
  });

  it("refuses a CSV that is not a Webflow collection export", () => {
    expect(() => file("Title,Body\nA,b")).toThrow(/not a Webflow collection export/);
    expect(() => file("")).toThrow(/not a Webflow collection export/);
  });

  it("leaves out drafts and archived items and counts them", () => {
    const m = sample();
    expect(m.posts.map((p) => p.slug)).toEqual(["how-long-does-a-house-extension-take", "loft-conversion-planning-permission", "what-an-architect-does"]);
    expect(m.skipped.unpublished).toBe(2);
    expect(webflowTypes([parseWebflowCsv(SAMPLE_WEBFLOW, SAMPLE_WEBFLOW_NAME)])).toEqual([{ type: SAMPLE_WEBFLOW_NAME, label: "Blog Posts", count: 3 }]);
  });

  it("removes the columns only Webflow uses and keeps every field of the collection", () => {
    const m = sample();
    expect(m.table?.columns).toEqual(["Slug", "Title", "Published On", "Post Body", "Post Summary", "Main Image", "Featured", "Author"]);
    expect(m.dropped).toEqual(["Collection ID", "Locale ID", "Item ID", "Archived", "Draft", "Created On", "Updated On"]);
    expect(m.table?.rows[0]?.slice(4)).toEqual([
      "Most single-storey extensions take eight to twelve months, from first sketch to moving back in.",
      "https://cdn.prod.website-files.com/65f0a1b2c3d4e5f6a7b8c9aa/65f0a1b2c3d4e5f6a7b8c9ab_kew-extension.jpg", "true", "mara-halden",
    ]);
  });

  it("cleans Webflow rich text: no ids, classes, spacer paragraphs or embeds, links inside the site kept", () => {
    const m = sample();
    const first = m.posts[0]?.body ?? "";
    expect(first).not.toMatch(/id=|role=|class=|style=|\u200d/);
    expect(first).toBe('<h2>Plan for eight to twelve months</h2><p>Most single-storey extensions take <strong>eight to twelve months</strong> from first sketch to moving back in.</p><ul><li>Design and planning: three to four months</li><li>Building work: four to six months</li></ul><p>See <a href="/projects/kew-timber-extension">the Kew extension</a> for a real timeline.</p>');
    expect(m.posts[1]?.body).toContain('<p><a href="https://www.youtube.com/embed/halden-loft-tour">https://www.youtube.com/embed/halden-loft-tour</a></p>');
    expect(m.posts[1]?.body).not.toMatch(/<figure|<iframe|<div/);
    expect(m.posts[2]?.body.endsWith("<p>We prepare the drawings and handle the applications.</p>")).toBe(true);
    expect(m.posts[0]?.source).toContain('<p id="">');
  });

  it("keeps an image figure without the wrapper Webflow adds, and never a script link", () => {
    const html = '<figure class="w-richtext-figure-type-image" style="max-width:800px" data-rt-type="image"><div><img src="https://cdn.example/a.jpg" loading="lazy" alt="Oak frame"></div><figcaption>The frame</figcaption></figure><p><a href="javascript:alert(1)">x</a> <a href="//evil.example/x">y</a></p>';
    expect(cleanHtml(html, "", true).html).toBe('<figure><img src="https://cdn.example/a.jpg" alt="Oak frame"><figcaption>The frame</figcaption></figure><p>x <a href="https://evil.example/x">y</a></p>');
  });

  it("uses the video address behind Webflow's embed service", () => {
    const src = "https://cdn.embedly.com/widgets/media.html?src=https%3A%2F%2Fwww.youtube.com%2Fembed%2Fabc&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Dabc&type=text%2Fhtml";
    expect(cleanHtml(`<figure><div><iframe src="${src}"></iframe></div></figure>`).html).toBe('<p><a href="https://www.youtube.com/watch?v=abc">https://www.youtube.com/watch?v=abc</a></p>');
  });

  it("rewrites Webflow dates to ISO in UTC, whatever the time zone of the export", () => {
    expect(webflowDate("Tue Mar 05 2024 10:02:11 GMT+0000 (Coordinated Universal Time)")).toBe("2024-03-05T10:02:11.000Z");
    expect(webflowDate("Mon Sep 02 2024 09:15:00 GMT+0100 (British Summer Time)")).toBe("2024-09-02T08:15:00.000Z");
    expect(webflowDate("Sun Dec 31 2023 20:30:00 GMT-0500 (Eastern Standard Time)")).toBe("2024-01-01T01:30:00.000Z");
    expect(webflowDate("March 5")).toBe("");
    const m = sample();
    expect(m.table?.rows.map((r) => r[2])).toEqual(["2024-03-05T10:02:11.000Z", "2024-05-18T14:21:30.000Z", "2024-09-02T08:15:00.000Z"]);
    expect(m.posts[0]?.date).toBe("2024-03-05T10:02:11.000Z");
  });

  it("keeps slugs exactly as Webflow has them and separates items that share one", () => {
    const m = convertWebflow(file("Name,Slug\nOne,my_item\nTwo,my_item\nCaf\u00e9 life,"));
    expect(m.posts.map((p) => p.slug)).toEqual(["my_item", "my_item-2", "cafe-life"]);
    expect(m.table?.rows.map((r) => r[0])).toEqual(["my_item", "my_item-2", "cafe-life"]);
  });

  it("converts a collection with no rich text, such as authors, field by field", () => {
    const m = convertWebflow(file('Name,Slug,Item ID,Role,Photo,Order,Phone\nMara Halden,mara-halden,1,Director,https://cdn.example/mara.png,-1,+44 20 7946 0000\n"=cmd()",x,2,@role,,2,', "Halden - Authors.csv"));
    expect(m.table?.columns).toEqual(["Slug", "Title", "Role", "Photo", "Order", "Phone"]);
    expect(m.posts[0]).toMatchObject({ body: "", image: "https://cdn.example/mara.png", imageCount: 1 });
    expect(m.posts[0]?.fields).toEqual([["Role", "Director"], ["Photo", "https://cdn.example/mara.png"], ["Order", "-1"], ["Phone", "+44 20 7946 0000"]]);
    // Numbers and phone numbers stay as they are; anything a spreadsheet would run as a formula is neutralised.
    const csv = toTableCsv(m.table ?? { columns: [], rows: [] });
    expect(csv.split("\r\n")[1]).toBe('"mara-halden","Mara Halden","Director","https://cdn.example/mara.png","-1","+44 20 7946 0000"');
    expect(csv.split("\r\n")[2]).toBe(`"x","'=cmd()","@role","","2",""`);
  });

  it("keeps Name when the collection already has a Title field, and drops an empty Published On", () => {
    const m = convertWebflow(file("Name,Slug,Published On,Title\nA,a,,Dr"));
    expect(m.table?.columns).toEqual(["Slug", "Name", "Title"]);
    expect(m.dropped).toEqual(["Published On"]);
  });

  it("exports the main language only on a translated site", () => {
    const m = convertWebflow(file("Name,Slug,Locale ID\nHello,hello,en1\nOl\u00e1,hello,pt1\nBye,bye,en1"));
    expect(m.posts.map((p) => p.title)).toEqual(["Hello", "Bye"]);
    expect(m.otherLocales).toBe(1);
  });

  it("writes one row per item under the cleaned column names, and the same items as JSON", () => {
    const m = sample();
    const table = m.table ?? { columns: [], rows: [] };
    const rows = parseCsv(toTableCsv(table));
    expect(rows).toHaveLength(4);
    expect(rows[0]).toEqual(table.columns);
    expect(rows[1]?.[3]).toBe(m.posts[0]?.body);
    const json = JSON.parse(toTableJson("Blog Posts", table));
    expect(json.collection).toBe("Blog Posts");
    expect(json.items[2]).toMatchObject({ Slug: "what-an-architect-does", Title: "What an architect does at each stage", Featured: "false", Author: "jon-reyes" });
  });

  it("lists the other fields of an item in the preview, escaped", () => {
    const [p] = convertWebflow(file('Name,Slug,Role,Bio\nA,a,"<b>Lead</b>","<p>Hi</p>"')).posts;
    if (!p) throw new Error("no item");
    const doc = previewDocument(p, { text: "black", soft: "gray", line: "silver", fill: "white", page: "white" });
    expect(doc).toContain('<table class="fields"><tr><th>Role</th><td>&lt;b&gt;Lead&lt;/b&gt;</td></tr></table><p>Hi</p>');
  });
});

describe("migrator accuracy", () => {
  it("leaves ordinary text alone in the import file and still neutralises formulas", () => {
    for (const v of ["+10 tips for a loft", "- a quiet house", "@halden", "-1"]) expect(importSafe(v)).toBe(v);
    for (const v of ["=1+1", "@SUM(A1)", "+cmd|' /C calc'!A0", '-HYPERLINK("https://x.example")', "+'[x.xls]S'!A1"]) expect(importSafe(v)).toBe(`'${v}`);
    expect(toWebflowCsv(migrate(wxr(post("+10 tips", "tips", "<p>Hi</p>"))).posts)).toContain('"+10 tips"');
  });

  it("reads items with attributes and terms in single quotes", () => {
    const xml = wxr(post("A", "a", "<p>Hi</p>", "<category domain='category' nicename='x'>News</category>").replace("<item>", '<item rdf:about="x">'));
    expect(migrate(xml).posts[0]).toMatchObject({ title: "A", categories: ["News"] });
  });

  it("keeps a written excerpt whole", () => {
    const excerpt = "A long summary written by hand. ".repeat(10).trim();
    expect(migrate(wxr(post("A", "a", "<p>Hi</p>", `<excerpt:encoded><![CDATA[${excerpt}]]></excerpt:encoded>`))).posts[0]?.summary).toBe(excerpt);
  });

  it("lists a redirect for each address that changes, and none that would loop", () => {
    const at = (link: string) => `<link>https://old.example${link}</link>`;
    const { posts } = migrate(wxr(post("A", "a", "x", at("/2024/03/a/")) + post("B", "b", "x", at("/blog/b/")) + post("C", "c", "x", at("/?p=3")) + post("Caf\u00e9", "caf%c3%a9", "x", at("/caf%c3%a9/"))));
    expect(posts.map((p) => p.slug)).toEqual(["a", "b", "c", "cafe"]);
    expect(posts.map((p) => p.slugChanged)).toEqual([false, false, false, true]);
    const rows = redirectsFor(posts, "https://new.example/blog/");
    expect(rows).toEqual([{ from: "/2024/03/a", to: "/blog/a" }, { from: "/caf%c3%a9", to: "/blog/cafe" }]);
    expect(toRedirectsCsv(rows, "framer").split("\r\n").slice(0, 2)).toEqual(["from,to", "/2024/03/a,/blog/a"]);
    expect(redirectsFor(posts, "/")[0]).toEqual({ from: "/2024/03/a", to: "/a" });
  });

  it("takes the largest language first even when a translation is listed first, and exports the one chosen", () => {
    const f = parseWebflowCsv("Name,Slug,Locale ID\nOl\u00e1,hello,pt1\nHello,hello,en1\nBye,bye,en1", "S - Posts.csv");
    expect(webflowLocales([f]).map((l) => l.id)).toEqual(["en1", "pt1"]);
    expect(convertWebflow(f).posts.map((p) => p.title)).toEqual(["Hello", "Bye"]);
    expect(convertWebflow(f, "pt1").posts.map((p) => p.title)).toEqual(["Ol\u00e1"]);
    expect(webflowTypes([f], "pt1")[0]?.count).toBe(1);
  });

  it("keeps rich text images without a domain, counts them and never requests them in the preview", () => {
    const m = convertWebflow(parseWebflowCsv('Name,Slug,Body\nA,a,"<p>Hi</p><img alt=""x"" src=""/files/a.jpg"">"', "S - Posts.csv"));
    expect(m.posts[0]?.body).toContain('src="/files/a.jpg"');
    expect(m).toMatchObject({ relativeImages: 1 });
    const p = m.posts[0];
    if (!p) throw new Error("no item");
    expect(previewDocument(p, { text: "a", soft: "a", line: "a", fill: "a", page: "a" })).not.toContain("/files/a.jpg");
  });

  it("recognises images without a file ending by the field name, but not ordinary links", () => {
    const image = (field: string, v: string) => convertWebflow(parseWebflowCsv(`Name,Slug,${field}\nA,a,${v}`, "S - P.csv")).posts[0]?.image;
    expect(image("Main Image", "https://images.example/abc?w=800")).toBe("https://images.example/abc?w=800");
    expect(image("Website", "https://client.example/about")).toBe("");
    expect(image("Logo Link", "https://client.example")).toBe("");
  });

  it("leaves password-protected items out and counts them", () => {
    const xml = wxr(post("Open", "open", "<p>a</p>", "<wp:post_password></wp:post_password>") + post("Secret", "secret", "<p>b</p>", "<wp:post_password><![CDATA[hunter2]]></wp:post_password>"));
    const m = migrate(xml);
    expect(m.posts.map((p) => p.title)).toEqual(["Open"]);
    expect(m.skipped.locked).toBe(1);
    expect(contentTypes(parseWxr(xml).items)[0]?.count).toBe(1);
  });

  it("joins a path to the domain when WordPress lives in a folder", () => {
    expect(cleanHtml('<img src="/wp-content/a.jpg"><p><a href="/about">x</a></p>', "https://old.example/blog").html)
      .toBe('<p><img src="https://old.example/wp-content/a.jpg"></p><p><a href="https://old.example/about">x</a></p>');
  });

  it("takes the real picture of a lazy-loaded image over its stand-in", () => {
    for (const attr of ["data-src", "data-lazy-src"]) {
      expect(cleanHtml(`<img src="https://old.example/blank.gif" ${attr}="https://old.example/real.jpg">`).images).toEqual(["https://old.example/real.jpg"]);
    }
    expect(cleanHtml('<img src="https://old.example/a.jpg" data-src="data:image/gif;base64,x">').images).toEqual(["https://old.example/a.jpg"]);
  });

  it("keeps code samples and bracketed words in a sentence, and still removes real shortcodes", () => {
    const code = '<pre><code>[gallery ids="1"] $a[user_id] [x_y]</code></pre>';
    expect(stripShortcodes(code)).toBe(code);
    expect(stripShortcodes("<p>Use [user_id] or [set x=1] here</p>")).toBe("<p>Use [user_id] or [set x=1] here</p>");
    expect(stripShortcodes("Type [[gallery]] to add one")).toBe("Type [gallery] to add one");
    expect(stripShortcodes("<p>[recent_posts]</p>\n[my-slider id=4]\nText [button url=\"/x\"]Go[/button]")).toBe("<p></p>\n\nText Go");
  });

  it("decodes raw HTML blocks from WPBakery and still cleans them", () => {
    const raw = btoa(encodeURIComponent("<p onclick='x()'>Caf\u00e9</p><script>x()</script>"));
    expect(cleanHtml(`[vc_row][vc_raw_html]${raw}[/vc_raw_html][vc_raw_js]${raw}[/vc_raw_js][/vc_row]`).html).toBe("<p>Caf\u00e9</p>");
  });

  it("counts links to pages on the same Webflow site", () => {
    const m = convertWebflow(parseWebflowCsv('Name,Slug,Body\nA,a,"<p><a href=""/work/kew"">k</a> <a href=""https://x.example"">x</a></p>"', "S - Posts.csv"));
    expect(m.siteLinks).toEqual({ count: 1, example: "/work/kew" });
  });

  it("counts links that point back to the old WordPress site, written in full or as a path", () => {
    const m = migrate(wxr(post("A", "a", '<p><a href="/about">a</a> <a href="https://www.old.example/b">b</a> <a href="https://x.example">x</a> <a href="mailto:a@old.example">m</a></p>')));
    expect(m.siteLinks).toEqual({ count: 2, example: "https://old.example/about" });
    expect(m.posts[0]?.lost).toEqual({ images: 0, links: 0 });
  });

  it("finds the site address elsewhere when the export leaves it empty", () => {
    const item = (link: string) => `<item><title>A</title>${link}<wp:status>publish</wp:status><content:encoded><![CDATA[<img src="/a.png">]]></content:encoded></item>`;
    const file = (head: string, link = "") => `<rss><channel><title>S</title><link></link>${head}${item(link)}</channel></rss>`;
    expect(migrate(file("<wp:base_blog_url>https://one.example/blog</wp:base_blog_url>")).posts[0]?.image).toBe("https://one.example/a.png");
    expect(migrate(file("", "<link>https://two.example/2024/a/</link>")).posts[0]?.image).toBe("https://two.example/a.png");
  });

  it("reports images and links it could not keep, but not jumps inside the page", () => {
    const m = migrate(wxr(post("A", "a", '<p>t <a href="#top">top</a> <a href="about.html">about</a></p><img src="data:image/gif;base64,x"><img src="https://old.example/ok.jpg">')));
    expect(m.posts[0]?.lost).toEqual({ images: 1, links: 1 });
    expect(m.posts[0]?.body).toContain("about");
  });

  it("reads lazy images from data-original and takes the largest of a srcset", () => {
    expect(cleanHtml('<img src="https://o.example/blank.gif" data-original="https://o.example/real.jpg">').images).toEqual(["https://o.example/real.jpg"]);
    expect(cleanHtml('<img src="data:image/gif;base64,x" data-srcset="https://o.example/s.jpg 300w, https://o.example/l.jpg 1024w">').images).toEqual(["https://o.example/l.jpg"]);
  });
});
