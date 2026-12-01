import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { LayoutBench } from "@/components/layout-bench";

beforeAll(() => {
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
});
afterEach(cleanup);

describe("Landing layout bench", () => {
  it("caps the hero headline at 48 characters while limits are on, including pasted text", () => {
    render(<LayoutBench />);
    const headline = screen.getByLabelText("Hero headline");
    fireEvent.change(headline, { target: { value: "a".repeat(80) } });
    expect(headline).toHaveValue("a".repeat(48));
  });

  it("lets any length through when the copy is sent by email", () => {
    render(<LayoutBench />);
    fireEvent.click(screen.getByRole("button", { name: "Sent by email" }));
    const headline = screen.getByLabelText("Hero headline");
    fireEvent.change(headline, { target: { value: "a".repeat(80) } });
    expect(headline).toHaveValue("a".repeat(80));
  });
});
