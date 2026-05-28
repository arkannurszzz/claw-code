import { BotLab } from "@/components/BotLab";

export const metadata = { title: "Trading Bot Backtester — Cuan Toolkit" };

export default function BotPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Trading Bot Backtester</h1>
        <p className="mt-1 max-w-3xl text-sm text-zinc-500">
          Tes strategi <strong>DCA</strong> (Dollar Cost Averaging) atau <strong>Grid</strong> di data harga
          historis (agregat global via CryptoCompare). Semua simulasi jalan di browser lo —
          gak ada duit beneran yang dipake. Tujuannya: validasi strategi sebelum lo bawa ke akun live.
        </p>
      </header>
      <BotLab />
    </div>
  );
}
