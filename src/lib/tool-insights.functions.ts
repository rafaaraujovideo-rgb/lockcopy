import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { FEEDBACK_KINDS, IMPORT_TARGETS, labelImport, TOOL_EVENTS, TOOL_FEEDBACK_MAX, TOOL_IDS } from "@/lib/tool-insights";

/**
 * Public on purpose: the free tools have no accounts. It accepts only a tool and an event name from fixed lists,
 * adds one to a daily counter and returns nothing about anyone.
 */
export const trackToolEvent = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ tool: z.enum(TOOL_IDS), event: z.enum(TOOL_EVENTS) }).parse(d))
  .handler(async ({ data }) => {
    try {
      const { getRequestHeader } = await import("@tanstack/react-start/server");
      const { isAutomated, recordToolEvent } = await import("@/lib/tool-insights.server");
      if (!isAutomated(getRequestHeader("user-agent"))) await recordToolEvent(data.tool, data.event);
    } catch (e) {
      console.error("Tool usage was not recorded", e);
    }
    return { ok: true };
  });

/**
 * Public on purpose. Spam is held back by a hidden field people never fill and by a per-connection
 * and sitewide limit enforced in the database.
 */
export const sendToolFeedback = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      tool: z.enum(TOOL_IDS),
      kind: z.enum(FEEDBACK_KINDS),
      message: z.string().trim().min(3).max(TOOL_FEEDBACK_MAX),
      target: z.enum(IMPORT_TARGETS).optional(),
      email: z.union([z.literal(""), z.string().trim().email().max(255)]).optional(),
      website: z.string().max(200).optional(),
    }).parse(d),
  )
  .handler(async ({ data }): Promise<{ result: "ok" | "limited" | "failed" }> => {
    // Filled only by scripts: answer as if it worked and keep nothing.
    if (data.website) return { result: "ok" };
    try {
      const { getRequestHeader, getRequestIP } = await import("@tanstack/react-start/server");
      const { saveToolFeedback } = await import("@/lib/tool-insights.server");
      const ip = getRequestHeader("cf-connecting-ip") ?? getRequestIP({ xForwardedFor: true }) ?? "unknown";
      const result = await saveToolFeedback({ tool: data.tool, kind: data.kind, message: labelImport(data.message, data.target), ip, ...(data.email ? { email: data.email } : {}) });
      return { result };
    } catch (e) {
      console.error("Tool feedback failed", e);
      return { result: "failed" };
    }
  });
