/** Account notices about the end of a card-less trial: 3 days before and on the day it ends. */
export type TrialOrg = {
  subscription_status: string;
  stripe_subscription_id: string | null;
  trial_ends_at: string | null;
};

const DAY = 864e5;

/** "trial_ending_3d", "trial_ended" or null for this org on this UTC day. */
export function trialNoticeFor(o: TrialOrg, now: Date): "trial_ending_3d" | "trial_ended" | null {
  if (o.subscription_status !== "trialing" || o.stripe_subscription_id || !o.trial_ends_at) return null;
  const end = Date.parse(o.trial_ends_at);
  const today = Date.parse(now.toISOString().slice(0, 10) + "T00:00:00Z");
  const endDay = Date.parse(new Date(end).toISOString().slice(0, 10) + "T00:00:00Z");
  const diff = Math.round((endDay - today) / DAY);
  if (diff === 3) return "trial_ending_3d";
  if (diff <= 0 && diff >= -1 && end <= now.getTime()) return "trial_ended";
  return null;
}

export function trialEmail(kind: "trial_ending_3d" | "trial_ended", agency: string, endsAt: string, billingUrl: string) {
  const date = new Date(endsAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  if (kind === "trial_ending_3d") {
    return {
      subject: `Your Lockcopy trial ends on ${date}`,
      body: `Hi,\n\nThe trial for ${agency} ends on ${date}. After that, new requests and client links stop working until a plan is chosen. Your requests and files stay saved.\n\nChoose a plan: ${billingUrl}\n\nLockcopy`,
    };
  }
  return {
    subject: "Your Lockcopy trial has ended",
    body: `Hi,\n\nThe trial for ${agency} ended on ${date}. Client links are paused and your requests and files stay saved. Choose a plan to continue where you left off.\n\nChoose a plan: ${billingUrl}\n\nLockcopy`,
  };
}
