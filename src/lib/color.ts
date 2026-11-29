/** Text color (dark ink or white) that stays readable on the given hex background. */
export function readableTextOn(hex: string): "#ffffff" | "#1a1f2b" {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#ffffff";
  const n = parseInt(m[1] ?? "0", 16);
  const lin = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  // Contrast vs white = 1.05/(L+0.05); vs ink (L≈0.014) = (L+0.05)/0.064. Pick the higher.
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.064 ? "#ffffff" : "#1a1f2b";
}

export const BRAND_PRESETS = ["#2f3e5c", "#1f5f5b", "#2d5a3d", "#b4532a", "#7a2e3b", "#5b3f8c", "#1d4ed8", "#111827"] as const;
