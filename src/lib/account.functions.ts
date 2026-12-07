import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Deletes the signed-in user's account. Agencies they share with teammates block it
 * (hand over first); agencies they run alone are deleted with their requests and files,
 * unless a paid plan is still running (cancel in Billing first).
 */
export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ confirmEmail: z.string().trim().toLowerCase().max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { createAdminSupabase } = await import("@/integrations/supabase/client.server");
    const admin = createAdminSupabase() as unknown as { from: (t: string) => any; storage: any; auth: any };

    const { data: u } = await admin.auth.admin.getUserById(userId);
    const email = String(u?.user?.email ?? "").toLowerCase();
    if (!email || email !== data.confirmEmail) throw new Error("Type your email exactly to confirm.");

    const { data: mine } = await admin.from("org_members").select("org_id, role").eq("user_id", userId);
    const soloOrgs: string[] = [];
    for (const m of (mine ?? []) as { org_id: string; role: string }[]) {
      const { count } = await admin.from("org_members").select("id", { count: "exact", head: true }).eq("org_id", m.org_id);
      if ((count ?? 0) > 1) {
        if (m.role === "owner") throw new Error("Your agency has teammates. Remove them in Team before deleting your account.");
        continue;
      }
      const { data: org } = await admin.from("organizations").select("subscription_status, stripe_subscription_id").eq("id", m.org_id).maybeSingle();
      if (org?.stripe_subscription_id && ["active", "past_due", "trialing"].includes(org.subscription_status)) {
        throw new Error("Cancel your paid plan in Billing before deleting your account.");
      }
      soloOrgs.push(m.org_id);
    }

    for (const orgId of soloOrgs) {
      const { data: files } = await admin.from("submission_files").select("storage_path, webp_storage_path").eq("org_id", orgId);
      const paths = ((files ?? []) as { storage_path: string; webp_storage_path: string | null }[]).flatMap((f) => [f.storage_path, f.webp_storage_path]).filter((p): p is string => !!p && p.startsWith(`${orgId}/`) && !p.includes(".."));
      const { data: logos } = await admin.storage.from("brand-logos").list(orgId);
      // Delete the agency first: if that fails, the client's files are still there.
      const { error } = await admin.from("organizations").delete().eq("id", orgId);
      if (error) {
        console.error("deleteAccount: agency delete failed", error.message);
        throw new Error("Could not delete your agency. Try again in a moment.");
      }
      for (let i = 0; i < paths.length; i += 100) await admin.storage.from("client-uploads").remove(paths.slice(i, i + 100));
      if (logos?.length) await admin.storage.from("brand-logos").remove(logos.map((l: { name: string }) => `${orgId}/${l.name}`));
    }

    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw new Error("Could not delete your account. Try again in a moment.");
    return { ok: true };
  });
