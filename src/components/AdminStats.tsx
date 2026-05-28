"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardBody, CardHeader, StatTile } from "@/components/Card";
import type { ClickStats } from "@/lib/click-store";

export function AdminStats() {
  const [data, setData] = useState<ClickStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/affiliate/stats", { cache: "no-store" });
        const j = (await res.json()) as ClickStats & { error?: string };
        if (cancelled) return;
        if (!res.ok) setError(j.error ?? `HTTP ${res.status}`);
        else {
          setData(j);
          setError(null);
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

  if (loading && !data) return <p className="text-sm text-zinc-500">Loading…</p>;
  if (error) return <p className="text-sm text-rose-500">{error}</p>;
  if (!data) return null;

  const partners = Object.entries(data.byPartner).sort(([, a], [, b]) => b - a);
  const sources = Object.entries(data.bySource).sort(([, a], [, b]) => b - a);
  const topPartner = partners[0]?.[0] ?? "—";
  const topSource = sources[0]?.[0] ?? "—";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Total klik" value={data.total} />
        <StatTile label="Partner teratas" value={topPartner} />
        <StatTile label="Source teratas" value={topSource} />
        <StatTile label="Hari aktif" value={data.byDay.length} />
      </div>

      <Card>
        <CardHeader title="Klik per hari" subtitle="Berdasarkan tanggal UTC dari redirect log /go/*." />
        <CardBody>
          <div className="h-[260px]">
            {data.byDay.length === 0 ? (
              <div className="grid h-full place-items-center text-sm text-zinc-500">
                Belum ada klik. Buka <a href="/affiliate" className="text-emerald-500 underline">/affiliate</a> dan klik salah satu link partner.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.byDay}>
                  <CartesianGrid strokeOpacity={0.08} vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "currentColor", fillOpacity: 0.6, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: "currentColor", fillOpacity: 0.6, fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip contentStyle={{ background: "rgba(24,24,27,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fafafa", fontSize: 12 }} />
                  <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Per partner" />
          <CardBody>
            {partners.length === 0 ? (
              <p className="text-sm text-zinc-500">—</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {partners.map(([k, v]) => (
                  <li key={k} className="flex items-center justify-between">
                    <span className="capitalize">{k}</span>
                    <span className="font-mono tabular-nums">{v}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Per source" subtitle="utm_source / referrer / 'direct'." />
          <CardBody>
            {sources.length === 0 ? (
              <p className="text-sm text-zinc-500">—</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {sources.slice(0, 8).map(([k, v]) => (
                  <li key={k} className="flex items-center justify-between gap-3">
                    <span className="truncate" title={k}>{k}</span>
                    <span className="font-mono tabular-nums">{v}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title={`Klik terakhir (${data.recent.length})`} />
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-zinc-50 dark:bg-zinc-900/60">
              <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-3 py-2">Waktu</th>
                <th className="px-3 py-2">Partner</th>
                <th className="px-3 py-2">Source</th>
                <th className="px-3 py-2">Campaign</th>
                <th className="px-3 py-2">UA</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.map((c, i) => (
                <tr key={i} className="border-t border-zinc-100 dark:border-zinc-800/60">
                  <td className="px-3 py-1.5 font-mono">{new Date(c.ts).toLocaleString()}</td>
                  <td className="px-3 py-1.5 capitalize">{c.partner}</td>
                  <td className="px-3 py-1.5 truncate" title={c.source ?? "direct"}>{c.source ?? "direct"}</td>
                  <td className="px-3 py-1.5">{c.campaign ?? "—"}</td>
                  <td className="px-3 py-1.5 truncate text-zinc-500" title={c.userAgent ?? ""}>{(c.userAgent ?? "").slice(0, 40)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
