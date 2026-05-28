"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardBody, CardHeader, StatTile } from "@/components/Card";
import { Field, inputCls } from "@/components/Form";
import type { ArbitrageRow } from "@/lib/arbitrage";
import { calcArbitrage } from "@/lib/arbitrage-calc";
import { colorForChange, formatCompactIdr, formatIdr, formatPercent } from "@/lib/format";

type Props = {
  rows: ArbitrageRow[];
  usdIdr: number;
};

const STORAGE_KEY = "cn.arb.calc.v1";

type Persisted = {
  base: string | null;
  notionalIdr: number;
  indodaxFeePct: number;
  globalFeePct: number;
  withdrawFeeUsd: number;
  slippagePct: number;
};

const DEFAULTS: Persisted = {
  base: null,
  notionalIdr: 10_000_000,
  indodaxFeePct: 0.3,
  globalFeePct: 0.1,
  withdrawFeeUsd: 3,
  slippagePct: 0.1,
};

function readPersisted(): Persisted {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const p = JSON.parse(raw) as Partial<Persisted>;
    return { ...DEFAULTS, ...p };
  } catch {
    return DEFAULTS;
  }
}

export function ArbitrageCalculator({ rows, usdIdr }: Props) {
  const [state, setState] = useState<Persisted>(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readPersisted());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  // Pick first available row if user hasn't chosen a base yet.
  const selectedBase = state.base ?? rows[0]?.base ?? null;
  const selectedRow = useMemo(
    () => rows.find((r) => r.base === selectedBase) ?? null,
    [rows, selectedBase],
  );

  const result = useMemo(() => {
    return calcArbitrage({
      notionalIdr: state.notionalIdr,
      usdIdr,
      premiumPct: selectedRow?.premiumPct ?? 0,
      indodaxFeePct: state.indodaxFeePct,
      globalFeePct: state.globalFeePct,
      withdrawFeeUsd: state.withdrawFeeUsd,
      slippagePct: state.slippagePct,
    });
  }, [state, usdIdr, selectedRow]);

  function update<K extends keyof Persisted>(key: K, value: Persisted[K]) {
    setState((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <Card>
      <CardHeader
        title="Kalkulator Untung-Rugi"
        subtitle="Hitung net profit & break-even setelah fee, withdraw, dan slippage. Premium ngambil dari pair yang lo pilih di tabel."
      />
      <CardBody className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Pair">
            <select
              value={selectedBase ?? ""}
              onChange={(e) => update("base", e.target.value)}
              className={inputCls}
            >
              {rows.map((r) => (
                <option key={r.base} value={r.base}>
                  {r.base}
                  {r.premiumPct != null ? ` (${r.premiumPct > 0 ? "+" : ""}${r.premiumPct.toFixed(2)}%)` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Notional (IDR)">
            <input
              type="number"
              min={0}
              step={100000}
              value={state.notionalIdr}
              onChange={(e) => update("notionalIdr", Number(e.target.value))}
              className={inputCls}
            />
          </Field>
          <Field label="Fee Indodax %">
            <input
              type="number"
              min={0}
              step={0.05}
              value={state.indodaxFeePct}
              onChange={(e) => update("indodaxFeePct", Number(e.target.value))}
              className={inputCls}
            />
          </Field>
          <Field label="Fee bursa luar %">
            <input
              type="number"
              min={0}
              step={0.05}
              value={state.globalFeePct}
              onChange={(e) => update("globalFeePct", Number(e.target.value))}
              className={inputCls}
            />
          </Field>
          <Field label="Withdraw fee (USD)">
            <input
              type="number"
              min={0}
              step={0.5}
              value={state.withdrawFeeUsd}
              onChange={(e) => update("withdrawFeeUsd", Number(e.target.value))}
              className={inputCls}
            />
          </Field>
          <Field label="Slippage per leg %">
            <input
              type="number"
              min={0}
              step={0.05}
              value={state.slippagePct}
              onChange={(e) => update("slippagePct", Number(e.target.value))}
              className={inputCls}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile
            label="Premium pair"
            value={
              selectedRow?.premiumPct != null
                ? `${selectedRow.premiumPct > 0 ? "+" : ""}${formatPercent(selectedRow.premiumPct)}`
                : "—"
            }
            tone={
              selectedRow?.premiumPct != null && selectedRow.premiumPct > 0
                ? "good"
                : selectedRow?.premiumPct != null && selectedRow.premiumPct < 0
                  ? "bad"
                  : "default"
            }
          />
          <StatTile
            label="Gross"
            value={formatCompactIdr(result.grossIdr)}
            sub="Sebelum fee/slippage"
          />
          <StatTile
            label="Total biaya"
            value={formatCompactIdr(result.totalCostIdr)}
            tone="bad"
          />
          <StatTile
            label="Net profit"
            value={`${formatCompactIdr(result.netIdr)} (${formatPercent(result.netPct)})`}
            tone={result.isProfitable ? "good" : "bad"}
            sub={
              result.isProfitable
                ? `Cuan ${formatIdr(result.netIdr)}`
                : `Rugi ${formatIdr(Math.abs(result.netIdr))}`
            }
          />
        </div>

        <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-3 text-sm dark:border-zinc-800 dark:bg-zinc-900/40">
          <div className="mb-2 text-xs uppercase tracking-wide text-zinc-500">Breakdown biaya</div>
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <CostLine label="Fee Indodax" value={result.breakdown.indodaxFee} />
            <CostLine label="Fee bursa luar" value={result.breakdown.globalFee} />
            <CostLine label="Withdraw on-chain" value={result.breakdown.withdrawFee} />
            <CostLine label="Slippage (2 leg)" value={result.breakdown.slippage} />
          </div>
        </div>

        <div
          className={`rounded-lg border p-3 text-sm ${
            result.isProfitable
              ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400"
              : "border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-400"
          }`}
        >
          <strong>Break-even premium:</strong>{" "}
          <span className={colorForChange(result.breakEvenPremiumPct * -1)}>
            {formatPercent(result.breakEvenPremiumPct)}
          </span>
          {" — "}
          {result.isProfitable
            ? `Premium sekarang ${formatPercent(Math.abs(selectedRow?.premiumPct ?? 0))} > break-even, eksekusi worth-it.`
            : `Premium sekarang ${formatPercent(Math.abs(selectedRow?.premiumPct ?? 0))} < break-even, tunggu spread lebih lebar.`}
        </div>
      </CardBody>
    </Card>
  );
}

function CostLine({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-zinc-500">{label}</span>
      <span className="font-mono tabular-nums">{formatIdr(value)}</span>
    </div>
  );
}
