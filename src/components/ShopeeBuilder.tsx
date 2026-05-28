"use client";

import { useEffect, useState } from "react";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Field, inputCls } from "@/components/Form";
import { useShopeeStore } from "@/hooks/useShopeeStore";
import {
  buildShopeeAffiliateUrl,
  generateCaption,
  parseShopeeUrl,
  type ContentTone,
} from "@/lib/shopee";

type Preview = {
  og: { title: string | null; description: string | null; image: string | null; siteName: string | null };
  ref: { shopId: string; itemId: string } | null;
};

export function ShopeeBuilder() {
  const [affiliateId, setAffiliateId] = useState("");
  const [productUrl, setProductUrl] = useState("");
  const [campaign, setCampaign] = useState("manual");
  const [pricePromo, setPricePromo] = useState("");
  const [tone, setTone] = useState<ContentTone>("santai");
  const [highlights, setHighlights] = useState("");
  const [titleInput, setTitleInput] = useState("");
  const [imageInput, setImageInput] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewWarning, setPreviewWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"link" | "caption" | null>(null);
  const { items, add, remove, hydrated } = useShopeeStore();

  useEffect(() => {
    const env = process.env.NEXT_PUBLIC_SHOPEE_AFFILIATE_ID;
    const stored = window.localStorage.getItem("cuan.shopee.aff_id");
    setAffiliateId(env || stored || "");
  }, []);

  useEffect(() => {
    if (affiliateId) window.localStorage.setItem("cuan.shopee.aff_id", affiliateId);
  }, [affiliateId]);

  const isShopeeUrl = !!productUrl && !!parseShopeeUrl(productUrl);
  const affiliateUrl = isShopeeUrl && affiliateId
    ? buildShopeeAffiliateUrl({ productUrl, affiliateId, campaign })
    : "";
  const finalTitle = titleInput.trim();
  const finalImage = imageInput.trim() || null;
  const canBuildCaption = !!finalTitle && !!affiliateUrl;
  const caption = canBuildCaption
    ? generateCaption({
        title: finalTitle,
        pricePromo: pricePromo || undefined,
        tone,
        highlights: highlights.split("\n").filter(Boolean),
        affiliateUrl,
      })
    : "";

  async function handlePreview() {
    setError(null);
    setPreview(null);
    setPreviewWarning(null);
    if (!productUrl.trim()) {
      setError("Tempel link produk dulu.");
      return;
    }
    if (!isShopeeUrl) {
      setError("Link gak terdeteksi sebagai produk Shopee. Pastikan URL berbentuk shopee.co.id/.../i.shopId.itemId");
      return;
    }
    setLoadingPreview(true);
    try {
      const res = await fetch(`/api/shopee/preview?url=${encodeURIComponent(productUrl)}`);
      const j = (await res.json()) as Preview & { error?: string };
      if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
      setPreview(j);
      // Pre-fill title/image from OG when available — user can edit either.
      if (j.og.title) setTitleInput(j.og.title);
      if (j.og.image) setImageInput(j.og.image);
      if (!j.og.title) {
        setPreviewWarning(
          "Shopee gak ngembaliin OG meta (situ SPA). URL produk udah ke-parse, tapi judul & gambar harus lo isi manual di bawah.",
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal ambil preview.");
    } finally {
      setLoadingPreview(false);
    }
  }

  function handleSave() {
    if (!canBuildCaption) return;
    add({
      productUrl,
      affiliateUrl,
      title: finalTitle,
      image: finalImage,
      pricePromo,
      caption,
    });
    setProductUrl("");
    setTitleInput("");
    setImageInput("");
    setPricePromo("");
    setHighlights("");
    setPreview(null);
    setPreviewWarning(null);
  }

  async function copy(text: string, kind: "link" | "caption") {
    await navigator.clipboard.writeText(text);
    setCopied(kind);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="1. Set Affiliate ID" subtitle="Daftar di affiliate.shopee.co.id, ambil ID lo, paste di sini sekali." />
        <CardBody>
          <input
            value={affiliateId}
            onChange={(e) => setAffiliateId(e.target.value)}
            placeholder="contoh: 12345.67890"
            className={inputCls}
          />
          <p className="mt-2 text-xs text-zinc-500">
            Disimpan di localStorage browser ini. Atau set <code className="font-mono">NEXT_PUBLIC_SHOPEE_AFFILIATE_ID</code> di .env.local.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="2. Tempel link produk Shopee" subtitle="Salin URL dari halaman produk Shopee, klik Preview. Affiliate URL & ID produk akan ke-parse otomatis." />
        <CardBody>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              placeholder="https://shopee.co.id/Nama-Produk-i.123.456"
              className={`${inputCls} flex-1`}
            />
            <button
              type="button"
              onClick={handlePreview}
              disabled={loadingPreview}
              className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              {loadingPreview ? "Loading…" : "Preview"}
            </button>
          </div>
          {error && (
            <div className="mt-3 rounded-md border border-rose-500/30 bg-rose-500/5 px-3 py-2 text-sm text-rose-400">
              {error}
            </div>
          )}
          {previewWarning && (
            <div className="mt-3 rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-500">
              {previewWarning}
            </div>
          )}
          {preview?.ref && (
            <p className="mt-3 font-mono text-xs text-zinc-500">
              Terdeteksi: shop {preview.ref.shopId} · item {preview.ref.itemId}
            </p>
          )}
        </CardBody>
      </Card>

      {isShopeeUrl && (
        <Card>
          <CardHeader
            title="3. Judul & gambar"
            subtitle="Auto-fill dari OG meta kalau bursa kasih, atau isi manual. Wajib judul biar caption bisa di-generate."
          />
          <CardBody>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[160px_1fr]">
              {finalImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={finalImage} alt="" className="h-40 w-full rounded-md object-cover" />
              ) : (
                <div className="grid h-40 w-full place-items-center rounded-md bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-800">
                  No image
                </div>
              )}
              <div className="space-y-3">
                <Field label="Judul produk *">
                  <input value={titleInput} onChange={(e) => setTitleInput(e.target.value)} placeholder="Sepatu Sneakers Putih Casual" className={inputCls} />
                </Field>
                <Field label="URL gambar (opsional)">
                  <input value={imageInput} onChange={(e) => setImageInput(e.target.value)} placeholder="https://cf.shopee.co.id/.../image.webp" className={inputCls} />
                </Field>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {canBuildCaption && (
        <Card>
          <CardHeader title="4. Bumbu konten" subtitle="Isi opsional. Makin lengkap makin engaging captionnya." />
          <CardBody>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Harga promo">
                <input value={pricePromo} onChange={(e) => setPricePromo(e.target.value)} placeholder="Rp 79.000 (dari 199rb)" className={inputCls} />
              </Field>
              <Field label="Campaign tag">
                <input value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="tiktok-feb" className={inputCls} />
              </Field>
              <Field label="Tone">
                <select value={tone} onChange={(e) => setTone(e.target.value as ContentTone)} className={inputCls}>
                  <option value="santai">Santai (default)</option>
                  <option value="hardsell">Hard sell</option>
                  <option value="review">Review jujur</option>
                </select>
              </Field>
              <Field label="Highlight (1 baris = 1 poin)">
                <textarea
                  value={highlights}
                  onChange={(e) => setHighlights(e.target.value)}
                  rows={3}
                  placeholder={"Bahan tebal\nGratis ongkir\nGaransi 1 tahun"}
                  className={`${inputCls} resize-y`}
                />
              </Field>
            </div>
          </CardBody>
        </Card>
      )}

      {canBuildCaption && (
        <Card>
          <CardHeader
            title="5. Hasil"
            subtitle="Link affiliate + caption siap di-paste ke TikTok/IG/Twitter."
            right={
              <button
                type="button"
                onClick={handleSave}
                className="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
              >
                Simpan
              </button>
            }
          />
          <CardBody className="space-y-3">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs uppercase tracking-wide text-zinc-500">Affiliate URL</span>
                <button onClick={() => copy(affiliateUrl, "link")} className="text-xs text-emerald-500 hover:underline">
                  {copied === "link" ? "Tersalin ✓" : "Copy"}
                </button>
              </div>
              <code className="block break-all rounded-md bg-zinc-100 p-3 font-mono text-xs dark:bg-zinc-800">{affiliateUrl}</code>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs uppercase tracking-wide text-zinc-500">Caption</span>
                <button onClick={() => copy(caption, "caption")} className="text-xs text-emerald-500 hover:underline">
                  {copied === "caption" ? "Tersalin ✓" : "Copy"}
                </button>
              </div>
              <pre className="whitespace-pre-wrap rounded-md bg-zinc-100 p-3 text-sm dark:bg-zinc-800">{caption}</pre>
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader title="Riwayat" subtitle={hydrated ? `${items.length} link tersimpan di browser` : ""} />
        <CardBody>
          {!hydrated ? null : items.length === 0 ? (
            <p className="text-sm text-zinc-500">Belum ada. Bikin & klik Simpan.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {items.slice().reverse().map((it) => (
                <li key={it.id} className="flex items-center gap-3 py-2">
                  {it.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.image} alt="" className="h-12 w-12 rounded object-cover" />
                  ) : (
                    <div className="h-12 w-12 rounded bg-zinc-200 dark:bg-zinc-800" />
                  )}
                  <div className="flex-1 overflow-hidden">
                    <p className="truncate text-sm font-medium">{it.title}</p>
                    <a href={it.affiliateUrl} target="_blank" rel="noopener noreferrer" className="block truncate font-mono text-xs text-emerald-500 hover:underline">
                      {it.affiliateUrl}
                    </a>
                  </div>
                  <button onClick={() => remove(it.id)} className="text-xs text-zinc-500 hover:text-rose-500">
                    Hapus
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

