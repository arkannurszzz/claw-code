/**
 * Live USD→IDR FX rate. Uses the free open.er-api.com endpoint (no key).
 * Falls back to a sane default if the API is unreachable so the UI never breaks.
 */
const FALLBACK_USD_IDR = 16_300;

export async function fetchUsdIdr(): Promise<number> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      headers: { accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return FALLBACK_USD_IDR;
    const json = (await res.json()) as { rates?: { IDR?: number } };
    const idr = json.rates?.IDR;
    if (typeof idr !== "number" || !Number.isFinite(idr) || idr <= 0) {
      return FALLBACK_USD_IDR;
    }
    return idr;
  } catch {
    return FALLBACK_USD_IDR;
  }
}
