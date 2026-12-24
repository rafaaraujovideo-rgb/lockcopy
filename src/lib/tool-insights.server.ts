import { createAdminSupabase } from "@/integrations/supabase/client.server";
import { ADMIN_EMAIL } from "@/lib/admin";
import { parseFrom } from "@/lib/notify-flush.server";
import { TOOL_LABEL, type FeedbackKind, type ToolEvent, type ToolId } from "@/lib/tool-insights";

type RpcClient = { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }> };

const AUTOMATED = /bot|crawl|spider|slurp|headless|lighthouse|externalhit|preview|monitor|curl|wget|python|scrapy|httpclient/i;

/** Crawlers and scripts are left out of the counts, so the numbers stay close to real visitors. */
export function isAutomated(userAgent: string | null | undefined) {
  return !userAgent || AUTOMATED.test(userAgent);
}

/** Keyed one-way hash of a connection for one UTC day. The address itself is never stored. */
export async function senderHash(ip: string, secret: string, day: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`tool-feedback:${day}:${ip}`));
  return Array.from(new Uint8Array(sig).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function recordToolEvent(tool: ToolId, event: ToolEvent) {
  const db = createAdminSupabase() as unknown as RpcClient;
  const { error } = await db.rpc("track_tool_event", { _tool: tool, _event: event });
  if (error) console.error("Tool usage was not recorded", error.message);
}

export type ToolFeedbackInput = { tool: ToolId; kind: FeedbackKind; message: string; email?: string; ip: string };

/** Saves the message behind the database's rate limit, then emails it to the owner. */
export async function saveToolFeedback(input: ToolFeedbackInput): Promise<"ok" | "limited" | "failed"> {
  const secret = (process.env["LOCKCOPY_DB_SECRET_KEY"] ?? process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "").trim();
  if (!secret) { console.error("Tool feedback is not configured"); return "failed"; }
  const sender = await senderHash(input.ip, secret, new Date().toISOString().slice(0, 10));
  const db = createAdminSupabase() as unknown as RpcClient;
  const { data, error } = await db.rpc("submit_tool_feedback", {
    _tool: input.tool, _kind: input.kind, _message: input.message, _email: input.email ?? null, _sender: sender,
  });
  if (error) { console.error("Tool feedback was not saved", error.message); return "failed"; }
  if (data !== "ok") return "limited";

  const apiKey = (process.env["BREVO_API_KEY"] ?? "").trim();
  if (apiKey) {
    const label = TOOL_LABEL[input.tool];
    await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: parseFrom((process.env["EMAIL_FROM"] ?? "").trim() || "Lockcopy <notify@lockcopy.com>"),
        to: [{ email: ADMIN_EMAIL }],
        ...(input.email ? { replyTo: { email: input.email } } : {}),
        subject: `Free tool feedback (${input.kind}): ${label}`,
        textContent: `${input.message}\n\nTool: ${label}\nFrom: ${input.email ?? "no email given"}\n\n${input.email ? "You can reply to this email to get back to them." : "They left no email, so there is nobody to reply to."}`,
      }),
    }).catch((e) => { console.error("Tool feedback email failed", e); });
  }
  return "ok";
}
