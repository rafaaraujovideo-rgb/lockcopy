import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("src/routes/login.tsx", "utf8");

describe("Login form accessibility", () => {
  it.each([
    ["agency name", "agency-name", "Agency name"],
    ["work email", "work-email", "Work email"],
    ["password", "account-password", "Password"],
  ])("associates the %s input with its visible label", (_name, id, label) => {
    expect(source).toContain(`<label htmlFor="${id}"`);
    expect(source).toContain(`>${label}</label>`);
    expect(source).toContain(`<input id="${id}"`);
  });
});
