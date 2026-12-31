import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { TOOL_FEEDBACK_MAX, labelImport, readImport, summarizeUsage } from "@/lib/tool-insights";
import { isAutomated, senderHash } from "@/lib/tool-insights.server";

describe("free tool usage totals", () => {
  const today = "2026-12-24";
  it("adds up the last 7 and 30 days, today included", () => {
    const [migrator] = summarizeUsage([
      { day: "2026-12-24", tool: "site-migrator", event: "opened", count: 5 },
      { day: "2026-12-18", tool: "site-migrator", event: "opened", count: 2 }, // 7th day back: still inside 7 days
      { day: "2026-12-17", tool: "site-migrator", event: "opened", count: 10 }, // 8th day: only in 30 days
      { day: "2026-11-25", tool: "site-migrator", event: "opened", count: 100 }, // 30th day
      { day: "2026-11-24", tool: "site-migrator", event: "opened", count: 1000 }, // too old
      { day: "2026-12-24", tool: "site-migrator", event: "exported", count: 3 },
    ], today);
    expect(migrator?.d7.opened).toBe(7);
    expect(migrator?.d30.opened).toBe(117);
    expect(migrator?.d7.exported).toBe(3);
  });
  it("lists every tool with zeros and ignores names it does not know", () => {
    const out = summarizeUsage([
      { day: today, tool: "unknown-tool", event: "opened", count: 9 },
      { day: today, tool: "webflow-to-framer", event: "made_up", count: 9 },
    ], today);
    expect(out.map((t) => t.tool)).toEqual(["site-migrator", "webflow-to-framer", "copy-spec-generator"]);
    expect(out.every((t) => Object.values(t.d30).every((n) => n === 0))).toBe(true);
  });
});

describe("import problem reports", () => {
  it("keeps the platform with the message and gives both back to the owner", () => {
    expect(readImport(labelImport("  Dates came in empty ", "Webflow"))).toEqual({ target: "Webflow", message: "Dates came in empty" });
    expect(readImport("Add a dark mode")).toEqual({ message: "Add a dark mode" });
  });
  it("fits the longest message into the 2000 characters the database accepts", () => {
    expect(labelImport("x".repeat(TOOL_FEEDBACK_MAX), "Webflow").length).toBeLessThanOrEqual(2000);
  });
});

describe("free tool spam guards", () => {
  it("leaves crawlers and scripts out of the counts", () => {
    expect(isAutomated("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true);
    expect(isAutomated("Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/120.0")).toBe(true);
    expect(isAutomated(undefined)).toBe(true);
    expect(isAutomated("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1")).toBe(false);
  });
  it("derives a code that does not contain the address and changes with the day and the key", async () => {
    const a = await senderHash("203.0.113.7", "key-one", "2026-12-24");
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toContain("203");
    expect(await senderHash("203.0.113.7", "key-one", "2026-12-24")).toBe(a);
    expect(await senderHash("203.0.113.7", "key-one", "2026-12-25")).not.toBe(a);
    expect(await senderHash("203.0.113.7", "key-two", "2026-12-24")).not.toBe(a);
    expect(await senderHash("203.0.113.8", "key-one", "2026-12-24")).not.toBe(a);
  });
});

describe("db/0034 in isolated PostgreSQL", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec("create role authenticated; create role anon; create role service_role bypassrls; grant usage on schema public to authenticated, anon, service_role;");
    const sql = readFileSync("db/0034_tool_insights.sql", "utf8");
    await db.exec(sql);
    await db.exec(sql); // safe to run twice
  }, 30_000);
  afterAll(async () => { await db.close(); });

  it("adds one to today's counter per call", async () => {
    await db.exec("set role service_role");
    for (let i = 0; i < 3; i++) await db.query("select public.track_tool_event('site-migrator','opened')");
    await db.query("select public.track_tool_event('site-migrator','exported')");
    const { rows } = await db.query<{ event: string; count: number }>("select event, count::int as count from public.tool_usage order by event");
    expect(rows).toEqual([{ event: "exported", count: 1 }, { event: "opened", count: 3 }]);
    await db.exec("reset role");
  });

  it("saves 3 messages an hour per sender and refuses the 4th", async () => {
    await db.exec("set role service_role");
    const send = async (sender: string) =>
      (await db.query<{ r: string }>("select public.submit_tool_feedback('site-migrator','problem','  The export lost my tables  ',$1,$2) as r", ["", sender])).rows[0]?.r;
    expect([await send("aaaaaaaaaaaaaaaa"), await send("aaaaaaaaaaaaaaaa"), await send("aaaaaaaaaaaaaaaa")]).toEqual(["ok", "ok", "ok"]);
    expect(await send("aaaaaaaaaaaaaaaa")).toBe("limited");
    expect(await send("bbbbbbbbbbbbbbbb")).toBe("ok");
    const { rows } = await db.query<{ n: number; message: string; email: string | null }>("select count(*) over ()::int as n, message, email from public.tool_feedback limit 1");
    expect(rows[0]).toEqual({ n: 4, message: "The export lost my tables", email: null });
    await db.exec("reset role");
  });

  it("stops accepting messages after 200 in a day", async () => {
    await db.exec("insert into public.tool_feedback(tool,kind,message,sender_hash) select 'site-migrator','idea','filler message','sender-'||g from generate_series(1,196) g");
    const { rows } = await db.query<{ r: string }>("select public.submit_tool_feedback('site-migrator','idea','One more idea',null,'cccccccccccccccc') as r");
    expect(rows[0]?.r).toBe("limited");
  });

  it("refuses messages that are too short or too long", async () => {
    await db.exec("delete from public.tool_feedback where sender_hash like 'sender-%'");
    await expect(db.query("select public.submit_tool_feedback('site-migrator','idea','x',null,'dddddddddddddddd')")).rejects.toThrow(/check/);
    await expect(db.query("select public.submit_tool_feedback('site-migrator','idea',repeat('x',2001),null,'dddddddddddddddd')")).rejects.toThrow(/check/);
  });

  it("gives visitors and signed-in users no access at all", async () => {
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`set role ${role}`);
      await expect(db.query("select * from public.tool_feedback")).rejects.toThrow(/permission denied/);
      await expect(db.query("select * from public.tool_usage")).rejects.toThrow(/permission denied/);
      await expect(db.query("select public.track_tool_event('site-migrator','opened')")).rejects.toThrow(/permission denied/);
      await expect(db.query("select public.submit_tool_feedback('site-migrator','idea','hello there',null,'eeeeeeeeeeeeeeee')")).rejects.toThrow(/permission denied/);
      await db.exec("reset role");
    }
  });
});
