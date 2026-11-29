import { describe, expect, it } from "vitest";
import { TESTIMONIALS, visibleTestimonials } from "@/lib/testimonials";

describe("testimonials", () => {
  it("ships no invented quotes", () => expect(TESTIMONIALS).toEqual([]));
  it("hides the section with no quotes", () => expect(visibleTestimonials([])).toEqual([]));
  it("shows at most three named quotes", () => {
    const t = { quote: "q", name: "n", role: "r" };
    expect(visibleTestimonials([t, t, t, t, { ...t, name: " " }])).toHaveLength(3);
  });
});
