import { PartnerCard } from "@/components/PartnerCard";
import { PARTNERS, getPartnerCodeFromEnv } from "@/lib/affiliate";

export const metadata = { title: "Crypto Affiliate — Cuan Toolkit" };

export default function AffiliatePage() {
  const partnersWithCode = PARTNERS.map((p) => ({
    partner: p,
    hasCode: !!getPartnerCodeFromEnv(p.id),
  }));

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Crypto Affiliate</h1>
        <p className="max-w-3xl text-sm text-zinc-500">
          Halaman ini halaman umpan SEO punya lo: orang baca-bandingin bursa, klik tombol
          “Daftar via link gw”, redirect ke <code className="font-mono">/go/&lt;partner&gt;</code> yang
          (1) catat klik di <code className="font-mono">data/clicks.json</code> dan (2) lempar
          ke URL pendaftaran dengan kode referral lo. Setiap orang yang trade lewat link itu = komisi seumur hidup.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {partnersWithCode.map(({ partner, hasCode }) => (
          <PartnerCard key={partner.id} partner={partner} hasCode={hasCode} />
        ))}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-base font-semibold">Cara dapat duit dari sini</h2>
        <ol className="mt-3 space-y-2 text-sm text-zinc-600 dark:text-zinc-300">
          <li><strong>1.</strong> Daftar sebagai affiliate di tiap bursa (link bursa biasanya di footer mereka — cari "Referral" atau "Affiliate Program").</li>
          <li><strong>2.</strong> Set kode referral di <code className="font-mono">.env.local</code> sesuai contoh di <code className="font-mono">.env.example</code>.</li>
          <li><strong>3.</strong> Bagikan link <code className="font-mono">/go/binance</code>, <code className="font-mono">/go/bybit</code>, dst. ke audiens lo (Twitter/X, Telegram, IG, blog).</li>
          <li><strong>4.</strong> Lihat klik & traffic di <a href="/admin" className="text-emerald-500 underline">/admin</a>. Komisi cair di dashboard masing-masing bursa.</li>
        </ol>
        <p className="mt-3 rounded-md border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
          Realistis: bisa berbulan-bulan sebelum dapet komisi pertama, dan butuh traffic.
          Bukan get-rich-quick — ini income jangka panjang yang ngalir kalau ada pembaca yang aktif trade.
        </p>
      </section>
    </div>
  );
}
