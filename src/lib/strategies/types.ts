import type { Kline } from "../prices";

export type Trade = {
  ts: number;
  side: "buy" | "sell";
  price: number;
  qty: number;
  cost: number; // quote spent (buy) or received (sell), after fees
};

export type EquityPoint = { t: number; equity: number; price: number };

export type BacktestResult = {
  trades: Trade[];
  equity: EquityPoint[];
  startQuote: number;
  endQuote: number;
  endBaseQty: number;
  endValue: number; // endQuote + endBaseQty * lastPrice
  pnlAbs: number; // endValue - startQuote
  pnlPct: number;
  buyHoldValue: number;
  buyHoldPct: number;
  maxDrawdownPct: number;
};

export type StrategyConfig =
  | DcaConfig
  | GridConfig;

export type DcaConfig = {
  kind: "dca";
  symbol: string;
  intervalHours: number;
  amountPerBuy: number; // quote per buy
  startQuote: number;
  feePct: number;
};

export type GridConfig = {
  kind: "grid";
  symbol: string;
  lower: number;
  upper: number;
  grids: number; // 3..50
  qtyPerGrid: number; // base qty per buy/sell
  startQuote: number;
  feePct: number;
};

export type EngineParams = { klines: Kline[]; config: StrategyConfig };
