import { describe, expect, it } from "vitest";
import {
  colorForChange,
  formatCompactIdr,
  formatCompactUsd,
  formatIdr,
  formatPercent,
  formatRelativeTime,
  formatUsd,
} from "../src/lib/format";

describe("formatters", () => {
  it("formats IDR with id-ID currency", () => {
    expect(formatIdr(80_000_000)).toContain("Rp");
  });

  it("returns dash for nullish", () => {
    expect(formatIdr(null)).toBe("—");
    expect(formatUsd(undefined)).toBe("—");
    expect(formatPercent(NaN)).toBe("—");
    expect(formatCompactIdr(Infinity)).toBe("—");
  });

  it("formats USD properly", () => {
    expect(formatUsd(1234.5)).toBe("$1,234.50");
  });

  it("formats compact USD", () => {
    expect(formatCompactUsd(1_500_000_000)).toMatch(/\$1\.5B/);
  });

  it("formats percent with sign", () => {
    expect(formatPercent(5.5)).toMatch(/5,50/); // id-ID locale uses comma
    expect(formatPercent(-3)).toMatch(/3,00/);
  });
});

describe("colorForChange", () => {
  it("emerald for positive", () => {
    expect(colorForChange(1)).toBe("text-emerald-500");
  });
  it("rose for negative", () => {
    expect(colorForChange(-1)).toBe("text-rose-500");
  });
  it("zinc for zero/null/non-finite", () => {
    expect(colorForChange(0)).toBe("text-zinc-500");
    expect(colorForChange(null)).toBe("text-zinc-500");
    expect(colorForChange(NaN)).toBe("text-zinc-500");
  });
});

describe("formatRelativeTime", () => {
  it("returns seconds for recent", () => {
    expect(formatRelativeTime(Date.now() - 5_000)).toMatch(/d lalu$/);
  });
  it("returns minutes", () => {
    expect(formatRelativeTime(Date.now() - 5 * 60_000)).toMatch(/m lalu$/);
  });
  it("returns hours", () => {
    expect(formatRelativeTime(Date.now() - 3 * 3_600_000)).toMatch(/j lalu$/);
  });
  it("returns days", () => {
    expect(formatRelativeTime(Date.now() - 5 * 86_400_000)).toMatch(/h lalu$/);
  });
});
