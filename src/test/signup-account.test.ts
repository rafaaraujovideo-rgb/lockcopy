import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("src/routes/login.tsx", "utf8");

describe("Account creation", () => {
  it("does not silently ignore an agency creation failure", () => {
    expect(source).toContain('const { error: orgError } = await supabase.from("organizations").insert');
    expect(source).toContain("if (orgError) throw orgError;");
  });
});
