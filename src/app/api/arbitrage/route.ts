import { NextResponse } from "next/server";
import { buildArbitrageRows, TRACKED_PAIRS } from "@/lib/arbitrage";
import { fetchSpotPrices } from "@/lib/prices";
import { fetchUsdIdr } from "@/lib/fx";
import { fetchIndodaxTickers } from "@/lib/indodax";

export const revalidate = 30;

export async function GET() {
  try {
    const [indodax, global, usdIdr] = await Promise.all([
      fetchIndodaxTickers(),
      fetchSpotPrices(TRACKED_PAIRS.map((p) => p.base)),
      fetchUsdIdr(),
    ]);
    const rows = buildArbitrageRows({ pairs: TRACKED_PAIRS, indodax, global, usdIdr });
    return NextResponse.json({ rows, usdIdr, ts: Date.now() });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
