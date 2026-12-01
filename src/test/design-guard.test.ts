import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Patterns rejected after the "looks default Claude" feedback. If one comes back, this fails.
const BANNED: { name: string; re: RegExp }[] = [
  { name: "grid background", re: /bg-grid/ },
  { name: "hero spotlight glow", re: /hero-spotlight/ },
  { name: "glow blob", re: /blur-(2xl|3xl)/ },
  { name: "dark rounded CTA card", re: /rounded-(lg|xl|2xl)[^"]*bg-primary[^"]*px-8[^"]*py-10/ },
  { name: "mono uppercase label", re: /font-mono[^"]*uppercase|uppercase[^"]*font-mono/ },
  { name: "numbered feature cards", re: /n="0\d"/ },
  { name: "ad-hoc pixel font size (use the type scale)", re: /\btext-\[\d+(\.\d+)?(px|rem)\]/ },
  { name: "fake browser traffic lights", re: /rounded-full bg-(red|yellow|green)-\d/ },
  { name: "repeated checkmark feature list", re: /<span className="text-seal">✓<\/span>/ },
  { name: "generic FAQ accordion (answers stay visible)", re: /group-open:rotate-45/ },
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === "ui" || f === "test" ? [] : files(p);
    return /\.tsx?$/.test(f) ? [p] : [];
  });
}

describe("design guard", () => {
  for (const { name, re } of BANNED) {
    it(`no ${name}`, () => {
      const hits = files("src").filter((f) => re.test(readFileSync(f, "utf8")));
      expect(hits).toEqual([]);
    });
  }
});
