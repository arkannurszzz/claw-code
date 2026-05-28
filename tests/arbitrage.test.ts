import { describe, expect, it } from "vitest";
import {
  buildArbitrageRows,
  detectOpportunities,
  TRACKED_PAIRS,
  type IndodaxTicker,
} from "../src/lib/arbitrage";
import type { SpotPrice } from "../src/lib/prices";

const ticker = (overrides: Partial<IndodaxTicker> = {}): IndodaxTicker => ({
  buy: "0",
  sell: "0",
  last: "0",
  high: "0",
  low: "0",
  vol_idr: "0",
  ...overrides,
});

const price = (symbol: string, usd: number): SpotPrice => ({ symbol, usd });

describe("buildArbitrageRows", () => {
  const usdIdr = 16_000;

  it("computes premium when both feeds present", () => {
    const rows = buildArbitrageRows({
      pairs: [TRACKED_PAIRS[0]!], // BTC
      indodax: { btc_idr: ticker({ buy: "1640000000", sell: "1648000000" }) },
      global: { BTC: price("BTC", 100_000) },
      usdIdr,
    });
    expect(rows).toHaveLength(1);
    const r = rows[0]!;
    expect(r.globalUsd).toBe(100_000);
    expect(r.globalIdr).toBe(100_000 * usdIdr);
    // (1648000000 - 1600000000) / 1600000000 = 0.03 → 3%
    expect(r.premiumPct).toBeCloseTo(3, 5);
    expect(r.spreadAbs).toBe(48_000_000);
  });

  it("returns nulls when one feed is missing", () => {
    const rows = buildArbitrageRows({
      pairs: [TRACKED_PAIRS[1]!], // ETH
      indodax: {}, // missing
      global: { ETH: price("ETH", 3_000) },
      usdIdr,
    });
    expect(rows[0]!.indodaxBuy).toBeNull();
    expect(rows[0]!.premiumPct).toBeNull();
  });

  it("handles zero global price safely", () => {
    const rows = buildArbitrageRows({
      pairs: [TRACKED_PAIRS[0]!],
      indodax: { btc_idr: ticker({ buy: "1", sell: "1" }) },
      global: { BTC: price("BTC", 0) },
      usdIdr,
    });
    expect(rows[0]!.premiumPct).toBeNull();
  });
});

describe("detectOpportunities", () => {
  it("filters by absolute threshold", () => {
    const baseRow = {
      base: "X",
      indodaxBuy: 0,
      indodaxSell: 0,
      globalUsd: 0,
      globalIdr: 0,
      spreadAbs: 0,
    };
    const rows = [
      { ...baseRow, base: "A", premiumPct: 0.3 },
      { ...baseRow, base: "B", premiumPct: -1.5 },
      { ...baseRow, base: "C", premiumPct: 2 },
      { ...baseRow, base: "D", premiumPct: null },
    ];
    const opps = detectOpportunities(rows, 1).map((r) => r.base);
    expect(opps).toEqual(["B", "C"]);
  });
});
