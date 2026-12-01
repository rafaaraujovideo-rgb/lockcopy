import { describe, expect, it } from "vitest";
import { measureState } from "@/components/spec";

describe("measureState", () => {
  it("is within below 90% of the limit", () => expect(measureState(50, 70)).toBe("within"));
  it("is near from 90% of the limit", () => expect(measureState(63, 70)).toBe("near"));
  it("is over past the limit", () => expect(measureState(71, 70)).toBe("over"));
});
