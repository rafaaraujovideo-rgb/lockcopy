import { describe, expect, it } from "vitest";
import { currencyForTimeZone, money } from "@/lib/currency";

describe("currency by location", () => {
  it("shows euros in Europe", () => expect(currencyForTimeZone("Europe/Lisbon")).toBe("EUR"));
  it("shows dollars elsewhere", () => expect(currencyForTimeZone("America/New_York")).toBe("USD"));
  it("falls back to dollars", () => expect(currencyForTimeZone(undefined)).toBe("USD"));
  it("formats the symbol", () => expect(money(19, "EUR")).toBe("€19"));
});
