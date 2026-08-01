import { type Tier } from "./corporations";

/**
 * The stockholder info card, transcribed from the rulebook. Row 0 is the
 * cheapest row; each row lists the corporation sizes that map to it per tier.
 */
export interface InfoCardRow {
  /** Size range per tier, `null` when the tier has no entry ("—"). */
  sizes: Record<Tier, [number, number] | null>;
  price: number;
  primary: number;
  secondary: number;
  tertiary: number;
}

const SIZE_BANDS: [number, number][] = [
  [2, 2],
  [3, 3],
  [4, 4],
  [5, 5],
  [6, 7],
  [8, 17],
  [18, 27],
  [28, 37],
  [38, Infinity],
];

const SECONDARY = [1500, 2200, 3000, 3700, 4200, 5000, 5700, 6200, 7000, 7700, 8200];

export const INFO_CARD: InfoCardRow[] = Array.from({ length: 11 }, (_, row) => ({
  sizes: {
    1: SIZE_BANDS[row] ?? null,
    2: SIZE_BANDS[row - 1] ?? null,
    3: SIZE_BANDS[row - 2] ?? null,
  },
  price: 200 + row * 100,
  primary: 2000 + row * 1000,
  secondary: SECONDARY[row],
  tertiary: 1000 + row * 500,
}));

/** `overLabel` is translated by the caller (infoCard.table.andOver). */
export function formatBand(
  band: [number, number] | null,
  overLabel = "& over",
): string {
  if (!band) return "—";
  const [lo, hi] = band;
  if (hi === Infinity) return `${lo} ${overLabel}`;
  if (lo === hi) return `${lo}`;
  return `${lo} – ${hi}`;
}

/** Which info card row a corporation of `size` tiles in `tier` reads from. */
export function rowIndexFor(tier: Tier, size: number): number | null {
  if (size < 2) return null;
  const band = SIZE_BANDS.findIndex(([lo, hi]) => size >= lo && size <= hi);
  if (band < 0) return null;
  const row = band + (tier - 1);
  return row < INFO_CARD.length ? row : null;
}

export interface Quote {
  price: number;
  primary: number;
  secondary: number;
  tertiary: number;
  row: number;
}

/** Buy/sell price and stockholder bonuses for a corporation of a given size. */
export function quote(tier: Tier, size: number): Quote | null {
  const row = rowIndexFor(tier, size);
  if (row === null) return null;
  const r = INFO_CARD[row];
  return {
    price: r.price,
    primary: r.primary,
    secondary: r.secondary,
    tertiary: r.tertiary,
    row,
  };
}

export function money(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

/** Rulebook rounding: bonuses split in a tie round up to the nearest hundred. */
export function roundUpHundred(amount: number): number {
  return Math.ceil(amount / 100) * 100;
}
