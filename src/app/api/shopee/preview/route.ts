import { NextRequest, NextResponse } from "next/server";
import { fetchOg } from "@/lib/og";
import { parseShopeeUrl } from "@/lib/shopee";

export const revalidate = 3600;

export async function GET(req: NextRequest) {
  const url = new URL(req.url).searchParams.get("url");
  if (!url) return NextResponse.json({ error: "Missing url" }, { status: 400 });
  const ref = parseShopeeUrl(url);
  const og = await fetchOg(url);
  return NextResponse.json({ og, ref });
}
