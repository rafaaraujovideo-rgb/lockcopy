import { describe, expect, it } from "vitest";
import { trialNoticeFor } from "@/lib/trial-emails";

const now = new Date("2026-12-01T09:00:00Z");
const org = (ends: string, extra = {}) => ({ subscription_status: "trialing", stripe_subscription_id: null, trial_ends_at: ends, ...extra });

describe("trial notices", () => {
  it("warns 3 days before the trial ends", () => expect(trialNoticeFor(org("2026-12-04T15:00:00Z"), now)).toBe("trial_ending_3d"));
  it("tells the agency once the trial has ended", () => expect(trialNoticeFor(org("2026-12-01T05:00:00Z"), now)).toBe("trial_ended"));
  it("sends nothing when a card was added", () => expect(trialNoticeFor(org("2026-12-04T15:00:00Z", { stripe_subscription_id: "sub_1" }), now)).toBeNull());
  it("sends nothing on other days", () => expect(trialNoticeFor(org("2026-12-08T15:00:00Z"), now)).toBeNull());
});
