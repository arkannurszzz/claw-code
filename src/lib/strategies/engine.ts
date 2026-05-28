import type {
  BacktestResult,
  DcaConfig,
  EngineParams,
  EquityPoint,
  GridConfig,
  Trade,
} from "./types";

export function runBacktest({ klines, config }: EngineParams): BacktestResult {
  if (klines.length === 0) {
    return emptyResult(config.startQuote);
  }
  switch (config.kind) {
    case "dca":
      return runDca(klines, config);
    case "grid":
      return runGrid(klines, config);
  }
}

function emptyResult(startQuote: number): BacktestResult {
  return {
    trades: [],
    equity: [],
    startQuote,
    endQuote: startQuote,
    endBaseQty: 0,
    endValue: startQuote,
    pnlAbs: 0,
    pnlPct: 0,
    buyHoldValue: startQuote,
    buyHoldPct: 0,
    maxDrawdownPct: 0,
  };
}

function runDca(klines: import("../prices").Kline[], cfg: DcaConfig): BacktestResult {
  const trades: Trade[] = [];
  const equity: EquityPoint[] = [];
  let quote = cfg.startQuote;
  let base = 0;
  let lastBuyTs = -Infinity;
  const intervalMs = cfg.intervalHours * 3_600_000;

  for (const k of klines) {
    const due = k.openTime - lastBuyTs >= intervalMs;
    if (due && quote >= cfg.amountPerBuy) {
      const spend = cfg.amountPerBuy;
      const fee = spend * cfg.feePct;
      const qty = (spend - fee) / k.open;
      quote -= spend;
      base += qty;
      lastBuyTs = k.openTime;
      trades.push({ ts: k.openTime, side: "buy", price: k.open, qty, cost: spend });
    }
    equity.push({ t: k.closeTime, equity: quote + base * k.close, price: k.close });
  }
  return finalize(trades, equity, cfg.startQuote, quote, base, klines);
}

function runGrid(klines: import("../prices").Kline[], cfg: GridConfig): BacktestResult {
  const trades: Trade[] = [];
  const equity: EquityPoint[] = [];

  if (cfg.upper <= cfg.lower || cfg.grids < 2) {
    return emptyResult(cfg.startQuote);
  }
  const levels = buildGridLevels(cfg.lower, cfg.upper, cfg.grids);

  let quote = cfg.startQuote;
  let base = 0;
  // Per-level open buy: stores the level price at which we last bought 1 lot.
  const openBuysAtLevel: number[] = [];

  for (const k of klines) {
    // Use range of the candle (low/high) to detect crossings against levels.
    for (const level of levels) {
      // BUY when price crosses down through level (low <= level <= prevHigh-ish — approximated using candle range).
      if (k.low <= level && k.open > level) {
        // crossed downward into level
        const cost = level * cfg.qtyPerGrid;
        const fee = cost * cfg.feePct;
        if (quote >= cost + fee) {
          quote -= cost + fee;
          base += cfg.qtyPerGrid;
          openBuysAtLevel.push(level);
          trades.push({
            ts: k.openTime,
            side: "buy",
            price: level,
            qty: cfg.qtyPerGrid,
            cost: cost + fee,
          });
        }
      }
    }
    for (const level of levels) {
      // SELL when price crosses up through level — close oldest open buy at lower level.
      if (k.high >= level && k.open < level) {
        const lowerOpen = openBuysAtLevel.find((l) => l < level);
        if (lowerOpen !== undefined && base >= cfg.qtyPerGrid) {
          const proceeds = level * cfg.qtyPerGrid;
          const fee = proceeds * cfg.feePct;
          quote += proceeds - fee;
          base -= cfg.qtyPerGrid;
          openBuysAtLevel.splice(openBuysAtLevel.indexOf(lowerOpen), 1);
          trades.push({
            ts: k.openTime,
            side: "sell",
            price: level,
            qty: cfg.qtyPerGrid,
            cost: proceeds - fee,
          });
        }
      }
    }
    equity.push({ t: k.closeTime, equity: quote + base * k.close, price: k.close });
  }

  return finalize(trades, equity, cfg.startQuote, quote, base, klines);
}

export function buildGridLevels(lower: number, upper: number, grids: number): number[] {
  const step = (upper - lower) / (grids - 1);
  const out: number[] = [];
  for (let i = 0; i < grids; i++) out.push(lower + i * step);
  return out;
}

function finalize(
  trades: Trade[],
  equity: EquityPoint[],
  startQuote: number,
  endQuote: number,
  endBase: number,
  klines: import("../prices").Kline[],
): BacktestResult {
  const lastPrice = klines[klines.length - 1]!.close;
  const firstPrice = klines[0]!.open;
  const endValue = endQuote + endBase * lastPrice;
  const pnlAbs = endValue - startQuote;
  const pnlPct = (pnlAbs / startQuote) * 100;
  const buyHoldQty = (startQuote - startQuote * 0) / firstPrice; // ignore fee for HODL benchmark
  const buyHoldValue = buyHoldQty * lastPrice;
  const buyHoldPct = ((buyHoldValue - startQuote) / startQuote) * 100;

  // max drawdown on equity series
  let peak = -Infinity;
  let maxDd = 0;
  for (const p of equity) {
    if (p.equity > peak) peak = p.equity;
    const dd = peak > 0 ? ((p.equity - peak) / peak) * 100 : 0;
    if (dd < maxDd) maxDd = dd;
  }

  return {
    trades,
    equity,
    startQuote,
    endQuote,
    endBaseQty: endBase,
    endValue,
    pnlAbs,
    pnlPct,
    buyHoldValue,
    buyHoldPct,
    maxDrawdownPct: maxDd,
  };
}
