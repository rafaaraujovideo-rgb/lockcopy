import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { FAQS, faqSchema } from "@/lib/faq";
import { llmsText } from "@/lib/llms";
import { SEO_TEMPLATES } from "@/lib/seo-templates";

const BASE = "https://lockcopy.com";

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? routeFiles(full) : /\.tsx$/.test(name) ? [full] : [];
  });
}

/** Public pages listed in the sitemap, as URL paths. Sign-in is not content. */
function sitemapPaths(): string[] {
  return routeFiles("src/routes")
    .filter((file) => /staticData: \{ sitemap: true \}/.test(readFileSync(file, "utf8")))
    .map((file) => file.replace(/\\/g, "/").replace(/^src\/routes/, "").replace(/\.tsx$/, "").replace(/\/index$/, "/"))
    .filter((path) => !path.includes("$") && path !== "/login");
}

describe("AI-readable site summary (/llms.txt)", () => {
  const text = llmsText(BASE);

  it("links every public page in the sitemap", () => {
    const paths = sitemapPaths();
    expect(paths.length).toBeGreaterThan(15);
    const missing = paths.filter((path) => !text.includes(`(${BASE}${path})`));
    expect(missing).toEqual([]);
  });

  it("links every free template", () => {
    for (const t of SEO_TEMPLATES) expect(text).toContain(`(${BASE}/templates/${t.slug})`);
  });

  it("never links private areas", () => {
    for (const path of ["/app", "/c/", "/join/", "/api/", "/reset-password"]) expect(text).not.toContain(`(${BASE}${path}`);
  });

  it("states the plan prices and trial the landing page shows", () => {
    expect(text).toContain("Solo plan: $19 per month or $190 per year, 15 active requests, 1 user, 5 GB of files.");
    expect(text).toContain("Agency plan: $39 per month or $390 per year, 50 active requests, 5 users, 20 GB of files.");
    expect(text).toContain("14 days on the full Agency plan, no credit card needed");
  });

  it("follows the llms.txt layout: one title, a summary quote, then link sections", () => {
    const lines = text.split("\n");
    expect(lines[0]).toBe("# Lockcopy");
    expect(lines[2]?.startsWith("> ")).toBe(true);
    expect(lines.filter((l) => l.startsWith("# "))).toHaveLength(1);
    expect(lines.filter((l) => l.startsWith("## "))).toEqual(["## Product", "## Free tools", "## Guides", "## Free templates", "## Comparisons", "## Optional"]);
  });
});

describe("Landing FAQ structured data", () => {
  it("carries exactly the questions and answers shown on the page", () => {
    const schema = faqSchema();
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(FAQS);
    expect(FAQS.length).toBeGreaterThan(0);
  });

  it("is attached to the landing page head", () => {
    expect(readFileSync("src/routes/index.tsx", "utf8")).toContain("JSON.stringify(faqSchema())");
  });
});
