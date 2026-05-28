import { describe, expect, it } from "vitest";
import { buildAffiliateUrl, getPartner, PARTNERS } from "../src/lib/affiliate";

describe("getPartner", () => {
  it("returns known partners", () => {
    expect(getPartner("binance")?.name).toBe("Binance");
    expect(getPartner("bybit")?.name).toBe("Bybit");
    expect(getPartner("indodax")?.name).toBe("Indodax");
    expect(getPartner("tokocrypto")?.name).toBe("Tokocrypto");
  });
  it("returns undefined for unknown", () => {
    expect(getPartner("kucoin")).toBeUndefined();
  });
});

describe("buildAffiliateUrl", () => {
  const partners = Object.fromEntries(PARTNERS.map((p) => [p.id, p]));

  it("appends ?ref=CODE for query-style partners", () => {
    const out = buildAffiliateUrl(partners.binance!, "MYCODE");
    expect(out).toContain("ref=MYCODE");
    expect(out).toMatch(/^https:\/\//);
  });

  it("appends path segment for indodax", () => {
    const out = buildAffiliateUrl(partners.indodax!, "myhandle");
    expect(out).toMatch(/\/ref\/myhandle$/);
  });

  it("returns base URL when code is empty", () => {
    const out = buildAffiliateUrl(partners.bybit!, "");
    expect(out).toBe(partners.bybit!.baseUrl);
  });

  it("returns base URL when code is null/undefined", () => {
    expect(buildAffiliateUrl(partners.binance!, null)).toBe(partners.binance!.baseUrl);
    expect(buildAffiliateUrl(partners.binance!, undefined)).toBe(partners.binance!.baseUrl);
  });

  it("URL-encodes path segment for indodax", () => {
    const out = buildAffiliateUrl(partners.indodax!, "name with space");
    expect(out).toMatch(/\/ref\/name%20with%20space$/);
  });
});
