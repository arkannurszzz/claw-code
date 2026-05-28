/**
 * Net-profit calculator for an Indodax-vs-global arbitrage cycle.
 *
 * Cycle assumption (the most common pattern):
 *   1. Deposit IDR into Indodax (instant, fee 0).
 *   2. Buy the asset on the cheaper venue.
 *   3. Withdraw the asset on-chain to the more expensive venue.
 *   4. Sell, withdraw fiat home.
 *
 * Fees that actually bite:
 *   - Taker fee on each side (Indodax taker ~0.3%, Binance/Toko ~0.1%).
 *   - On-chain withdraw fee (flat USD/coin, depends on network).
 *   - Slippage (% of notional, configurable).
 *
 * Premium% input direction (matches `ArbitrageRow.premiumPct`):
 *   positive = Indodax > global → buy global, sell Indodax
 *   negative = global > Indodax → buy Indodax, sell global
 */

export type CalcInput = {
  notionalIdr: number; // total IDR you put in the cycle
  usdIdr: number; // current USD/IDR rate
  premiumPct: number; // signed premium, % (e.g. +1.2 or -0.8)
  indodaxFeePct: number; // e.g. 0.3 for 0.3%
  globalFeePct: number; // e.g. 0.1 for 0.1%
  withdrawFeeUsd: number; // on-chain withdraw fee in USD
  slippagePct: number; // e.g. 0.1 for 0.1% slippage estimate per leg
};

export type CalcResult = {
  /** Gross spread captured before any cost, in IDR. */
  grossIdr: number;
  /** Total cost (fees + withdrawal + slippage) in IDR. */
  totalCostIdr: number;
  /** grossIdr - totalCostIdr */
  netIdr: number;
  /** Net as % of notional. */
  netPct: number;
  /** Minimum premium % needed for net == 0 at the given notional/fees. */
  breakEvenPremiumPct: number;
  /** Is the trade profitable after all costs? */
  isProfitable: boolean;
  /** Cost breakdown (IDR). */
  breakdown: {
    indodaxFee: number;
    globalFee: number;
    withdrawFee: number;
    slippage: number;
  };
};

export function calcArbitrage(input: CalcInput): CalcResult {
  const {
    notionalIdr,
    usdIdr,
    premiumPct,
    indodaxFeePct,
    globalFeePct,
    withdrawFeeUsd,
    slippagePct,
  } = input;

  const safeNotional = Math.max(notionalIdr, 0);
  const grossIdr = safeNotional * (Math.abs(premiumPct) / 100);

  // Both venues take a cut on their leg → notional × fee% each.
  const indodaxFee = safeNotional * (indodaxFeePct / 100);
  const globalFee = safeNotional * (globalFeePct / 100);
  // No trade happens when notional is 0 → withdraw fee doesn't apply either.
  const withdrawFee =
    safeNotional > 0
      ? Math.max(withdrawFeeUsd, 0) * (Number.isFinite(usdIdr) ? usdIdr : 0)
      : 0;
  // Slippage hits both legs.
  const slippage = safeNotional * ((slippagePct * 2) / 100);

  const totalCostIdr = indodaxFee + globalFee + withdrawFee + slippage;
  const netIdr = grossIdr - totalCostIdr;
  const netPct = safeNotional > 0 ? (netIdr / safeNotional) * 100 : 0;

  // Break-even premium = totalCost / notional * 100  (in %)
  const breakEvenPremiumPct =
    safeNotional > 0 ? (totalCostIdr / safeNotional) * 100 : Infinity;

  return {
    grossIdr,
    totalCostIdr,
    netIdr,
    netPct,
    breakEvenPremiumPct,
    isProfitable: netIdr > 0,
    breakdown: { indodaxFee, globalFee, withdrawFee, slippage },
  };
}
