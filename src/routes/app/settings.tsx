import { toast } from "sonner";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { getSupabase } from "@/lib/supabase-browser";
import { useWorkspace, workspaceKey } from "@/lib/workspace";
import { friendlyError } from "@/lib/lockcopy";
import { Btn, Card, inputClass } from "@/components/ui-bits";
import { BRAND_PRESETS, readableTextOn } from "@/lib/color";

export const Route = createFileRoute("/app/settings")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Brand settings — Lockcopy" },
      { name: "description", content: "Set the agency name, logo and color your clients see on their portal." },
      { property: "og:title", content: "Brand settings — Lockcopy" },
      { property: "og:description", content: "Set the logo and color your clients see." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Settings,
});

function Settings() {
  const ws = useWorkspace();
  const qc = useQueryClient();
  const org = ws.data?.org;
  const [name, setName] = useState("");
  const [logo, setLogo] = useState("");
  const [color, setColor] = useState("#2f3e5c");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [hideBranding, setHideBranding] = useState<boolean | null>(null);
  const [brandingBusy, setBrandingBusy] = useState(false);

  useEffect(() => {
    if (!org) return;
    let live = true;
    // Read on its own so the page keeps working before db/0027 adds the column.
    void getSupabase().from("organizations").select("hide_branding").eq("id", org.id).maybeSingle()
      .then(({ data, error: err }) => { if (live) setHideBranding(err ? null : !!(data as { hide_branding?: boolean } | null)?.hide_branding); });
    return () => { live = false; };
  }, [org?.id]);

  useEffect(() => {
    if (!org) return;
    setName(org.name);
    setLogo(org.logo_url ?? "");
    setColor(org.brand_color ?? "#2f3e5c");
  }, [org]);

  const dirty = !!org && (name.trim() !== org.name || (logo.trim() || null) !== (org.logo_url ?? null) || color.toLowerCase() !== (org.brand_color ?? "#2f3e5c").toLowerCase());

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!org) return null;
  const validLogo = /^https:\/\//.test(logo.trim());
  const textOn = readableTextOn(color);

  const uploadLogo = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) { setError("Use a PNG, JPG, WebP or SVG file."); return; }
    if (file.size > 2 * 1024 * 1024) { setError("The logo must be under 2 MB."); return; }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
      const path = `${org.id}/logo-${Date.now()}.${ext}`;
      const sb = getSupabase();
      const { error: upErr } = await sb.storage.from("brand-logos").upload(path, file, { contentType: file.type, upsert: true });
      if (upErr) throw new Error(upErr.message);
      const url = sb.storage.from("brand-logos").getPublicUrl(path).data.publicUrl;
      const { error: err } = await sb.from("organizations").update({ logo_url: url }).eq("id", org.id);
      if (err) throw new Error(err.message);
      setLogo(url);
      await qc.invalidateQueries({ queryKey: workspaceKey });
      toast.success("Logo saved");
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setUploading(false);
    }
  };

  const reset = () => { setName(org.name); setLogo(org.logo_url ?? ""); setColor(org.brand_color ?? "#2f3e5c"); setError(""); };

  const save = async () => {
    setBusy(true); setError("");
    try {
      const url = logo.trim();
      if (url && !/^https:\/\//.test(url)) throw new Error("The logo link must start with https://");
      if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error("Pick a valid color.");
      if (name.trim().length < 2) throw new Error("The agency name is too short.");
      const { error: err } = await getSupabase().from("organizations").update({ name: name.trim(), logo_url: url || null, brand_color: color }).eq("id", org.id);
      if (err) throw new Error(err.message);
      await qc.invalidateQueries({ queryKey: workspaceKey });
      toast.success("Brand saved. Clients see it on their next visit.");
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const paidAgency = org.plan === "agency" && (org.subscription_status === "active" || org.subscription_status === "past_due");
  const showBranding = !(paidAgency && hideBranding);

  const toggleBranding = async (hide: boolean) => {
    setBrandingBusy(true); setError("");
    const { error: err } = await getSupabase().from("organizations").update({ hide_branding: hide }).eq("id", org.id);
    setBrandingBusy(false);
    if (err) { setError(friendlyError(err)); return; }
    setHideBranding(hide);
    toast.success(hide ? "Lockcopy link hidden from client portals." : "Lockcopy link shown on client portals.");
  };

  const checker = { backgroundImage: "linear-gradient(45deg,var(--muted) 25%,transparent 25%,transparent 75%,var(--muted) 75%),linear-gradient(45deg,var(--muted) 25%,transparent 25%,transparent 75%,var(--muted) 75%)", backgroundSize: "12px 12px", backgroundPosition: "0 0,6px 6px" };

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
      <div className="space-y-4">
        <div>
          <div><h1 className="font-display text-title">Brand</h1></div>
          <p className="mt-1 text-sm text-muted-foreground">What your clients see on every request link.</p>
        </div>
        <Card className="space-y-5">
          <label className="block text-sm text-muted-foreground">Agency name<input className={inputClass + " mt-1"} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></label>

          <div className="text-sm text-muted-foreground">
            <p>Logo</p>
            <label
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); void uploadLogo(e.dataTransfer.files?.[0]); }}
              className={"mt-1 flex cursor-pointer items-center gap-4 rounded-md border border-dashed p-3 transition-colors " + (dragOver ? "border-primary bg-accent" : "border-border hover:bg-muted/50")}
            >
              <div className="grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded border border-border bg-card" style={checker}>
                {validLogo ? <img src={logo.trim()} alt={name} className="max-h-10 max-w-[68px] object-contain" /> : <span className="text-xs">No logo</span>}
              </div>
              <div className="min-w-0">
                <p className="text-foreground">{uploading ? "Uploading…" : validLogo ? "Drop a new file or click to replace" : "Drop your logo here or click to upload"}</p>
                <p className="text-xs">PNG, JPG, WebP or SVG · up to 2 MB · saved right away</p>
              </div>
              <input type="file" aria-label="Upload your agency logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" disabled={uploading} onChange={(e) => { void uploadLogo(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            {validLogo && <button type="button" onClick={() => setLogo("")} className="mt-1 text-xs hover:text-destructive">Remove logo</button>}
          </div>

          <div className="text-sm text-muted-foreground">
            <p>Brand color</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {BRAND_PRESETS.map((c) => (
                <button key={c} type="button" aria-label={`Use color ${c}`} onClick={() => setColor(c)}
                  className={"h-7 w-7 rounded-full border border-border transition-transform hover:scale-110 " + (color.toLowerCase() === c ? "ring-2 ring-ring ring-offset-2 ring-offset-card" : "")}
                  style={{ background: c }} />
              ))}
              <label className="ml-1 flex items-center gap-2">
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-7 w-10 cursor-pointer rounded border border-border bg-card" aria-label="Brand color" />
                <span className="font-mono text-xs">{color}</span>
              </label>
            </div>
            <p className="mt-2 text-xs">Button text switches to {textOn === "#ffffff" ? "white" : "dark"} automatically so it stays readable.</p>
          </div>

          {error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}
          <div className="flex items-center gap-3">
            <Btn className="flex-1" disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : dirty ? "Save brand" : "All changes saved"}</Btn>
            {dirty && <button type="button" onClick={reset} className="text-sm text-muted-foreground hover:text-foreground">Discard</button>}
          </div>
          {dirty && <p className="text-xs text-muted-foreground">You have unsaved changes.</p>}
        </Card>
      </div>
      <Card>
        <p className="eyebrow mb-3">Client portal preview</p>
        <div className="rounded-md border border-border bg-background p-4">
          <div className="flex items-center gap-2">
            {validLogo && <img src={logo.trim()} alt={name} className="h-6 max-w-[120px] object-contain" />}
            <p className="text-xs text-muted-foreground">{name || "Your agency"} · for Your client</p>
          </div>
          <p className="mt-4 text-sm font-medium">Home · Main headline</p>
          <div className="mt-2 h-9 rounded-md border border-input bg-card" />
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full w-1/3" style={{ background: color }} /></div>
          <button type="button" className="mt-4 rounded-md px-4 py-2 text-sm font-medium" style={{ background: color, color: textOn }}>Send to agency</button>
          {showBranding && <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">Powered by <span className="font-semibold text-foreground">Lockcopy</span></p>}
        </div>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 border-t border-border pt-4">
          <div className="min-w-0">
            <p className="text-sm font-medium">Hide the Lockcopy link</p>
            <p className="mt-1 text-xs text-muted-foreground">{paidAgency ? "Client portals show only your brand." : "Available on the paid Agency plan. During the trial and on Solo, portals show a small Lockcopy link."}</p>
          </div>
          <input type="checkbox" aria-label="Hide the Lockcopy link" className="mt-1 size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
            checked={paidAgency && !!hideBranding} disabled={!paidAgency || hideBranding === null || brandingBusy}
            onChange={(e) => void toggleBranding(e.target.checked)} />
        </div>
      </Card>
    </div>
  );
}
