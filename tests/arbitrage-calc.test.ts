import { describe, expect, it } from "vitest";
import { calcArbitrage } from "../src/lib/arbitrage-calc";

const base = {
  notionalIdr: 10_000_000,
  usdIdr: 16_000,
  premiumPct: 1.5,
  indodaxFeePct: 0.3,
  globalFeePct: 0.1,
  withdrawFeeUsd: 3,
  slippagePct: 0.1,
};

describe("calcArbitrage", () => {
  it("computes gross from |premiumPct|", () => {
    const r = calcArbitrage({ ...base, premiumPct: 1.5 });
    expect(r.grossIdr).toBe(150_000); // 10M × 1.5%
  });

  it("uses absolute value of premium (sign-agnostic for gross)", () => {
    const pos = calcArbitrage({ ...base, premiumPct: 1.2 });
    const neg = calcArbitrage({ ...base, premiumPct: -1.2 });
    expect(pos.grossIdr).toBe(neg.grossIdr);
    expect(pos.netIdr).toBe(neg.netIdr);
  });

  it("breakdown sums to totalCostIdr", () => {
    const r = calcArbitrage(base);
    const sum =
      r.breakdown.indodaxFee +
      r.breakdown.globalFee +
      r.breakdown.withdrawFee +
      r.breakdown.slippage;
    expect(sum).toBeCloseTo(r.totalCostIdr, 5);
  });

  it("counts slippage twice (both legs)", () => {
    const r = calcArbitrage({ ...base, slippagePct: 0.1 });
    // 10M × (0.1×2)% = 20k
    expect(r.breakdown.slippage).toBe(20_000);
  });

  it("withdraw fee scales by usdIdr", () => {
    const r = calcArbitrage({ ...base, withdrawFeeUsd: 5, usdIdr: 16_000 });
    expect(r.breakdown.withdrawFee).toBe(80_000);
  });

  it("netIdr = grossIdr - totalCostIdr", () => {
    const r = calcArbitrage(base);
    expect(r.netIdr).toBeCloseTo(r.grossIdr - r.totalCostIdr, 5);
  });

  it("flags isProfitable correctly", () => {
    const wide = calcArbitrage({ ...base, premiumPct: 3 });
    expect(wide.isProfitable).toBe(true);
    const narrow = calcArbitrage({ ...base, premiumPct: 0.1 });
    expect(narrow.isProfitable).toBe(false);
  });

  it("break-even premium equals totalCost / notional", () => {
    const r = calcArbitrage({ ...base, premiumPct: 5 });
    expect(r.breakEvenPremiumPct).toBeCloseTo((r.totalCostIdr / base.notionalIdr) * 100, 5);
    // and a trade at exactly break-even net out to ~0
    const at = calcArbitrage({ ...base, premiumPct: r.breakEvenPremiumPct });
    expect(at.netIdr).toBeCloseTo(0, 2);
  });

  it("handles zero notional safely", () => {
    const r = calcArbitrage({ ...base, notionalIdr: 0 });
    expect(r.grossIdr).toBe(0);
    expect(r.netIdr).toBe(0);
    expect(r.netPct).toBe(0);
    expect(r.breakEvenPremiumPct).toBe(Infinity);
    expect(r.isProfitable).toBe(false);
  });

  it("handles negative notional as zero", () => {
    const r = calcArbitrage({ ...base, notionalIdr: -100 });
    expect(r.grossIdr).toBe(0);
  });

  it("handles non-finite usdIdr (treats withdraw as 0)", () => {
    const r = calcArbitrage({ ...base, usdIdr: NaN });
    expect(r.breakdown.withdrawFee).toBe(0);
  });

  it("netPct is netIdr / notional × 100", () => {
    const r = calcArbitrage(base);
    expect(r.netPct).toBeCloseTo((r.netIdr / base.notionalIdr) * 100, 5);
  });
});
