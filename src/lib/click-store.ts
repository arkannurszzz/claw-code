import { promises as fs } from "node:fs";
import path from "node:path";

export type ClickEvent = {
  ts: number;
  partner: string;
  source: string | null; // utm_source / referrer
  campaign: string | null;
  ip: string | null;
  userAgent: string | null;
};

const FILE = path.join(process.cwd(), "data", "clicks.json");

let writeChain: Promise<void> = Promise.resolve();

async function readAll(): Promise<ClickEvent[]> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is ClickEvent => isClick(x));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}

function isClick(x: unknown): x is ClickEvent {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return typeof o.ts === "number" && typeof o.partner === "string";
}

export async function recordClick(ev: ClickEvent): Promise<void> {
  // Serialize writes to avoid overlapping read-modify-write races.
  const next = writeChain.then(async () => {
    const all = await readAll();
    all.push(ev);
    // Keep at most 10k events to bound file size
    const trimmed = all.length > 10_000 ? all.slice(-10_000) : all;
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(trimmed), "utf8");
  });
  writeChain = next.catch(() => undefined);
  return next;
}

export type ClickStats = {
  total: number;
  byPartner: Record<string, number>;
  byDay: { date: string; count: number }[];
  bySource: Record<string, number>;
  recent: ClickEvent[];
};

export async function getStats(): Promise<ClickStats> {
  const all = await readAll();
  const byPartner: Record<string, number> = {};
  const bySource: Record<string, number> = {};
  const dayMap = new Map<string, number>();
  for (const ev of all) {
    byPartner[ev.partner] = (byPartner[ev.partner] ?? 0) + 1;
    const src = ev.source ?? "direct";
    bySource[src] = (bySource[src] ?? 0) + 1;
    const date = new Date(ev.ts).toISOString().slice(0, 10);
    dayMap.set(date, (dayMap.get(date) ?? 0) + 1);
  }
  const byDay = [...dayMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));
  return {
    total: all.length,
    byPartner,
    byDay,
    bySource,
    recent: all.slice(-25).reverse(),
  };
}
