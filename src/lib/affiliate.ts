export type Partner = {
  id: "binance" | "bybit" | "indodax" | "tokocrypto";
  name: string;
  tagline: string;
  /** Maker / taker fees in % */
  fees: { maker: number; taker: number };
  kyc: "Wajib" | "Opsional";
  highlights: string[];
  baseUrl: string;
  /** Query param name for the referral code, e.g. "ref" or "ref_code" */
  refParam: string;
  /** Commission share for affiliates */
  commissionPct: number;
  brandColor: string;
};

export const PARTNERS: Partner[] = [
  {
    id: "binance",
    name: "Binance",
    tagline: "Bursa crypto terbesar di dunia",
    fees: { maker: 0.1, taker: 0.1 },
    kyc: "Wajib",
    highlights: [
      "Likuiditas terdalam, ratusan pasangan",
      "Spot, Futures, Earn, Launchpad",
      "Diskon fee 25% pakai BNB",
    ],
    baseUrl: "https://accounts.binance.com/register",
    refParam: "ref",
    commissionPct: 40,
    brandColor: "#F0B90B",
  },
  {
    id: "bybit",
    name: "Bybit",
    tagline: "Derivatives & spot dengan UI rapi",
    fees: { maker: 0.1, taker: 0.1 },
    kyc: "Wajib",
    highlights: [
      "Rebate maker negatif untuk VIP",
      "Copy trading & launchpool",
      "Bonus deposit untuk user baru",
    ],
    baseUrl: "https://www.bybit.com/register",
    refParam: "ref",
    commissionPct: 30,
    brandColor: "#F7A600",
  },
  {
    id: "indodax",
    name: "Indodax",
    tagline: "Bursa crypto Indonesia, langsung IDR",
    fees: { maker: 0.0, taker: 0.3 },
    kyc: "Wajib",
    highlights: [
      "Deposit/withdraw IDR via bank lokal",
      "BAPPEBTI registered",
      "Pasangan IDR untuk 200+ aset",
    ],
    baseUrl: "https://indodax.com/ref/",
    refParam: "",
    commissionPct: 25,
    brandColor: "#1156A4",
  },
  {
    id: "tokocrypto",
    name: "Tokocrypto",
    tagline: "Bursa lokal Indonesia, partner Binance",
    fees: { maker: 0.1, taker: 0.1 },
    kyc: "Wajib",
    highlights: [
      "Likuiditas dari Binance",
      "Deposit IDR via bank lokal",
      "BAPPEBTI registered",
    ],
    baseUrl: "https://www.tokocrypto.com/account/register",
    refParam: "ref",
    commissionPct: 20,
    brandColor: "#00D2FF",
  },
];

export function getPartner(id: string): Partner | undefined {
  return PARTNERS.find((p) => p.id === id);
}

/**
 * Build the outbound URL with the referral code attached.
 * Returns the bare base URL when no code is configured.
 */
export function buildAffiliateUrl(partner: Partner, code: string | undefined | null): string {
  if (!code) return partner.baseUrl;
  // Indodax uses path-based ref; others use query string.
  if (partner.id === "indodax") {
    return `${partner.baseUrl}${encodeURIComponent(code)}`;
  }
  if (!partner.refParam) return partner.baseUrl;
  const url = new URL(partner.baseUrl);
  url.searchParams.set(partner.refParam, code);
  return url.toString();
}

export function getPartnerCodeFromEnv(id: Partner["id"]): string | undefined {
  const map: Record<Partner["id"], string | undefined> = {
    binance: process.env.NEXT_PUBLIC_BINANCE_REF,
    bybit: process.env.NEXT_PUBLIC_BYBIT_REF,
    indodax: process.env.NEXT_PUBLIC_INDODAX_REF,
    tokocrypto: process.env.NEXT_PUBLIC_TOKOCRYPTO_REF,
  };
  const v = map[id]?.trim();
  return v || undefined;
}
