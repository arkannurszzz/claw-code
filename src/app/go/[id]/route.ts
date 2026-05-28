import { NextRequest, NextResponse } from "next/server";
import {
  buildAffiliateUrl,
  getPartner,
  getPartnerCodeFromEnv,
  type Partner,
} from "@/lib/affiliate";
import { recordClick } from "@/lib/click-store";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const partner = getPartner(id);
  if (!partner) return NextResponse.redirect(new URL("/affiliate", req.url));

  const sp = new URL(req.url).searchParams;
  const source = sp.get("utm_source") ?? sp.get("src") ?? req.headers.get("referer");
  const campaign = sp.get("utm_campaign") ?? sp.get("c") ?? null;
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    null;

  // Fire and forget the click record so the redirect stays snappy.
  void recordClick({
    ts: Date.now(),
    partner: partner.id,
    source,
    campaign,
    ip,
    userAgent: req.headers.get("user-agent") ?? null,
  }).catch(() => undefined);

  const code = getPartnerCodeFromEnv(partner.id);
  const target = buildAffiliateUrl(partner as Partner, code);
  return NextResponse.redirect(target, 302);
}
