import { describe, expect, it } from "vitest";
import {
  buildShopeeAffiliateUrl,
  generateCaption,
  parseShopeeUrl,
} from "../src/lib/shopee";

describe("parseShopeeUrl", () => {
  it("parses long form i.shopId.itemId", () => {
    const r = parseShopeeUrl("https://shopee.co.id/Some-Product-i.123.456");
    expect(r).toEqual({ shopId: "123", itemId: "456" });
  });

  it("parses /product/shopId/itemId", () => {
    const r = parseShopeeUrl("https://shopee.co.id/product/789/4567");
    expect(r).toEqual({ shopId: "789", itemId: "4567" });
  });

  it("returns null for non-Shopee URLs", () => {
    expect(parseShopeeUrl("https://tokopedia.com/x/y")).toBeNull();
  });

  it("returns null for unparseable strings", () => {
    expect(parseShopeeUrl("not a url")).toBeNull();
  });

  it("works with .com and .sg too", () => {
    expect(parseShopeeUrl("https://shopee.sg/Foo-i.1.2")).toEqual({ shopId: "1", itemId: "2" });
    expect(parseShopeeUrl("https://shopee.com/product/3/4")).toEqual({ shopId: "3", itemId: "4" });
  });

  it("trims whitespace", () => {
    expect(parseShopeeUrl("  https://shopee.co.id/X-i.5.6  ")?.shopId).toBe("5");
  });
});

describe("buildShopeeAffiliateUrl", () => {
  it("appends smtt + utm params", () => {
    const url = buildShopeeAffiliateUrl({
      productUrl: "https://shopee.co.id/X-i.1.2",
      affiliateId: "AFF99",
      campaign: "tiktok",
    });
    expect(url).toContain("smtt=AFF99");
    expect(url).toContain("utm_source=affiliate");
    expect(url).toContain("utm_campaign=tiktok");
    expect(url).toContain("utm_content=AFF99");
  });

  it("defaults campaign to 'manual'", () => {
    const url = buildShopeeAffiliateUrl({
      productUrl: "https://shopee.co.id/X-i.1.2",
      affiliateId: "AFF99",
    });
    expect(url).toContain("utm_campaign=manual");
  });

  it("returns input when URL is invalid", () => {
    const url = buildShopeeAffiliateUrl({
      productUrl: "not a url",
      affiliateId: "AFF99",
    });
    expect(url).toBe("not a url");
  });
});

describe("generateCaption", () => {
  const opts = {
    title: "Sepatu Sneakers Putih",
    pricePromo: "Rp 99.000",
    affiliateUrl: "https://aff.example/x",
    highlights: ["Bahan tebal", "Gratis ongkir"],
  };

  it("produces santai caption with link and tags", () => {
    const cap = generateCaption({ ...opts, tone: "santai" });
    expect(cap).toContain("Sepatu Sneakers Putih");
    expect(cap).toContain("Rp 99.000");
    expect(cap).toContain("• Bahan tebal");
    expect(cap).toContain("https://aff.example/x");
    expect(cap).toContain("#shopeefinds");
  });

  it("hardsell tone uppercases title", () => {
    const cap = generateCaption({ ...opts, tone: "hardsell" });
    expect(cap).toContain("SEPATU SNEAKERS PUTIH");
    expect(cap).toContain("STOK TERBATAS");
  });

  it("review tone is review-flavored", () => {
    const cap = generateCaption({ ...opts, tone: "review" });
    expect(cap.toLowerCase()).toContain("review jujur");
  });

  it("works without highlights or price", () => {
    const cap = generateCaption({
      title: "X",
      tone: "santai",
      affiliateUrl: "u",
    });
    expect(cap).toContain("X");
    expect(cap).toContain("u");
  });

  it("respects custom hashtags and prefixes # if missing", () => {
    const cap = generateCaption({
      title: "X",
      tone: "santai",
      affiliateUrl: "u",
      hashtags: ["promo", "#diskon"],
    });
    expect(cap).toContain("#promo");
    expect(cap).toContain("#diskon");
    expect(cap).not.toContain("#shopeefinds");
  });
});
