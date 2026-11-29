import { describe, expect, it } from "vitest";
import { soloBlocked } from "@/lib/seats";
import { friendlyError } from "@/lib/lockcopy";

describe("choosing Solo with a team", () => {
  it("allows Solo for the owner alone", () => expect(soloBlocked(1, 0)).toBe(false));
  it("blocks Solo with 3 users from the trial", () => expect(soloBlocked(3, 0)).toBe(true));
  it("blocks Solo while an invite is pending", () => expect(soloBlocked(1, 1)).toBe(true));
  it("explains the block in plain English", () => expect(friendlyError(new Error("solo_seats"))).toMatch(/Solo plan includes 1 user/));
});
