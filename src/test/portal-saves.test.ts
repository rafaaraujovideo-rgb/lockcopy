import { describe, expect, it, vi } from "vitest";
import { exceedsLimit, PortalSaves } from "@/lib/portal-saves";

describe("Portal send coordination", () => {
  it("counts emoji like PostgreSQL characters", () => {
    expect(exceedsLimit("😀😀", 2)).toBe(false);
    expect(exceedsLimit("😀😀a", 2)).toBe(true);
  });
  it("blocks an over-limit answer even when other answers are valid", async () => {
    const save = vi.fn(async () => {});
    const queue = new PortalSaves(save);
    queue.init("first", "valid", 5); queue.init("second", "ok", 5);
    queue.edit("first", "too long");
    expect(queue.blocked).toBe(true);
    await expect(queue.flush()).rejects.toThrow();
    expect(save).not.toHaveBeenCalled();
    queue.dispose();
  });
  it("retains drafts across page remounts and flushes before sending", async () => {
    const save = vi.fn(async () => {});
    const queue = new PortalSaves(save);
    queue.init("first", "old", 20); queue.edit("first", "latest");
    queue.init("first", "old", 20);
    expect(queue.get("first")?.text).toBe("latest");
    await queue.flush();
    expect(save).toHaveBeenCalledWith("first", "latest");
    expect(queue.pending).toBe(false);
    queue.dispose();
  });
  it("waits for an in-flight write and then saves the newest edit", async () => {
    let release: () => void = () => {};
    const save = vi.fn().mockImplementationOnce(() => new Promise<void>((resolve) => { release = resolve; })).mockResolvedValue(undefined);
    const queue = new PortalSaves(save);
    queue.init("first", "old", 20); queue.edit("first", "one");
    const flushed = queue.flush();
    queue.edit("first", "two"); release();
    await flushed;
    expect(save.mock.calls.map((call) => call[1])).toEqual(["one", "two"]);
    expect(queue.get("first")?.savedText).toBe("two");
    queue.dispose();
  });
  it("refuses sending after failed saving and recovers after an edit", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("Unable to save")).mockResolvedValue(undefined);
    const queue = new PortalSaves(save);
    queue.init("first", "old", 20); queue.edit("first", "new");
    await expect(queue.flush()).rejects.toThrow("Unable to save");
    expect(queue.blocked).toBe(true);
    queue.edit("first", "retry"); await queue.flush();
    expect(queue.blocked).toBe(false);
    queue.dispose();
  });
});
