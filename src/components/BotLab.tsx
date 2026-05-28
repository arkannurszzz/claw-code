"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardBody, CardHeader, StatTile } from "@/components/Card";
import { Field, inputClsCompact as inputCls } from "@/components/Form";
import type { Kline } from "@/lib/prices";
import { formatPercent, formatUsd } from "@/lib/format";
import { runBacktest } from "@/lib/strategies/engine";
import type { BacktestResult, StrategyConfig } from "@/lib/strategies/types";

const INTERVALS = ["1h", "4h", "1d"] as const;
const SYMBOLS = ["BTC", "ETH", "SOL", "BNB", "DOGE"];

type Strategy = "dca" | "grid";

export function BotLab() {
  const [symbol, setSymbol] = useState("BTC");
  const [interval, setInterval] = useState<(typeof INTERVALS)[number]>("4h");
  const [limit, setLimit] = useState(500);
  const [strategy, setStrategy] = useState<Strategy>("dca");
  const [klines, setKlines] = useState<Kline[]>([]);
  const [loadingKlines, setLoadingKlines] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // DCA params
  const [dcaIntervalH, setDcaIntervalH] = useState(24);
  const [dcaAmount, setDcaAmount] = useState(50);
  // Grid params
  const [gridLower, setGridLower] = useState(60_000);
  const [gridUpper, setGridUpper] = useState(120_000);
  const [grids, setGrids] = useState(8);
  const [qtyPerGrid, setQtyPerGrid] = useState(0.001);
  // Common
  const [startQuote, setStartQuote] = useState(1000);
  const [feePct, setFeePct] = useState(0.001);

  useEffect(() => {
    let cancelled = false;
    setLoadingKlines(true);
    setError(null);
    fetch(`/api/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`, { cache: "no-store" })
      .then(async (r) => {
        const j = (await r.json()) as { klines?: Kline[]; error?: string };
        if (cancelled) return;
        if (!r.ok || !j.klines) {
          setError(j.error ?? `HTTP ${r.status}`);
          setKlines([]);
        } else {
          setKlines(j.klines);
          // Auto-fit grid bounds when klines load and bounds look out-of-range
          if (j.klines.length > 0) {
            const min = Math.min(...j.klines.map((k) => k.low));
            const max = Math.max(...j.klines.map((k) => k.high));
            setGridLower((cur) => (cur < min || cur > max ? roundNice(min) : cur));
            setGridUpper((cur) => (cur < min || cur > max ? roundNice(max) : cur));
          }
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Error");
          setKlines([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingKlines(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol, interval, limit]);

  const config: StrategyConfig = useMemo(() => {
    if (strategy === "dca") {
      return {
        kind: "dca",
        symbol,
        intervalHours: dcaIntervalH,
        amountPerBuy: dcaAmount,
        startQuote,
        feePct,
      };
    }
    return {
      kind: "grid",
      symbol,
      lower: gridLower,
      upper: gridUpper,
      grids,
      qtyPerGrid,
      startQuote,
      feePct,
    };
  }, [strategy, symbol, dcaIntervalH, dcaAmount, gridLower, gridUpper, grids, qtyPerGrid, startQuote, feePct]);

  const result: BacktestResult = useMemo(() => {
    return runBacktest({ klines, config });
  }, [klines, config]);

  const buyTrades = result.trades.filter((t) => t.side === "buy").length;
  const sellTrades = result.trades.filter((t) => t.side === "sell").length;
  const beatsHodl = result.pnlPct > result.buyHoldPct;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Konfigurasi" subtitle="Pilih pasangan, timeframe, dan strategi. Backtest jalan otomatis di browser lo." />
        <CardBody>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="Symbol">
              <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className={inputCls}>
                {SYMBOLS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Interval">
              <select value={interval} onChange={(e) => setInterval(e.target.value as (typeof INTERVALS)[number])} className={inputCls}>
                {INTERVALS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Bars">
              <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} className={inputCls}>
                {[200, 500, 1000].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </Field>
            <Field label="Strategi">
              <select value={strategy} onChange={(e) => setStrategy(e.target.value as Strategy)} className={inputCls}>
                <option value="dca">DCA</option>
                <option value="grid">Grid</option>
              </select>
            </Field>
            <Field label="Modal awal (USD)">
              <input type="number" min={10} value={startQuote} onChange={(e) => setStartQuote(Number(e.target.value))} className={inputCls} />
            </Field>
            <Field label="Fee per trade">
              <select value={feePct} onChange={(e) => setFeePct(Number(e.target.value))} className={inputCls}>
                <option value={0}>0% (testnet)</option>
                <option value={0.001}>0.1% (Binance/Tokocrypto spot)</option>
                <option value={0.003}>0.3% (Indodax taker)</option>
              </select>
            </Field>
            {strategy === "dca" ? (
              <>
                <Field label="Interval beli (jam)">
                  <input type="number" min={1} value={dcaIntervalH} onChange={(e) => setDcaIntervalH(Number(e.target.value))} className={inputCls} />
                </Field>
                <Field label="Jumlah per beli (USD)">
                  <input type="number" min={1} value={dcaAmount} onChange={(e) => setDcaAmount(Number(e.target.value))} className={inputCls} />
                </Field>
              </>
            ) : (
              <>
                <Field label="Batas bawah (USD)">
                  <input type="number" min={0} value={gridLower} onChange={(e) => setGridLower(Number(e.target.value))} className={inputCls} />
                </Field>
                <Field label="Batas atas (USD)">
                  <input type="number" min={0} value={gridUpper} onChange={(e) => setGridUpper(Number(e.target.value))} className={inputCls} />
                </Field>
                <Field label="Jumlah grid">
                  <input type="number" min={2} max={50} value={grids} onChange={(e) => setGrids(Number(e.target.value))} className={inputCls} />
                </Field>
                <Field label="Qty per grid">
                  <input type="number" min={0} step={0.0001} value={qtyPerGrid} onChange={(e) => setQtyPerGrid(Number(e.target.value))} className={inputCls} />
                </Field>
              </>
            )}
          </div>
          {error && (
            <div className="mt-3 rounded-md border border-rose-500/30 bg-rose-500/5 px-3 py-2 text-sm text-rose-400">
              {error}
            </div>
          )}
          {loadingKlines && (
            <p className="mt-3 text-xs text-zinc-500">Memuat data harga…</p>
          )}
        </CardBody>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile
          label="P&L Strategi"
          value={`${result.pnlPct >= 0 ? "+" : ""}${formatPercent(result.pnlPct)}`}
          sub={`${result.pnlAbs >= 0 ? "+" : ""}${formatUsd(result.pnlAbs)}`}
          tone={result.pnlPct > 0 ? "good" : result.pnlPct < 0 ? "bad" : "default"}
        />
        <StatTile
          label="Buy & Hold"
          value={`${result.buyHoldPct >= 0 ? "+" : ""}${formatPercent(result.buyHoldPct)}`}
          sub={beatsHodl ? "Strategi menang" : "HODL menang"}
          tone={beatsHodl ? "good" : "bad"}
        />
        <StatTile
          label="Max Drawdown"
          value={formatPercent(result.maxDrawdownPct)}
          tone="bad"
        />
        <StatTile
          label="Trade total"
          value={`${result.trades.length}`}
          sub={`${buyTrades} beli · ${sellTrades} jual`}
        />
      </div>

      <Card>
        <CardHeader title="Equity vs Harga" subtitle="Garis hijau = nilai portofolio (USD), garis biru = harga (skala kanan)." />
        <CardBody>
          <div className="h-[320px] w-full">
            {result.equity.length === 0 ? (
              <div className="grid h-full place-items-center text-sm text-zinc-500">Tidak ada data</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.equity}>
                  <CartesianGrid strokeOpacity={0.08} vertical={false} />
                  <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} tickFormatter={(t: number) => new Date(t).toLocaleDateString()} tick={{ fill: "currentColor", fillOpacity: 0.6, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={40} />
                  <YAxis yAxisId="left" tickFormatter={(v: number) => formatUsd(v)} tick={{ fill: "currentColor", fillOpacity: 0.6, fontSize: 11 }} axisLine={false} tickLine={false} width={70} />
                  <YAxis yAxisId="right" orientation="right" tickFormatter={(v: number) => formatUsd(v)} tick={{ fill: "currentColor", fillOpacity: 0.4, fontSize: 11 }} axisLine={false} tickLine={false} width={70} />
                  <Tooltip contentStyle={{ background: "rgba(24,24,27,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fafafa", fontSize: 12 }} labelFormatter={(t: number) => new Date(t).toLocaleString()} formatter={(v: number, name: string) => [formatUsd(v), name === "equity" ? "Portofolio" : "Harga"]} />
                  <Line yAxisId="left" type="monotone" dataKey="equity" stroke="#10b981" strokeWidth={2} dot={false} />
                  <Line yAxisId="right" type="monotone" dataKey="price" stroke="#0ea5e9" strokeWidth={1.5} strokeOpacity={0.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={`Trade log (${result.trades.length})`} subtitle="Tiap baris = simulasi eksekusi pada candle Binance." />
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-zinc-50 dark:bg-zinc-900/60">
              <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-3 py-2">Waktu</th>
                <th className="px-3 py-2">Side</th>
                <th className="px-3 py-2 text-right">Harga</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Cost / Proceeds</th>
              </tr>
            </thead>
            <tbody>
              {result.trades.length === 0 && (
                <tr><td colSpan={5} className="px-3 py-4 text-center text-zinc-500">Belum ada trade — coba ubah parameter.</td></tr>
              )}
              {result.trades.slice(-200).reverse().map((t, i) => (
                <tr key={i} className="border-t border-zinc-100 dark:border-zinc-800/60">
                  <td className="px-3 py-1.5 font-mono">{new Date(t.ts).toLocaleString()}</td>
                  <td className={`px-3 py-1.5 font-semibold ${t.side === "buy" ? "text-emerald-500" : "text-rose-500"}`}>{t.side.toUpperCase()}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{formatUsd(t.price)}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{t.qty.toFixed(6)}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{formatUsd(t.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader title="Distribusi harga" subtitle="Range harga di periode backtest. Pakai untuk set grid bounds yang masuk akal." />
        <CardBody>
          <div className="h-[140px]">
            {klines.length > 0 && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={klines.map((k) => ({ t: k.closeTime, c: k.close }))}>
                  <defs>
                    <linearGradient id="kfill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="c" stroke="#0ea5e9" strokeWidth={1.5} fill="url(#kfill)" />
                  <XAxis dataKey="t" hide />
                  <YAxis hide domain={["auto", "auto"]} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function roundNice(n: number): number {
  if (n <= 0) return 0;
  const mag = Math.pow(10, Math.floor(Math.log10(n)));
  return Math.round(n / mag) * mag;
}
