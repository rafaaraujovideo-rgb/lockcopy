import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn(), send: vi.fn() }));
vi.mock("@/lib/api.functions", () => ({
  portalLoad: api.load,
  portalSave: api.save,
  portalNotes: async () => ({}),
  portalAttachWebp: vi.fn(), portalRegisterFile: vi.fn(), portalRemoveFile: vi.fn(),
  portalSendToAgency: api.send, portalSectionsMeta: async () => [], portalSetNote: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: object) => ({
    options, useParams: () => ({ token: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa" }),
  }),
}));

import { Route } from "@/routes/c/$token";

const payload = (status = "pending", text = "") => ({
  request: { title: "Website content", agency_name: "Test Studio", client_name: "Client", due_date: null },
  sections: [{ id: "page", title: "Homepage", fields: [{ id: "field", label: "Headline", field_type: "text" }] }],
  submissions: [{ field_id: "field", status, value_text: text, files: [] }],
});

afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); });

function openPortal() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const Portal = Route.options.component;
  if (!Portal) throw new Error("Portal component is missing");
  render(<QueryClientProvider client={client}><Portal /></QueryClientProvider>);
  return client;
}

describe("Portal text autosave", () => {
  it("refreshes saved progress and enables sending without a page reload", async () => {
    api.load.mockResolvedValueOnce(payload()).mockResolvedValue(payload("submitted", "Ready to publish"));
    api.save.mockResolvedValue({ status: "submitted" });
    const client = openPortal();
    expect(await screen.findByText("0% done")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send to agency" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Headline"), { target: { value: "Ready to publish" } });
    await screen.findByText("100% done", {}, { timeout: 3000 });
    expect(api.save).toHaveBeenCalledWith({ data: {
      token: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", fieldId: "field", text: "Ready to publish",
    } });
    expect(screen.getByRole("button", { name: "Send to agency" })).toBeEnabled();
    expect(client.getQueryData(["portal", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"])).toEqual(payload("submitted", "Ready to publish"));
    client.clear();
  });

  it("does not advance progress when saving fails", async () => {
    api.load.mockResolvedValue(payload());
    api.save.mockRejectedValue(new Error("Unable to save"));
    const client = openPortal();
    fireEvent.change(await screen.findByLabelText("Headline"), { target: { value: "Unsaved text" } });
    await waitFor(() => expect(api.save).toHaveBeenCalled(), { timeout: 3000 });
    await screen.findByText("Not saved, keep typing to retry");
    expect(api.load).toHaveBeenCalledTimes(1);
    expect(screen.getByText("0% done")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send to agency" })).toBeDisabled();
    client.clear();
  });
  it("blocks both send controls for an invalid draft on another page", async () => {
    const data = payload("submitted", "Old");
    const first = data.sections[0]!;
    const extended = { ...data, sections: [{ ...first, fields: [{ ...first.fields[0]!, char_limit: 5 }] }, { id: "other", title: "Contact", fields: [] }] };
    api.load.mockResolvedValue(extended);
    const client = openPortal();
    fireEvent.change(await screen.findByLabelText("Headline"), { target: { value: "Too long" } });
    expect(screen.getByRole("button", { name: "Send to agency" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Next page: Contact" }));
    expect(screen.getByRole("button", { name: "Send to agency" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Previous page: Homepage" }));
    expect(screen.getByLabelText("Headline")).toHaveValue("Too long");
    expect(api.send).not.toHaveBeenCalled();
    client.clear();
  });

  it("waits for an immediate edit before notifying the agency", async () => {
    let saved = "Old";
    api.load.mockImplementation(async () => payload("submitted", saved));
    api.save.mockImplementation(async ({ data }: { data: { text: string } }) => { saved = data.text; return { status: "submitted" }; });
    api.send.mockImplementation(async () => { expect(saved).toBe("Latest"); return {}; });
    const client = openPortal();
    fireEvent.change(await screen.findByLabelText("Headline"), { target: { value: "Latest" } });
    fireEvent.click(screen.getByRole("button", { name: "Send to agency" }));
    await screen.findByText("Sent to Test Studio");
    expect(api.send).toHaveBeenCalledTimes(1);
    client.clear();
  });

  it("does not notify the agency if an immediate save fails", async () => {
    api.load.mockResolvedValue(payload("submitted", "Old"));
    api.save.mockRejectedValue(new Error("Unable to save"));
    const client = openPortal();
    fireEvent.change(await screen.findByLabelText("Headline"), { target: { value: "Latest" } });
    fireEvent.click(screen.getByRole("button", { name: "Send to agency" }));
    await screen.findByText("Not saved, keep typing to retry");
    expect(api.send).not.toHaveBeenCalled();
    expect(screen.queryByText("Sent to Test Studio")).not.toBeInTheDocument();
    client.clear();
  });

  it("checks restored invalid drafts on pages not yet opened", async () => {
    const data = payload("submitted", "Old");
    localStorage.setItem("lc-draft:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa:other-field", "Too long");
    api.load.mockResolvedValue({ ...data, sections: [...data.sections, { id: "other", title: "Contact", fields: [{ id: "other-field", label: "Tagline", field_type: "text", char_limit: 5 }] }] });
    const client = openPortal();
    await screen.findByLabelText("Headline");
    await waitFor(() => expect(screen.getByRole("button", { name: "Send to agency" })).toBeDisabled());
    expect(api.send).not.toHaveBeenCalled();
    client.clear();
  });

});