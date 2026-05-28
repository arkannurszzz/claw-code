import type { IndodaxTicker } from "./arbitrage";

export async function fetchIndodaxTickers(): Promise<Record<string, IndodaxTicker>> {
  const res = await fetch("https://indodax.com/api/ticker_all", {
    headers: { accept: "application/json" },
    next: { revalidate: 30 },
  });
  if (!res.ok) {
    throw new Error(`Indodax ${res.status}`);
  }
  const json = (await res.json()) as { tickers: Record<string, IndodaxTicker> };
  return json.tickers;
}
