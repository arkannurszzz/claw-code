import { describe, expect, it } from "vitest";
import type { Kline } from "../src/lib/prices";
import { buildGridLevels, runBacktest } from "../src/lib/strategies/engine";
import type { DcaConfig, GridConfig } from "../src/lib/strategies/types";

function kline(t: number, o: number, h: number, l: number, c: number): Kline {
  return {
    openTime: t,
    open: o,
    high: h,
    low: l,
    close: c,
    volume: 0,
    closeTime: t + 3_600_000 - 1,
  };
}

describe("buildGridLevels", () => {
  it("evenly spaces levels inclusive of bounds", () => {
    expect(buildGridLevels(100, 200, 5)).toEqual([100, 125, 150, 175, 200]);
  });
});

describe("runBacktest — DCA", () => {
  const klines: Kline[] = [
    kline(0, 100, 101, 99, 100),
    kline(3_600_000, 100, 101, 99, 110),
    kline(7_200_000, 110, 112, 109, 120),
    kline(10_800_000, 120, 122, 119, 130),
  ];

  it("buys at every interval and shows profit on uptrend", () => {
    const cfg: DcaConfig = {
      kind: "dca",
      symbol: "BTCUSDT",
      intervalHours: 1,
      amountPerBuy: 100,
      startQuote: 1000,
      feePct: 0,
    };
    const r = runBacktest({ klines, config: cfg });
    expect(r.trades).toHaveLength(4);
    expect(r.trades.every((t) => t.side === "buy")).toBe(true);
    expect(r.endQuote).toBeCloseTo(1000 - 4 * 100, 5);
    expect(r.endValue).toBeGreaterThan(1000);
    expect(r.pnlPct).toBeGreaterThan(0);
  });

  it("respects available quote (won't go negative)", () => {
    const cfg: DcaConfig = {
      kind: "dca",
      symbol: "BTCUSDT",
      intervalHours: 1,
      amountPerBuy: 400,
      startQuote: 500,
      feePct: 0,
    };
    const r = runBacktest({ klines, config: cfg });
    expect(r.trades).toHaveLength(1);
    expect(r.endQuote).toBeGreaterThanOrEqual(0);
  });

  it("applies fee", () => {
    const cfg: DcaConfig = {
      kind: "dca",
      symbol: "BTCUSDT",
      intervalHours: 1,
      amountPerBuy: 100,
      startQuote: 200,
      feePct: 0.01,
    };
    const r = runBacktest({ klines, config: cfg });
    expect(r.trades[0]!.qty).toBeCloseTo((100 - 1) / 100, 5);
  });
});

describe("runBacktest — Grid", () => {
  it("buys when price drops through a level and sells when it rises through one above", () => {
    const klines: Kline[] = [
      kline(0, 100, 100, 100, 100),
      // candle that drops from 100 to 80, crosses level 90
      kline(3_600_000, 100, 100, 80, 80),
      // candle that rises from 80 to 100, crosses level 90 upward
      kline(7_200_000, 80, 100, 80, 100),
    ];
    const cfg: GridConfig = {
      kind: "grid",
      symbol: "BTCUSDT",
      lower: 80,
      upper: 100,
      grids: 3, // levels: 80, 90, 100
      qtyPerGrid: 1,
      startQuote: 1000,
      feePct: 0,
    };
    const r = runBacktest({ klines, config: cfg });
    const buys = r.trades.filter((t) => t.side === "buy");
    const sells = r.trades.filter((t) => t.side === "sell");
    expect(buys.length).toBeGreaterThan(0);
    expect(sells.length).toBeGreaterThan(0);
    // Net should be positive on this round-trip
    expect(r.pnlAbs).toBeGreaterThan(0);
  });

  it("returns empty result for invalid bounds", () => {
    const cfg: GridConfig = {
      kind: "grid",
      symbol: "BTCUSDT",
      lower: 100,
      upper: 50,
      grids: 5,
      qtyPerGrid: 1,
      startQuote: 1000,
      feePct: 0,
    };
    const r = runBacktest({ klines: [kline(0, 100, 100, 100, 100)], config: cfg });
    expect(r.trades).toHaveLength(0);
  });
});

describe("runBacktest — empty input", () => {
  it("returns zero PnL when no klines", () => {
    const r = runBacktest({
      klines: [],
      config: {
        kind: "dca",
        symbol: "X",
        intervalHours: 1,
        amountPerBuy: 1,
        startQuote: 100,
        feePct: 0,
      },
    });
    expect(r.pnlAbs).toBe(0);
    expect(r.endValue).toBe(100);
  });
});
