import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: object) => ({ options, useSearch: () => ({}) }),
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}));
vi.mock("@/components/site-chrome", () => ({ SiteShell: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
import { Route } from "@/routes/demo";
afterEach(cleanup);
describe("Demo send validation", () => {
  it("refuses over-limit copy across pages and allows sending after correction", () => {
    const Demo = Route.options.component;
    if (!Demo) throw new Error("Missing demo");
    render(<Demo />);
    fireEvent.click(screen.getByRole("button", { name: "Fill with sample answers" }));
    fireEvent.change(screen.getByLabelText("Headline"), { target: { value: "a".repeat(49) } });
    fireEvent.click(screen.getByRole("button", { name: "Next page →" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page →" }));
    expect(screen.getByRole("button", { name: "Send to agency" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "← Previous" }));
    fireEvent.click(screen.getByRole("button", { name: "← Previous" }));
    fireEvent.change(screen.getByLabelText("Headline"), { target: { value: "a".repeat(48) } });
    fireEvent.click(screen.getByRole("button", { name: "Next page →" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page →" }));
    fireEvent.click(screen.getByRole("button", { name: "Send to agency" }));
    expect(screen.getByRole("heading", { name: "Every answer arrives in one place, ready to approve." })).toBeInTheDocument();
  });
});
