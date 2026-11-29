import { useEffect, useState } from "react";
import { Check } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Btn, inputClass } from "@/components/ui-bits";
import { getSupabase } from "@/lib/supabase-browser";
import { friendlyError } from "@/lib/lockcopy";

export function AccountDialog({ open, onOpenChange, email }: { open: boolean; onOpenChange: (o: boolean) => void; email: string }) {
  const [name, setName] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [methods, setMethods] = useState<string[]>([]);
  const [busy, setBusy] = useState<"" | "name" | "pw">("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setMsg(null); setPw(""); setPw2("");
    getSupabase().auth.getUser().then(({ data }) => {
      setName(String(data.user?.user_metadata?.["full_name"] ?? ""));
      const p = (data.user?.identities ?? []).map((i) => i.provider);
      setMethods(p.length ? p : [String(data.user?.app_metadata?.["provider"] ?? "email")]);
    });
  }, [open]);

  const saveName = async () => {
    setBusy("name"); setMsg(null);
    const { error } = await getSupabase().auth.updateUser({ data: { full_name: name.trim() } });
    setBusy(""); setMsg(error ? { ok: false, text: friendlyError(error) } : { ok: true, text: "Name saved." });
  };
  const savePw = async () => {
    if (pw.length < 8) return setMsg({ ok: false, text: "Use at least 8 characters." });
    if (pw !== pw2) return setMsg({ ok: false, text: "The two passwords don't match." });
    setBusy("pw"); setMsg(null);
    const { error } = await getSupabase().auth.updateUser({ password: pw });
    setBusy(""); setPw(""); setPw2("");
    setMsg(error ? { ok: false, text: friendlyError(error) } : { ok: true, text: "Password updated." });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Account</DialogTitle>
          <DialogDescription>Your personal sign-in details. Agency settings live in Brand, Team and Billing.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <div className="flex items-center gap-3 rounded-lg border border-border p-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-muted text-sm font-semibold uppercase">{(name || email).slice(0, 1)}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{email}</p>
              <p className="text-xs text-muted-foreground">Signed in with {methods.map((m) => (m === "google" ? "Google" : "email & password")).join(" and ") || "…"}</p>
            </div>
          </div>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium">Your name</span>
            <div className="flex gap-2">
              <input className={inputClass} value={name} maxLength={80} placeholder="E.g. Alex Morgan" onChange={(e) => setName(e.target.value)} />
              <Btn variant="outline" disabled={busy !== ""} onClick={saveName}>{busy === "name" ? "Saving…" : "Save"}</Btn>
            </div>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium">New password</span>
            <input type="password" autoComplete="new-password" className={inputClass} value={pw} placeholder="At least 8 characters" onChange={(e) => setPw(e.target.value)} />
            <div className="flex gap-2">
              <input type="password" autoComplete="new-password" aria-label="Repeat new password" className={inputClass} value={pw2} placeholder="Repeat new password" onChange={(e) => setPw2(e.target.value)} />
              <Btn variant="outline" disabled={busy !== "" || !pw || !pw2} onClick={savePw}>{busy === "pw" ? "Saving…" : "Update"}</Btn>
            </div>
            {!methods.includes("email") && methods.length > 0 && <span className="block text-[11px] text-muted-foreground">Setting a password lets you also sign in with your email.</span>}
          </label>
          {msg && <p className={"flex items-center gap-1.5 text-sm " + (msg.ok ? "text-seal" : "text-destructive")}>{msg.ok && <Check className="h-4 w-4" />}{msg.text}</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
