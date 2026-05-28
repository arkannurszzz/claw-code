"use client";

import Link from "next/link";
import { useState } from "react";
import type { Partner } from "@/lib/affiliate";

export function PartnerCard({ partner, hasCode }: { partner: Partner; hasCode: boolean }) {
  const [copied, setCopied] = useState(false);
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/go/${partner.id}` : `/go/${partner.id}`;
  return (
    <div className="relative overflow-hidden rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-20 blur-2xl"
        style={{ background: partner.brandColor }}
      />
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{partner.name}</h3>
          <p className="text-sm text-zinc-500">{partner.tagline}</p>
        </div>
        <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-500">
          Komisi {partner.commissionPct}%
        </span>
      </div>
      <ul className="mt-4 space-y-1 text-sm text-zinc-600 dark:text-zinc-300">
        {partner.highlights.map((h) => (
          <li key={h} className="flex gap-2">
            <span className="mt-0.5 text-emerald-500">✓</span>
            <span>{h}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs text-zinc-500">
        <div>
          <dt>Maker fee</dt>
          <dd className="font-mono text-zinc-900 dark:text-zinc-100">{partner.fees.maker}%</dd>
        </div>
        <div>
          <dt>Taker fee</dt>
          <dd className="font-mono text-zinc-900 dark:text-zinc-100">{partner.fees.taker}%</dd>
        </div>
        <div>
          <dt>KYC</dt>
          <dd className="text-zinc-900 dark:text-zinc-100">{partner.kyc}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-col gap-2">
        <Link
          href={`/go/${partner.id}`}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center justify-center rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
        >
          Daftar via link gw ↗
        </Link>
        {!hasCode && (
          <p className="text-xs text-amber-500">
            Kode referral belum di-set. Set <code className="font-mono">NEXT_PUBLIC_{partner.id.toUpperCase()}_REF</code> di .env.local.
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="text-xs text-zinc-500 hover:text-emerald-500"
        >
          {copied ? "Tersalin ✓" : `Salin link share: ${shareUrl}`}
        </button>
      </div>
    </div>
  );
}
