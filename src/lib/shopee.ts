/**
 * Parse a Shopee Indonesia product URL into shop/item IDs.
 * Supports the long form: https://shopee.co.id/.../i.{shopId}.{itemId}
 * and the short form: https://shopee.co.id/product/{shopId}/{itemId}
 * and the share short link: https://shope.ee/{slug} (passthrough — no parse possible client-side).
 */
export type ShopeeProductRef = {
  shopId: string;
  itemId: string;
};

export function parseShopeeUrl(input: string): ShopeeProductRef | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!host.endsWith("shopee.co.id") && !host.endsWith("shopee.com") && !host.endsWith("shopee.sg")) {
    return null;
  }
  // long form: .../i.<shopId>.<itemId>
  const longMatch = url.pathname.match(/i\.(\d+)\.(\d+)/);
  if (longMatch) return { shopId: longMatch[1]!, itemId: longMatch[2]! };
  // /product/<shopId>/<itemId>
  const productMatch = url.pathname.match(/\/product\/(\d+)\/(\d+)/);
  if (productMatch) return { shopId: productMatch[1]!, itemId: productMatch[2]! };
  return null;
}

export function buildShopeeAffiliateUrl(opts: {
  productUrl: string;
  affiliateId: string;
  campaign?: string;
}): string {
  const { productUrl, affiliateId, campaign } = opts;
  let url: URL;
  try {
    url = new URL(productUrl.trim());
  } catch {
    return productUrl;
  }
  // Shopee Affiliate program uses the smtt parameter for affiliate tracking on product pages,
  // plus standard utm_* tags so you can reconcile clicks in your own analytics.
  url.searchParams.set("smtt", affiliateId);
  url.searchParams.set("utm_source", "affiliate");
  url.searchParams.set("utm_medium", "share");
  url.searchParams.set("utm_campaign", campaign || "manual");
  url.searchParams.set("utm_content", affiliateId);
  return url.toString();
}

export type ContentTone = "santai" | "hardsell" | "review";

export function generateCaption(opts: {
  title: string;
  pricePromo?: string;
  tone: ContentTone;
  highlights?: string[];
  affiliateUrl: string;
  hashtags?: string[];
}): string {
  const { title, pricePromo, tone, highlights = [], affiliateUrl, hashtags = [] } = opts;
  const cleanTitle = title.trim();
  const bullets = highlights.filter(Boolean).slice(0, 5).map((h) => `• ${h.trim()}`).join("\n");
  const tags = (hashtags.length ? hashtags : DEFAULT_TAGS)
    .map((t) => (t.startsWith("#") ? t : `#${t}`))
    .join(" ");
  const priceLine = pricePromo ? `\n💰 Harga promo: ${pricePromo}\n` : "";

  switch (tone) {
    case "santai":
      return `Lagi cari ${cleanTitle}? Gw nemu yang oke nih 👇${priceLine}${bullets ? `\n${bullets}\n` : "\n"}\nLink check: ${affiliateUrl}\n\n${tags}`;
    case "hardsell":
      return `🔥 STOK TERBATAS — ${cleanTitle.toUpperCase()}${priceLine}${bullets ? `\n${bullets}\n` : "\n"}\n👉 GAS LANGSUNG: ${affiliateUrl}\n\n${tags}`;
    case "review":
      return `Review jujur: ${cleanTitle}.${priceLine}\nYang gw suka:\n${bullets || "• Build quality oke\n• Worth harga"}\n\nDetail lengkap & beli di: ${affiliateUrl}\n\n${tags}`;
  }
}

const DEFAULT_TAGS = [
  "shopeefinds",
  "shopeeid",
  "shopeeaffiliate",
  "racuntiktok",
  "tiktokmademebuyit",
];
