import { NextRequest, NextResponse } from "next/server";
import { fetchKlines, SUPPORTED_INTERVALS, type Interval } from "@/lib/prices";

export const revalidate = 120;

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const symbol = (sp.get("symbol") ?? "BTC").toUpperCase();
  const intervalRaw = sp.get("interval") ?? "4h";
  const interval = (SUPPORTED_INTERVALS as readonly string[]).includes(intervalRaw)
    ? (intervalRaw as Interval)
    : "4h";
  const limit = Math.min(Math.max(Number(sp.get("limit") ?? "500"), 50), 2000);
  if (!/^[A-Z0-9]{2,8}$/.test(symbol)) {
    return NextResponse.json({ error: "Invalid symbol" }, { status: 400 });
  }
  try {
    const klines = await fetchKlines({ symbol, interval, limit });
    return NextResponse.json({ klines });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
