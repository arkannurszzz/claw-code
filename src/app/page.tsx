import Link from "next/link";

const TOOLS = [
  {
    href: "/arbitrage",
    title: "Arbitrage Scanner",
    desc: "Pantau premium harga BTC/ETH/coin populer di Indodax vs Binance. Eksekusi manual saat spread cukup besar.",
    cta: "Buka scanner",
    accent: "from-emerald-500 to-cyan-500",
    risk: "Rendah (eksekusi manual)",
    capital: "Saldo di 2 bursa",
  },
  {
    href: "/bot",
    title: "Trading Bot Backtester",
    desc: "Tes strategi DCA & Grid pakai data harga historis Binance. Lihat P&L, drawdown, dan vs HODL sebelum risiko duit.",
    cta: "Backtest strategi",
    accent: "from-violet-500 to-fuchsia-500",
    risk: "Nol (paper-only)",
    capital: "Nol",
  },
  {
    href: "/affiliate",
    title: "Crypto Affiliate",
    desc: "Landing page perbandingan bursa + tracker klik. Pasang kode referral lo, share link, lacak konversi sendiri.",
    cta: "Daftar referral",
    accent: "from-amber-500 to-orange-500",
    risk: "Nol",
    capital: "Butuh traffic",
  },
  {
    href: "/shopee",
    title: "Shopee Affiliate",
    desc: "Bungkus link produk Shopee jadi link affiliate lo + auto-generate caption TikTok/IG dengan tone yang lo pilih.",
    cta: "Buat link",
    accent: "from-rose-500 to-pink-500",
    risk: "Nol",
    capital: "Butuh audience",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Cuan Toolkit</h1>
        <p className="max-w-2xl text-sm text-zinc-500">
          Empat alat sederhana yang lo pake langsung dari laptop. Software gak nyetak duit
          sendiri — alat ini cuma bantu lo eksekusi lebih cepat dan terukur. Modal, risiko,
          dan keputusan tetep di lo.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {TOOLS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="group relative overflow-hidden rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-emerald-500/50 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div
              className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br opacity-20 blur-2xl transition group-hover:opacity-40 ${t.accent}`}
            />
            <h2 className="text-lg font-semibold">{t.title}</h2>
            <p className="mt-1 text-sm text-zinc-500">{t.desc}</p>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-zinc-500">Risiko</dt>
                <dd className="mt-0.5 font-medium">{t.risk}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Modal</dt>
                <dd className="mt-0.5 font-medium">{t.capital}</dd>
              </div>
            </dl>
            <div className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-emerald-500">
              {t.cta} <span aria-hidden>→</span>
            </div>
          </Link>
        ))}
      </section>

      <section className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-700 dark:text-amber-400">
        <strong className="font-semibold">Disclaimer:</strong> Trading crypto & deposit di
        bursa = risiko kehilangan modal. Affiliate butuh traffic dulu sebelum payout.
        Pakai semua alat di sini sebagai bantuan, bukan jaminan profit. DYOR.
      </section>
    </div>
  );
}
