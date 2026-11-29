import { describe, expect, it } from "vitest";
import { readableTextOn } from "@/lib/color";

describe("readableTextOn", () => {
  it("uses white text on dark brand colors", () => { expect(readableTextOn("#2f3e5c")).toBe("#ffffff"); });
  it("uses dark text on light brand colors", () => { expect(readableTextOn("#f5e050")).toBe("#1a1f2b"); expect(readableTextOn("#a3e635")).toBe("#1a1f2b"); });
});
