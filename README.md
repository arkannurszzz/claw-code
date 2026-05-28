# Cuan Toolkit

Empat alat penghasil cuan dalam satu Next.js app. Dibikin biar lo gak harus loncat-loncat antar website / spreadsheet.

> Realita check: software gak nyetak duit sendiri. Toolkit ini cuma bantu lo eksekusi lebih cepat & terukur.
> Modal, audiens, dan keputusan tetep di lo.

## Fitur

| Route | Apa | Modal | Risiko | Tipe income |
| --- | --- | --- | --- | --- |
| `/arbitrage` | Scan harga BTC/ETH/coin populer di **Indodax (IDR)** vs **harga global (USD agregat, dikonversi ke IDR)**, refresh tiap 30 detik. Highlight pair yang spread-nya >threshold. | Saldo di 2 bursa | Rendah (eksekusi manual) | Spread per trade |
| `/bot` | Backtester strategi **DCA** & **Grid** pakai data harga historis (agregat global). Tampilkan equity curve, P&L vs HODL, max drawdown, trade log. **Paper-only.** | Nol | Nol | Validasi strategi sebelum live |
| `/affiliate` | Landing page perbandingan Binance/Bybit/Indodax/Tokocrypto + redirect tracker. Set kode referral lo, share link `/go/<partner>`, klik tercatat di `data/clicks.json`. | Nol | Nol | Komisi 20–40% per signup yang trade |
| `/shopee` | Tempel link produk Shopee → ambil judul & gambar via OG meta → bungkus jadi link affiliate → auto-generate caption (santai/hardsell/review). Riwayat di localStorage. | Nol | Nol | Komisi Shopee Affiliate per konversi |
| `/admin` | Statistik klik agregat dari semua link affiliate: per partner, per source (utm/referrer), per hari, plus 25 klik terakhir. | — | — | — |

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript strict**
- **Tailwind v4** untuk styling, dark mode dengan boot script no-flash
- **Recharts** untuk equity curve & klik per hari
- Data live:
  - Indodax public API (`/api/ticker_all`)
  - CryptoCompare public API (`/data/pricemulti`, `/data/v2/histohour`, `/data/v2/histoday`) — dipilih karena `api.binance.com` di-block dari banyak ISP Indonesia
  - Open ER-API (USD/IDR), fallback ke 16.300 kalau API down
  - OG meta scraping untuk preview produk Shopee (best-effort; Shopee SPA sering balikin kosong — UI nge-fallback ke input manual)
- File-based click store (`data/clicks.json`) — gak perlu DB buat dev
- **Vitest** + jsdom buat unit tests pure logic

## Cara jalanin

```sh
cd c:/halo/arkan/cuan-toolkit
npm install
cp .env.example .env.local      # isi kode referral lo (opsional)
npm run dev
# buka http://localhost:3000
```

Build production:
```sh
npm run build
npm run start
```

## Konfigurasi

Semua opsional. Tanpa env, tombol "Daftar via link gw" akan redirect ke landing page bursa tanpa kode referral, dan Shopee builder bakal pakai input manual buat affiliate ID.

```env
# Crypto affiliate referral codes
NEXT_PUBLIC_BINANCE_REF=YOUR_REF
NEXT_PUBLIC_BYBIT_REF=YOUR_REF
NEXT_PUBLIC_INDODAX_REF=yourhandle
NEXT_PUBLIC_TOKOCRYPTO_REF=YOUR_REF

# Shopee affiliate ID
NEXT_PUBLIC_SHOPEE_AFFILIATE_ID=12345.67890
```

## Layout kode

```
src/
  app/
    layout.tsx                 ← shell (header, NavTabs, theme boot)
    page.tsx                   ← Home dashboard (4 tool cards)
    globals.css                ← Tailwind v4 entry
    arbitrage/page.tsx         ← /arbitrage
    bot/page.tsx               ← /bot
    affiliate/page.tsx         ← /affiliate
    shopee/page.tsx            ← /shopee
    admin/page.tsx             ← /admin
    go/[id]/route.ts           ← Referral redirect handler (logs click)
    api/
      arbitrage/route.ts       ← Indodax + global spot + FX combined
      klines/route.ts          ← CryptoCompare kline proxy (cached)
      affiliate/stats/route.ts ← GET: aggregated stats
      shopee/preview/route.ts  ← Fetch OG meta from Shopee URL
  components/
    NavTabs.tsx                ← Top nav, active-route aware
    Card.tsx                   ← Card / CardHeader / CardBody / StatTile
    Form.tsx                   ← Shared Field + inputCls (Tailwind input classes)
    ArbitrageTable.tsx         ← /arbitrage main table + threshold control
    ArbitrageCalculator.tsx    ← /arbitrage break-even & net-profit calculator
    BotLab.tsx                 ← /bot full lab: form + result + chart + trade log
    PartnerCard.tsx            ← /affiliate partner tile
    ShopeeBuilder.tsx          ← /shopee 5-step builder
    AdminStats.tsx             ← /admin charts + tables
  hooks/
    useShopeeStore.ts          ← localStorage history with cross-tab sync
  lib/
    arbitrage.ts               ← Pair list, buildArbitrageRows, detectOpportunities
    prices.ts                  ← Typed CryptoCompare client (klines, multi-spot)
    indodax.ts                 ← Typed Indodax client (ticker_all)
    fx.ts                      ← USD/IDR fetcher with fallback
    affiliate.ts               ← Partners + buildAffiliateUrl + env code resolver
    click-store.ts             ← File-backed click log + stats aggregator
    shopee.ts                  ← URL parser + affiliate URL builder + caption generator
    og.ts                      ← OG meta scraper (title/description/image)
    format.ts                  ← IDR / USD / percent / relative-time formatters
    strategies/
      types.ts                 ← Strategy + result types
      engine.ts                ← runBacktest, DCA + Grid implementations
tests/
  format.test.ts               ← Currency/percent/color/time formatters
  arbitrage.test.ts            ← Premium math + opportunity filter
  strategies.test.ts           ← DCA + Grid backtests + grid level math
  affiliate.test.ts            ← Partner lookup + URL building
  shopee.test.ts               ← URL parsing + affiliate wrap + caption gen
  click-store.test.ts          ← File store CRUD + aggregation + concurrent writes
data/                          ← Runtime: clicks.json (auto-created)
```

## Kenapa monolitik (1 project)

Dulu dipisah jadi 4 project — terlalu banyak duplikasi config, dependency, dan harus install 4×.
Sekarang satu Next.js app, fitur dipisah per route, lib di-share. Lebih cepat install, lebih cepat dev, deploy sekali.

## Kenapa file-based click store (bukan Postgres)

Buat dev / personal use, JSON file udah cukup. Penulisan di-serialize via promise chain
biar gak ada race-condition. Kalau dideploy ke prod, ganti tubuh `recordClick` & `getStats`
di `src/lib/click-store.ts` — interface-nya tetap.

## Tests

```sh
npm test              # one-shot
npm run test:watch    # watch mode
npm run typecheck     # tsc --noEmit
```

Cakupan:
- Semua formatter (id-ID locale, edge cases nullish/Infinity/NaN/negatif)
- Arbitrage premium math (2 feed lengkap, 1 feed missing, divisi-by-zero guard)
- DCA backtest: trades per interval, fee accounting, modal habis
- Grid backtest: round-trip beli-bawah-jual-atas, bound invalid → empty
- Grid level math (evenly spaced inclusive)
- Affiliate URL builder: query-style vs path-style (Indodax), encoding
- Shopee URL parser (long form / product form / domain variants / null cases)
- Shopee caption generator (3 tones, optional fields, custom hashtags)
- Click store: aggregate by partner/source/day, recent ordering, concurrent write safety

## Disclaimer

- **Trading crypto** = risiko kehilangan modal. Backtest masa lalu bukan jaminan masa depan.
- **Arbitrage** = withdraw fee bursa & taker fee 0.1–0.3% per side belum dipotong di tabel.
  Hitung breakeven sendiri (~0.5–1% spread minimum sebelum eksekusi worth-it).
- **Affiliate** = butuh traffic dulu sebelum payout. Bisa berbulan-bulan sebelum komisi pertama.
- Bukan saran investasi. DYOR.
