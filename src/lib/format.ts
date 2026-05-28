const idr = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const compactIdr = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 1,
});

const compactUsd = new Intl.NumberFormat("en-US", {
  notation: "compact",
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 1,
});

const percent = new Intl.NumberFormat("id-ID", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatIdr(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return idr.format(value);
}

export function formatUsd(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return usd.format(value);
}

export function formatCompactIdr(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return compactIdr.format(value);
}

export function formatCompactUsd(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return compactUsd.format(value);
}

export function formatPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return percent.format(value / 100);
}

export function colorForChange(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "text-zinc-500";
  if (value > 0) return "text-emerald-500";
  if (value < 0) return "text-rose-500";
  return "text-zinc-500";
}

export function formatRelativeTime(timestamp: number): string {
  const ms = Date.now() - timestamp;
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}d lalu`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m lalu`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}j lalu`;
  const d = Math.round(hr / 24);
  return `${d}h lalu`;
}
