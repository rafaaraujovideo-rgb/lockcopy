import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const API = "https://api.webflow.com/v2";
const FILE_REF = "lockcopy-file:";

async function wf(token: string, path: string, init?: RequestInit) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, accept: "application/json", "content-type": "application/json" },
  });
  const body = await res.text();
  if (!res.ok) {
    console.error(`Webflow ${path} [${res.status}]: ${body}`);
    let m = "";
    try { m = JSON.parse(body).message ?? ""; } catch { /* not json */ }
    if (res.status === 401) throw new Error("Webflow rejected this token. Check it has CMS read and write access.");
    if (res.status === 403) throw new Error("This token can't access that site. Create a token with CMS read and write access.");
    throw new Error(`Webflow error (${res.status})${m ? `: ${m}` : "."}`);
  }
  return body ? JSON.parse(body) : {};
}

const token = z.string().trim().min(20).max(300);

/** Lists the sites and CMS collections the token can reach. */
export const webflowCollections = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ token }).parse(d))
  .handler(async ({ data }) => {
    const { sites = [] } = await wf(data.token, "/sites");
    const out: Array<{ id: string; name: string; site: string }> = [];
    for (const s of sites.slice(0, 20)) {
      const { collections = [] } = await wf(data.token, `/sites/${s.id}/collections`);
      for (const c of collections) out.push({ id: c.id, name: c.displayName, site: s.displayName });
    }
    return out;
  });

export const webflowFields = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ token, collectionId: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid collection") }).parse(d))
  .handler(async ({ data }) => {
    const c = await wf(data.token, `/collections/${data.collectionId}`);
    return (c.fields ?? []).map((f: { slug: string; displayName: string; type: string; isRequired?: boolean }) => ({
      slug: f.slug, displayName: f.displayName, type: f.type, isRequired: !!f.isRequired,
    }));
  });

/** Creates draft CMS items — nothing goes live until the designer publishes in Webflow. */
export const webflowPublish = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      token,
      collectionId: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid collection"),
      items: z.array(
        z.record(
          z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/, "Invalid field"),
          z.union([
            z.string().max(100_000),
            z.number(),
            z.boolean(),
            z.null(),
            z.object({ url: z.string().url().max(2000), alt: z.string().max(500).optional() }).strict(),
            z.array(z.object({ url: z.string().url().max(2000), alt: z.string().max(500).optional() }).strict()).max(50),
          ]),
        ).refine((r) => Object.keys(r).length <= 100, "Too many fields"),
      ).min(1).max(50),
    }).parse(d))
  .handler(async ({ data, context }) => {
    // Files are signed here, as the signed-in member (storage rules apply now), for 60 seconds,
    // right before Webflow copies them — a removed member can no longer get a file link.
    const sign = async (v: { url: string; alt?: string | undefined }) => {
      if (!v.url.startsWith(FILE_REF)) return v;
      const path = decodeURIComponent(v.url.slice(FILE_REF.length));
      if (!path || path.includes("..")) throw new Error("Invalid file.");
      const { data: s, error } = await context.supabase.storage.from("client-uploads").createSignedUrl(path, 60);
      if (error || !s?.signedUrl) throw new Error("You no longer have access to one of these files.");
      return { ...v, url: s.signedUrl };
    };
    // Only fields that exist in the chosen collection are sent.
    const col = await wf(data.token, `/collections/${data.collectionId}`);
    const allowed = new Set<string>((col.fields ?? []).map((f: { slug: string }) => f.slug));
    let created = 0;
    for (const raw of data.items) {
      const fieldData: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(raw)) {
        if (!allowed.has(k)) continue;
        if (Array.isArray(v)) fieldData[k] = await Promise.all(v.map(sign));
        else if (v && typeof v === "object") fieldData[k] = await sign(v);
        else fieldData[k] = v;
      }
      await wf(data.token, `/collections/${data.collectionId}/items`, {
        method: "POST",
        body: JSON.stringify({ isDraft: true, isArchived: false, fieldData }),
      });
      created++;
    }
    return { created };
  });
