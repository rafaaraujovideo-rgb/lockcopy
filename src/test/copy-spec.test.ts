import { describe, expect, it } from "vitest";
import { clampLimit, cleanSpec, moveSpecSection, parseSpec, sectionTotal, specToMarkdown, MAX_LIMIT, MAX_SECTIONS } from "@/lib/copy-spec";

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

describe("section ordering", () => {
  const sections = [
    { id: 1, title: "Hero", fields: [{ label: "Headline", max: 60 }] },
    { id: 2, title: "About", fields: [{ label: "Story", max: 120 }] },
  ];
  it("moves sections without changing their fields and exports in the new order", () => {
    const moved = moveSpecSection(sections, 2, -1);
    expect(moved.map((s) => s.id)).toEqual([2, 1]);
    expect(moved[0]).toBe(sections[1]);
    expect(parseSpec(moved)?.map((s) => s.title)).toEqual(["About", "Hero"]);
    expect(specToMarkdown("", moved).indexOf("## About")).toBeLessThan(specToMarkdown("", moved).indexOf("## Hero"));
    expect(moveSpecSection(moved, 2, 1)).toEqual(sections);
    expect(sections.map((s) => s.id)).toEqual([1, 2]);
  });
  it("does not move beyond either end or move an unknown section", () => {
    expect(moveSpecSection(sections, 1, -1)).toBe(sections);
    expect(moveSpecSection(sections, 2, 1)).toBe(sections);
    expect(moveSpecSection(sections, 99, 1)).toBe(sections);
  });
});
