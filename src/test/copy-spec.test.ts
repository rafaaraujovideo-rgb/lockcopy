import { describe, expect, it } from "vitest";
import { clampLimit, cleanSpec, parseSpec, sectionTotal, specToMarkdown, MAX_LIMIT, MAX_SECTIONS } from "@/lib/copy-spec";

describe("copy spec generator", () => {
  it("keeps limits between 1 and the maximum", () => {
    expect(clampLimit(60)).toBe(60);
    expect(clampLimit("140")).toBe(140);
    expect(clampLimit(0)).toBe(1);
    expect(clampLimit(-5)).toBe(1);
    expect(clampLimit("abc")).toBe(1);
    expect(clampLimit(99999)).toBe(MAX_LIMIT);
  });

  it("writes one checklist line per named field with its limit", () => {
    const md = specToMarkdown("Halden Architects", [
      { title: "Hero", fields: [{ label: "Headline", max: 60 }, { label: "Subheadline", max: 140 }] },
    ]);
    expect(md).toContain("# Halden Architects: website copy spec");
    expect(md).toContain("## Hero\n- [ ] Headline (max 60 characters)\n- [ ] Subheadline (max 140 characters)");
  });

  it("leaves unnamed fields and empty sections out of the brief", () => {
    const sections = [
      { title: "Hero", fields: [{ label: "  ", max: 60 }, { label: "Headline", max: 60 }] },
      { title: "Empty", fields: [{ label: "", max: 10 }] },
    ];
    expect(cleanSpec(sections)).toEqual([{ title: "Hero", fields: [{ label: "Headline", max: 60 }] }]);
    expect(specToMarkdown("", sections)).not.toContain("Empty");
  });

  it("adds up the characters a section asks for", () => {
    expect(sectionTotal({ title: "Hero", fields: [{ label: "a", max: 60 }, { label: "b", max: 140 }, { label: "c", max: 24 }] })).toBe(224);
  });

  it("drops malformed specs from a URL instead of trusting them", () => {
    expect(parseSpec("nope")).toBeUndefined();
    expect(parseSpec([{ title: "Hero", fields: [{ label: "Headline", max: "60" }] }])).toBeUndefined();
    expect(parseSpec([{ title: "Hero", fields: [{ label: "Headline", max: 999999 }, { label: 3, max: 4 }] }])).toEqual([
      { title: "Hero", fields: [{ label: "Headline", max: MAX_LIMIT }] },
    ]);
    const many = Array.from({ length: 40 }, (_, i) => ({ title: `S${i}`, fields: [{ label: "x", max: 10 }] }));
    expect(parseSpec(many)).toHaveLength(MAX_SECTIONS);
  });
});
