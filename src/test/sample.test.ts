import { describe, expect, it } from "vitest";
import { sampleAnswer } from "@/lib/sample";

describe("sampleAnswer", () => {
  it("never exceeds the field's character limit", () => {
    for (const limit of [5, 12, 30, 60]) expect(sampleAnswer("About us", true, limit).length).toBeLessThanOrEqual(limit);
  });
  it("is never empty", () => {
    expect(sampleAnswer("Anything", false, 3).length).toBeGreaterThan(0);
  });
});
