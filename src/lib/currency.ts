import { useEffect, useState } from "react";

export type Currency = "EUR" | "USD";

/** European time zones see euros; everyone else sees dollars. Same numbers, Stripe Adaptive Pricing converts at checkout. */
export function currencyForTimeZone(tz: string | undefined): Currency {
  return tz && tz.startsWith("Europe/") ? "EUR" : "USD";
}

export function money(amount: number, c: Currency) {
  return c === "EUR" ? `€${amount}` : `$${amount}`;
}

/** Renders USD on the server, then switches after mount so hydration never mismatches. */
export function useCurrency(): Currency {
  const [c, setC] = useState<Currency>("USD");
  useEffect(() => {
    try { setC(currencyForTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone)); } catch { /* keep USD */ }
  }, []);
  return c;
}
