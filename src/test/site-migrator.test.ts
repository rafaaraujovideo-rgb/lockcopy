import { describe, expect, it } from "vitest";
import {
  FRAMER_COLUMNS, SAMPLE_EXPORT, WEBFLOW_COLUMNS,
  cleanHtml, contentTypes, convert, migrate, parseWxr, previewDocument, specFromPosts, stripShortcodes, toFramerCsv, toJson, toWebflowCsv,
} from "@/lib/site-migrator";

const wxr = (items: string) => `<rss version="2.0"><channel><title>Old site</title><link>https://old.example/</link>${items}</channel></rss>`;
const post = (title: string, slug: string, content: string, extra = "") =>
  `<item><title>${title}</title><wp:post_name>${slug}</wp:post_name><wp:status>publish</wp:status><wp:post_type>post</wp:post_type>${extra}<content:encoded><![CDATA[${content}]]></content:encoded></item>`;

describe("site migrator", () => {
  it("exports only published posts and counts what it left out", () => {
    const m = migrate(SAMPLE_EXPORT);
    expect(m.posts.map((p) => p.slug)).toEqual(["how-long-does-a-house-extension-take", "loft-conversion-planning-permission", "what-an-architect-does"]);
    expect(m.skipped).toEqual({ unpublished: 1, pages: 1 });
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
