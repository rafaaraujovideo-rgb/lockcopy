import { parseFrom } from "@/lib/notify-flush.server";

/** Existing project-owned Brevo key; no workspace connector is used here. */
export async function sendTeamInvite(invite: { email: string; token: string; org_name: string }) {
  const origin = (process.env["APP_URL"] ?? "").trim() || "https://lockcopy.com";
  const link = `${origin.replace(/\/$/, "")}/join/${invite.token}`;
  const apiKey = (process.env["BREVO_API_KEY"] ?? "").trim();
  if (!apiKey) return { link, emailed: false };
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: parseFrom((process.env["EMAIL_FROM"] ?? "").trim() || "Lockcopy <notify@lockcopy.com>"),
        to: [{ email: invite.email }],
        subject: `Join ${invite.org_name} on Lockcopy`,
        textContent: `Hi,\n\n${invite.org_name} invited you to join their team on Lockcopy. Use ${invite.email} to sign in or create an account, then accept the invite here:\n\n${link}\n\nThis invite expires in 14 days.`,
      }),
    });
    if (!res.ok) console.error("Team invite delivery failed", res.status, await res.text());
    return { link, emailed: res.ok };
  } catch (error) {
    console.error("Team invite delivery failed", error);
    return { link, emailed: false };
  }
}
