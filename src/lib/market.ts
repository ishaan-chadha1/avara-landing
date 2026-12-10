import data from "@/data/ev2w-2025.json";
import type { Segment } from "@/store/useSceneStore";

export const MAKERS = data.makers;
export const MONTHS = data.months;
export const TOTALS = data.marketTotals;
export const YEAR = data.year;

const PEAK = Math.max(...MAKERS.flatMap((m) => m.months));
const q1 = MAKERS.map((m) => (m.months[0] + m.months[1] + m.months[2]) / 3);

export const units = (maker: number, month: number) => MAKERS[maker].months[month];
/** Share of every electric two-wheeler registered that month, in percent. */
export const share = (maker: number, month: number) => (100 * units(maker, month)) / TOTALS[month];
/** 100 = the maker's own January-March 2025 average, the last quarter at the higher subsidy. */
export const index = (maker: number, month: number) => (100 * units(maker, month)) / q1[maker];

/** Bar height in scene units. Every view starts at zero and is linear. */
export function barHeight(segment: Segment, maker: number, month: number) {
  if (segment === "volume") return (5.4 * units(maker, month)) / PEAK;
  if (segment === "share") return (5.2 * share(maker, month)) / 30;
  return Math.min(5.4, (1.15 * index(maker, month)) / 100);
}

export const nf = new Intl.NumberFormat("en-IN");

export function quarterTotals(q: number) {
  const sum = (from: number) => TOTALS[from] + TOTALS[from + 1] + TOTALS[from + 2];
  const now = sum(q * 3);
  const before = q > 0 ? sum((q - 1) * 3) : null;
  const leaders = MAKERS.map((m) => ({
    name: m.name,
    units: m.months[q * 3] + m.months[q * 3 + 1] + m.months[q * 3 + 2],
  })).sort((a, b) => b.units - a.units);
  return { now, change: before ? (100 * (now - before)) / before : null, leader: leaders[0] };
}
