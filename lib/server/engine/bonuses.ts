import type { Tier } from "@/lib/corporations";
import { quote, roundUpHundred } from "@/lib/price-chart";

export type Rank = "PRIMARY" | "SECONDARY" | "TERTIARY";

export interface Shareholder {
  playerId: string;
  shares: number;
}

export interface BonusAward {
  playerId: string;
  rank: Rank;
  shares: number;
  amount: number;
  tied: boolean;
}

/**
 * Stockholder bonuses for a corporation of `size` tiles, following the rulebook
 * exactly:
 *
 * - Players with no stock receive nothing.
 * - A single stockholder collects the primary *and* the tertiary bonus.
 * - Tie for primary: primary + secondary, halved, rounded up to the nearest
 *   hundred; the next-most stockholder takes the tertiary bonus and the one
 *   after receives nothing.
 * - Tie for secondary: secondary + tertiary, halved, rounded up; third-most
 *   receives nothing.
 * - Tie for tertiary: the tied players split the tertiary bonus, rounded up.
 */
export function distributeBonuses(
  tier: Tier,
  size: number,
  shareholders: Shareholder[],
): BonusAward[] {
  const q = quote(tier, size);
  if (!q) return [];

  const holders = shareholders
    .filter((holder) => holder.shares > 0)
    .sort((a, b) => b.shares - a.shares);
  if (holders.length === 0) return [];

  const byShares = new Map<number, Shareholder[]>();
  for (const holder of holders) {
    byShares.set(holder.shares, [...(byShares.get(holder.shares) ?? []), holder]);
  }
  const tiers = [...byShares.keys()].sort((a, b) => b - a);
  const awards: BonusAward[] = [];

  const first = byShares.get(tiers[0])!;

  // Only one stockholder in the whole corporation: primary + tertiary.
  if (holders.length === 1) {
    const holder = holders[0];
    awards.push({
      playerId: holder.playerId,
      rank: "PRIMARY",
      shares: holder.shares,
      amount: q.primary + q.tertiary,
      tied: false,
    });
    return awards;
  }

  if (first.length > 1) {
    // Tie for primary — split primary + secondary.
    const each = roundUpHundred((q.primary + q.secondary) / first.length);
    for (const holder of first) {
      awards.push({
        playerId: holder.playerId,
        rank: "PRIMARY",
        shares: holder.shares,
        amount: each,
        tied: true,
      });
    }
    // The next group becomes the secondary stockholder and takes the tertiary
    // bonus; nobody receives anything after that.
    const second = tiers[1] !== undefined ? byShares.get(tiers[1])! : [];
    if (second.length === 1) {
      awards.push({
        playerId: second[0].playerId,
        rank: "SECONDARY",
        shares: second[0].shares,
        amount: q.tertiary,
        tied: false,
      });
    } else if (second.length > 1) {
      const share = roundUpHundred(q.tertiary / second.length);
      for (const holder of second) {
        awards.push({
          playerId: holder.playerId,
          rank: "SECONDARY",
          shares: holder.shares,
          amount: share,
          tied: true,
        });
      }
    }
    return awards;
  }

  // Clear primary stockholder.
  awards.push({
    playerId: first[0].playerId,
    rank: "PRIMARY",
    shares: first[0].shares,
    amount: q.primary,
    tied: false,
  });

  const second = byShares.get(tiers[1])!;
  if (second.length > 1) {
    // Tie for secondary — split secondary + tertiary, nobody takes tertiary.
    const each = roundUpHundred((q.secondary + q.tertiary) / second.length);
    for (const holder of second) {
      awards.push({
        playerId: holder.playerId,
        rank: "SECONDARY",
        shares: holder.shares,
        amount: each,
        tied: true,
      });
    }
    return awards;
  }

  awards.push({
    playerId: second[0].playerId,
    rank: "SECONDARY",
    shares: second[0].shares,
    amount: q.secondary,
    tied: false,
  });

  const third = tiers[2] !== undefined ? byShares.get(tiers[2])! : [];
  if (third.length === 1) {
    awards.push({
      playerId: third[0].playerId,
      rank: "TERTIARY",
      shares: third[0].shares,
      amount: q.tertiary,
      tied: false,
    });
  } else if (third.length > 1) {
    // Tie for tertiary — split it.
    const each = roundUpHundred(q.tertiary / third.length);
    for (const holder of third) {
      awards.push({
        playerId: holder.playerId,
        rank: "TERTIARY",
        shares: holder.shares,
        amount: each,
        tied: true,
      });
    }
  }

  return awards;
}
