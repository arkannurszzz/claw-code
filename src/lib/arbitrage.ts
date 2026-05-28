import type { SpotPrice } from "./prices";

export type Pair = {
  symbol: string; // indodax key prefix, lowercase, e.g. "btc"
  base: string; // CryptoCompare ticker, uppercase, e.g. "BTC"
  quote: "USD" | "IDR";
  display: string;
};

export const TRACKED_PAIRS: Pair[] = [
  { symbol: "btc", base: "BTC", quote: "USD", display: "BTC" },
  { symbol: "eth", base: "ETH", quote: "USD", display: "ETH" },
  { symbol: "sol", base: "SOL", quote: "USD", display: "SOL" },
  { symbol: "bnb", base: "BNB", quote: "USD", display: "BNB" },
  { symbol: "xrp", base: "XRP", quote: "USD", display: "XRP" },
  { symbol: "ada", base: "ADA", quote: "USD", display: "ADA" },
  { symbol: "doge", base: "DOGE", quote: "USD", display: "DOGE" },
  { symbol: "matic", base: "MATIC", quote: "USD", display: "MATIC" },
];

export type IndodaxTicker = {
  buy: string;
  sell: string;
  last: string;
  high: string;
  low: string;
  vol_idr: string;
};

export type ArbitrageRow = {
  base: string;
  indodaxBuy: number | null; // price to buy on Indodax (IDR)
  indodaxSell: number | null; // price to sell on Indodax (IDR)
  globalUsd: number | null; // global spot in USD (CryptoCompare aggregate)
  globalIdr: number | null; // global USD converted to IDR via fx
  /**
   * Premium = (Indodax sell - global IDR) / global IDR.
   * Positive = Indodax is selling higher than global → buy cheap overseas, sell on Indodax.
   */
  premiumPct: number | null;
  spreadAbs: number | null;
};

export function buildArbitrageRows(opts: {
  pairs: Pair[];
  indodax: Record<string, IndodaxTicker>;
  global: Record<string, SpotPrice>;
  usdIdr: number;
}): ArbitrageRow[] {
  const { pairs, indodax, global, usdIdr } = opts;
  return pairs.map((p) => {
    const indoKey = `${p.symbol}_idr`;
    const globalKey = p.base.toUpperCase();
    const ido = indodax[indoKey];
    const g = global[globalKey];

    const indodaxBuy = ido ? parseFloat(ido.buy) : null;
    const indodaxSell = ido ? parseFloat(ido.sell) : null;
    const globalUsd = g ? g.usd : null;
    const globalIdr =
      globalUsd != null && Number.isFinite(usdIdr) ? globalUsd * usdIdr : null;

    let premiumPct: number | null = null;
    let spreadAbs: number | null = null;
    if (indodaxSell != null && globalIdr != null && globalIdr > 0) {
      premiumPct = ((indodaxSell - globalIdr) / globalIdr) * 100;
      spreadAbs = indodaxSell - globalIdr;
    }

    return {
      base: p.display,
      indodaxBuy,
      indodaxSell,
      globalUsd,
      globalIdr,
      premiumPct,
      spreadAbs,
    };
  });
}

export function detectOpportunities(
  rows: ArbitrageRow[],
  thresholdPct: number,
): ArbitrageRow[] {
  return rows.filter(
    (r) => r.premiumPct != null && Math.abs(r.premiumPct) >= thresholdPct,
  );
}
