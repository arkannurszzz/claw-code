import { ArbitrageTable } from "@/components/ArbitrageTable";

export const metadata = { title: "Arbitrage Scanner — Cuan Toolkit" };

export default function ArbitragePage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Arbitrage Scanner</h1>
        <p className="mt-1 max-w-3xl text-sm text-zinc-500">
          Scan harga BTC/ETH dan coin populer di Indodax (IDR) vs Binance (USDT, dikonversi via kurs USD/IDR live).
          Refresh otomatis tiap 30 detik. Eksekusi <strong>manual</strong> — alat ini gak nge-trade buat lo.
        </p>
      </header>
      <ArbitrageTable />
    </div>
  );
}
