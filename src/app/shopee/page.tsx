import { ShopeeBuilder } from "@/components/ShopeeBuilder";

export const metadata = { title: "Shopee Affiliate — Cuan Toolkit" };

export default function ShopeePage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Shopee Affiliate Builder</h1>
        <p className="mt-1 max-w-3xl text-sm text-zinc-500">
          Tempel link produk Shopee, alat ini ngambil judul + foto pakai OG meta, bungkus jadi
          link affiliate dengan ID lo, dan auto-generate caption siap-paste buat TikTok / IG / Twitter.
          Klik dari pembeli yang lewat link itu = komisi ke akun affiliate lo.
        </p>
      </header>
      <ShopeeBuilder />
    </div>
  );
}
