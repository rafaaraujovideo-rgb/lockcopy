import { describe, expect, it } from "vitest";
import { sortRequests } from "@/lib/request-sort";

const r = (id: string, due: string | null, created: string, done: number, total: number) => ({ id, due_date: due, created_at: created, fieldsDone: done, fieldsTotal: total });
const rows = [r("a", null, "2026-01-03", 5, 10), r("b", "2026-02-01", "2026-01-01", 10, 10), r("c", "2026-01-15", "2026-01-02", 0, 10)];

describe("sortRequests", () => {
  it("puts the soonest deadline first and no deadline last", () => expect(sortRequests(rows, "due").map((x) => x.id)).toEqual(["c", "b", "a"]));
  it("puts the least complete request first", () => expect(sortRequests(rows, "progress").map((x) => x.id)).toEqual(["c", "a", "b"]));
  it("puts the newest request first", () => expect(sortRequests(rows, "recent").map((x) => x.id)).toEqual(["a", "c", "b"]));
});
