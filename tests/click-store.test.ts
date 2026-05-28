import { promises as fs } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getStats, recordClick } from "../src/lib/click-store";

const FILE = path.join(process.cwd(), "data", "clicks.json");

async function reset() {
  try {
    await fs.unlink(FILE);
  } catch {
    // ignore
  }
}

describe("click-store", () => {
  beforeEach(reset);
  afterEach(reset);

  it("starts empty", async () => {
    const s = await getStats();
    expect(s.total).toBe(0);
    expect(s.byPartner).toEqual({});
    expect(s.byDay).toEqual([]);
  });

  it("aggregates by partner, source, and day", async () => {
    const day = new Date("2026-05-15T10:00:00Z").getTime();
    await recordClick({ ts: day, partner: "binance", source: "twitter", campaign: null, ip: null, userAgent: null });
    await recordClick({ ts: day + 1000, partner: "binance", source: "twitter", campaign: null, ip: null, userAgent: null });
    await recordClick({ ts: day + 2000, partner: "bybit", source: null, campaign: null, ip: null, userAgent: null });
    const s = await getStats();
    expect(s.total).toBe(3);
    expect(s.byPartner.binance).toBe(2);
    expect(s.byPartner.bybit).toBe(1);
    expect(s.bySource.twitter).toBe(2);
    expect(s.bySource.direct).toBe(1);
    expect(s.byDay).toEqual([{ date: "2026-05-15", count: 3 }]);
    expect(s.recent[0]!.partner).toBe("bybit");
  });

  it("serializes concurrent writes correctly", async () => {
    await Promise.all(
      Array.from({ length: 20 }).map((_, i) =>
        recordClick({
          ts: Date.now() + i,
          partner: "indodax",
          source: null,
          campaign: null,
          ip: null,
          userAgent: null,
        }),
      ),
    );
    const s = await getStats();
    expect(s.total).toBe(20);
  });
});
