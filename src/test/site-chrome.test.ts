import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Every public page must carry the same chrome as the landing page: the shared
 * SiteHeader and SiteFooter (directly, or through SiteShell). The agency app
 * (/app) and the client portal (/c/$token) run their own chrome on purpose.
 */
const EXEMPT = ["__root.tsx", "routeTree.gen.ts", "pricing.tsx", "start.tsx", "app.tsx"];

function publicRoutes(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === "app" || name === "c") return [];
      return publicRoutes(full);
    }
    return /\.tsx$/.test(name) && !EXEMPT.includes(name) ? [full] : [];
  });
}

describe("Shared site chrome", () => {
  it("wraps every public page in the same header and footer as the landing page", () => {
    const missing = publicRoutes("src/routes").filter((file) => {
      const src = readFileSync(file, "utf8");
      const wrapped = src.includes("<SiteShell");
      const manual = src.includes("<SiteHeader") && src.includes("<SiteFooter");
      return !wrapped && !manual;
    });
    expect(missing).toEqual([]);
  });
});
