import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CreditCard, FilePlus2, Inbox, MessageSquare, Palette, Users } from "lucide-react";

import { listRequests } from "@/lib/api.functions";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";

export function CommandMenu({ onFeedback }: { onFeedback?: () => void }) {
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const q = useQuery({ queryKey: ["requests"], queryFn: () => listRequests(), enabled: open });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (fn: () => void) => { setOpen(false); fn(); };
  const pages = [
    { label: "Requests", icon: Inbox, to: "/app" },
    { label: "New request", icon: FilePlus2, to: "/app/new" },
    { label: "Brand", icon: Palette, to: "/app/settings" },
    { label: "Team", icon: Users, to: "/app/team" },
    { label: "Billing", icon: CreditCard, to: "/app/billing" },
  ] as const;

  return (
    <>
      <button type="button" aria-label="Search requests or navigate" onClick={() => setOpen(true)} className="hidden h-8 items-center gap-2 rounded-md border border-border px-2.5 text-xs text-muted-foreground hover:text-foreground sm:inline-flex">
        Search <kbd className="font-mono text-[10px]">⌘K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search requests or jump to a page…" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Go to">
            {pages.map((p) => (
              <CommandItem key={p.to} value={p.label} onSelect={() => go(() => nav({ to: p.to }))}>
                <p.icon className="mr-2 h-4 w-4" />{p.label}
                {p.to === "/app/new" && <CommandShortcut>New</CommandShortcut>}
              </CommandItem>
            ))}
          </CommandGroup>
          {onFeedback && (
            <CommandGroup heading="Help">
              <CommandItem value="Send feedback report a bug ask a question support" onSelect={() => { setOpen(false); setTimeout(onFeedback, 150); }}>
                <MessageSquare className="mr-2 h-4 w-4" />Feedback &amp; support
              </CommandItem>
            </CommandGroup>
          )}
          {(q.data ?? []).length > 0 && (
            <CommandGroup heading="Requests">
              {(q.data ?? []).map((r) => (
                <CommandItem key={r.id} value={`${r.client_name} ${r.title} ${r.client_email ?? ""} ${r.id}`} onSelect={() => go(() => nav({ to: "/app/requests/$id", params: { id: r.id } }))}>
                  <span className="truncate">{r.client_name}</span>
                  <span className="ml-2 truncate text-xs text-muted-foreground">{r.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
