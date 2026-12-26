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
describe("Demo review validation", () => {
  it("refuses over-limit copy across pages and allows a review preview after correction", () => {
    const Demo = Route.options.component;
    if (!Demo) throw new Error("Missing demo");
    render(<Demo />);
    expect(screen.getByLabelText("Upload an image for Cover photo")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fill with sample answers" }));
    fireEvent.change(screen.getByLabelText("Headline"), { target: { value: "a".repeat(49) } });
    fireEvent.click(screen.getByRole("button", { name: "Next page →" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page →" }));
    expect(screen.getByRole("button", { name: "Preview agency review" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "← Previous" }));
    fireEvent.click(screen.getByRole("button", { name: "← Previous" }));
    fireEvent.change(screen.getByLabelText("Headline"), { target: { value: "a".repeat(48) } });
    fireEvent.click(screen.getByRole("button", { name: "Next page →" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page →" }));
    fireEvent.click(screen.getByRole("button", { name: "Preview agency review" }));
    expect(screen.getByRole("heading", { name: "Preview how your agency would review the answers." })).toBeInTheDocument();
  });
});
