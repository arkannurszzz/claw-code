/**
 * Price/kline source backed by CryptoCompare's free public API.
 *
 * We used to hit Binance directly, but `api.binance.com` is unreachable from many
 * Indonesian ISPs (regulator block). CryptoCompare aggregates prices from major
 * exchanges and works fine without an API key for low-volume use.
 */

export type Kline = {
  openTime: number; // ms
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number; // base-currency volume
  closeTime: number; // ms
};

export type Interval = "1h" | "4h" | "1d";

export type SpotPrice = {
  symbol: string; // base ticker, uppercase, e.g. "BTC"
  usd: number;
};

const CC = "https://min-api.cryptocompare.com";

type CCKline = {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volumefrom: number;
};

type CCHistoEnvelope = {
  Response: "Success" | "Error";
  Message?: string;
  Data?: { Data?: CCKline[] };
};

function intervalToParams(interval: Interval): { path: "histohour" | "histoday"; aggregate: number; stepMs: number } {
  switch (interval) {
    case "1h":
      return { path: "histohour", aggregate: 1, stepMs: 3_600_000 };
    case "4h":
      return { path: "histohour", aggregate: 4, stepMs: 4 * 3_600_000 };
    case "1d":
      return { path: "histoday", aggregate: 1, stepMs: 86_400_000 };
  }
}

export async function fetchKlines(opts: {
  symbol: string; // base, e.g. "BTC"
  interval: Interval;
  limit: number;
}): Promise<Kline[]> {
  const { symbol, interval } = opts;
  const cfg = intervalToParams(interval);
  // CryptoCompare's `limit` returns limit+1 candles; cap at 2000.
  const limit = Math.min(Math.max(opts.limit - 1, 1), 2000);
  const params = new URLSearchParams({
    fsym: symbol.toUpperCase(),
    tsym: "USD",
    limit: String(limit),
    aggregate: String(cfg.aggregate),
  });
  const url = `${CC}/data/v2/${cfg.path}?${params.toString()}`;
  const res = await fetch(url, {
    headers: { accept: "application/json" },
    next: { revalidate: 60 },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`CryptoCompare ${res.status}: ${body.slice(0, 200)}`);
  }
  const json = (await res.json()) as CCHistoEnvelope;
  if (json.Response !== "Success" || !json.Data?.Data) {
    throw new Error(`CryptoCompare: ${json.Message || "unknown error"}`);
  }
  return json.Data.Data.map((k) => {
    const openTime = k.time * 1000;
    return {
      openTime,
      open: k.open,
      high: k.high,
      low: k.low,
      close: k.close,
      volume: k.volumefrom,
      closeTime: openTime + cfg.stepMs - 1,
    };
  });
}

type CCPriceMulti = Record<string, Record<string, number>>;

export async function fetchSpotPrices(symbols: string[]): Promise<Record<string, SpotPrice>> {
  if (symbols.length === 0) return {};
  const fsyms = symbols.map((s) => s.toUpperCase()).join(",");
  const url = `${CC}/data/pricemulti?fsyms=${encodeURIComponent(fsyms)}&tsyms=USD`;
  const res = await fetch(url, {
    headers: { accept: "application/json" },
    next: { revalidate: 30 },
  });
  if (!res.ok) throw new Error(`CryptoCompare prices ${res.status}`);
  const json = (await res.json()) as CCPriceMulti;
  const out: Record<string, SpotPrice> = {};
  for (const [sym, prices] of Object.entries(json)) {
    if (prices && typeof prices.USD === "number") {
      out[sym] = { symbol: sym, usd: prices.USD };
    }
  }
  return out;
}

export const SUPPORTED_INTERVALS: readonly Interval[] = ["1h", "4h", "1d"];
