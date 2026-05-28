"use client";

import { useEffect, useMemo, useState } from "react";
import { ArbitrageCalculator } from "@/components/ArbitrageCalculator";
import { Card, CardBody, CardHeader, StatTile } from "@/components/Card";
import type { ArbitrageRow } from "@/lib/arbitrage";
import {
  colorForChange,
  formatCompactIdr,
  formatIdr,
  formatPercent,
  formatRelativeTime,
  formatUsd,
} from "@/lib/format";

type Response = { rows: ArbitrageRow[]; usdIdr: number; ts: number; error?: string };

export function ArbitrageTable() {
  const [data, setData] = useState<Response | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [threshold, setThreshold] = useState(0.5);
  const [lastUpdated, setLastUpdated] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/arbitrage", { cache: "no-store" });
        const json = (await res.json()) as Response;
        if (cancelled) return;
        if (!res.ok) {
          setError(json.error || `HTTP ${res.status}`);
        } else {
          setData(json);
          setError(null);
          setLastUpdated(Date.now());
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    const id = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const sorted = useMemo(() => {
    if (!data) return [];
    return [...data.rows].sort((a, b) => {
      const ax = a.premiumPct ?? -Infinity;
      const bx = b.premiumPct ?? -Infinity;
      return Math.abs(bx) - Math.abs(ax);
    });
  }, [data]);

  const opportunities = sorted.filter(
    (r) => r.premiumPct != null && Math.abs(r.premiumPct) >= threshold,
  ).length;

  const bestPremium = sorted[0]?.premiumPct ?? null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile
          label="Kurs USD/IDR"
          value={data ? formatIdr(data.usdIdr) : "—"}
          sub={lastUpdated > 0 ? `Update ${formatRelativeTime(lastUpdated)}` : undefined}
        />
        <StatTile
          label="Spread terbesar"
          value={
            bestPremium != null
              ? `${bestPremium > 0 ? "+" : ""}${formatPercent(bestPremium)}`
              : "—"
          }
          tone={bestPremium != null && bestPremium > 0 ? "good" : bestPremium != null && bestPremium < 0 ? "bad" : "default"}
        />
        <StatTile
          label="Peluang ≥ threshold"
          value={`${opportunities} pair`}
          sub={`Threshold: ${threshold.toFixed(2)}%`}
        />
      </div>

      <Card>
        <CardHeader
          title="Pasar Indodax vs Global"
          subtitle="Indodax dalam IDR, harga global (USD agregat dari major exchanges via CryptoCompare) dikonversi ke IDR via kurs live. Premium positif = jual di Indodax > beli di luar."
          right={
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-500">Threshold</label>
              <input
                type="range"
                min={0}
                max={5}
                step={0.1}
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
                className="w-32 accent-emerald-500"
              />
              <span className="w-12 text-right font-mono text-xs">{threshold.toFixed(1)}%</span>
            </div>
          }
        />
        {error && (
          <div className="border-b border-rose-500/30 bg-rose-500/5 px-4 py-2 text-sm text-rose-400">
            {error}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 dark:bg-zinc-900/60">
              <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-3 py-2">Coin</th>
                <th className="px-3 py-2 text-right">Indodax (Sell)</th>
                <th className="px-3 py-2 text-right">Indodax (Buy)</th>
                <th className="px-3 py-2 text-right">Global (USD)</th>
                <th className="px-3 py-2 text-right">Global → IDR</th>
                <th className="px-3 py-2 text-right">Premium %</th>
                <th className="px-3 py-2 text-right">Spread Abs</th>
                <th className="px-3 py-2 text-left">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading && !data && (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-sm text-zinc-500">
                    Loading…
                  </td>
                </tr>
              )}
              {sorted.map((r) => {
                const opp =
                  r.premiumPct != null && Math.abs(r.premiumPct) >= threshold;
                const direction = r.premiumPct != null && r.premiumPct > 0
                  ? "Beli global → jual Indodax"
                  : r.premiumPct != null
                    ? "Beli Indodax → jual global"
                    : "—";
                return (
                  <tr
                    key={r.base}
                    className={`border-t border-zinc-100 dark:border-zinc-800/60 ${opp ? "bg-emerald-500/5" : ""}`}
                  >
                    <td className="px-3 py-2 font-semibold">{r.base}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatIdr(r.indodaxSell)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatIdr(r.indodaxBuy)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatUsd(r.globalUsd)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatIdr(r.globalIdr)}
                    </td>
                    <td className={`px-3 py-2 text-right font-mono tabular-nums ${colorForChange(r.premiumPct)}`}>
                      {r.premiumPct != null
                        ? `${r.premiumPct > 0 ? "+" : ""}${formatPercent(r.premiumPct)}`
                        : "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatCompactIdr(r.spreadAbs)}
                    </td>
                    <td className="px-3 py-2 text-xs text-zinc-500">{direction}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <CardBody className="border-t border-zinc-200 dark:border-zinc-800">
          <p className="text-xs text-zinc-500">
            <strong>Catatan biaya nyata:</strong> withdraw fee on-chain ($1–5 USDT) +
            taker fee 0.1–0.3% di kedua sisi belum dipotong di tabel. Pakai kalkulator di bawah
            buat hitung break-even per pair sebelum eksekusi.
            Untuk akses bursa luar dari Indonesia, banyak yang lewat Tokocrypto (lokal partner Binance) atau OTC.
          </p>
        </CardBody>
      </Card>

      {data && sorted.length > 0 && (
        <ArbitrageCalculator rows={sorted} usdIdr={data.usdIdr} />
      )}
    </div>
  );
}
