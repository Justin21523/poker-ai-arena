import type { Card, Rank, Suit } from "@/types/cards";
import { bigTwoRankValue, bigTwoSuitValue, compareBigTwoCards, getHighestCard } from "@/core/cards/bigTwoUtils";
import type { BigTwoHandType, BigTwoPlayedHand } from "./types";
import { FIVE_CARD_HIERARCHY } from "./types";

/**
 * Evaluates a set of cards and returns the Big Two hand type and strength.
 * Returns null if the cards do not form a valid Big Two hand.
 */
export function evaluateHand(cards: Card[]): BigTwoPlayedHand | null {
  if (cards.length === 0) return null;
  if (cards.some((c) => c.suit === "joker")) return null;

  const sorted = [...cards].sort(compareBigTwoCards);
  const highest = sorted[sorted.length - 1]!;

  if (sorted.length === 1) {
    return {
      type: "single",
      cards: sorted,
      strength: bigTwoRankValue(highest.rank as Exclude<Rank, 0>) * 4 + bigTwoSuitValue(highest.suit as Suit),
      highestCard: highest,
    };
  }

  if (sorted.length === 2) {
    if (sorted[0]!.rank === sorted[1]!.rank) {
      return {
        type: "pair",
        cards: sorted,
        strength: bigTwoRankValue(highest.rank as Exclude<Rank, 0>) * 100 + bigTwoSuitValue(highest.suit as Suit),
        highestCard: highest,
      };
    }
    return null;
  }

  if (sorted.length === 3) {
    if (sorted[0]!.rank === sorted[1]!.rank && sorted[1]!.rank === sorted[2]!.rank) {
      return {
        type: "three",
        cards: sorted,
        strength: bigTwoRankValue(highest.rank as Exclude<Rank, 0>) * 1000 + bigTwoSuitValue(highest.suit as Suit),
        highestCard: highest,
      };
    }
    return null;
  }

  if (sorted.length === 5) {
    return evaluateFiveCardHand(sorted);
  }

  return null;
}

function evaluateFiveCardHand(sorted: Card[]): BigTwoPlayedHand | null {
  const ranks = sorted.map((c) => bigTwoRankValue(c.rank as Exclude<Rank, 0>));
  const suits = sorted.map((c) => bigTwoSuitValue(c.suit as Suit));
  const highest = sorted[4]!;

  const isFlush = suits.every((s) => s === suits[0]);
  
  // Check Straight (5 consecutive ranks). Note: 2 cannot be in a straight.
  // Valid: 3-4-5-6-7 ... 10-J-Q-K-A. Invalid: A-2-3-4-5.
  let isStraight = false;
  if (!ranks.includes(12)) { // No '2'
    const uniqueRanks = new Set(ranks);
    if (uniqueRanks.size === 5) {
      const maxR = Math.max(...ranks);
      const minR = Math.min(...ranks);
      if (maxR - minR === 4) {
        isStraight = true;
      }
    }
  }

  const baseStrength = bigTwoRankValue(highest.rank as Exclude<Rank, 0>) * 10000 + bigTwoSuitValue(highest.suit as Suit);

  if (isStraight && isFlush) {
    return { type: "straight_flush", cards: sorted, strength: FIVE_CARD_HIERARCHY.straight_flush * 1000000 + baseStrength, highestCard: highest };
  }

  // Check Four of a Kind (4 same rank + 1)
  const rankCounts = new Map<number, number>();
  ranks.forEach((r) => rankCounts.set(r, (rankCounts.get(r) || 0) + 1));
  const fourCount = Array.from(rankCounts.values()).find((c) => c === 4);
  if (fourCount) {
    return { type: "four_of_a_kind", cards: sorted, strength: FIVE_CARD_HIERARCHY.four_of_a_kind * 1000000 + baseStrength, highestCard: highest };
  }

  // Check Full House (3 same + 2 same)
  const hasThree = Array.from(rankCounts.values()).some((c) => c === 3);
  const hasTwo = Array.from(rankCounts.values()).some((c) => c === 2);
  if (hasThree && hasTwo) {
    return { type: "full_house", cards: sorted, strength: FIVE_CARD_HIERARCHY.full_house * 1000000 + baseStrength, highestCard: highest };
  }

  if (isFlush) {
    return { type: "flush", cards: sorted, strength: FIVE_CARD_HIERARCHY.flush * 1000000 + baseStrength, highestCard: highest };
  }

  if (isStraight) {
    return { type: "straight", cards: sorted, strength: FIVE_CARD_HIERARCHY.straight * 1000000 + baseStrength, highestCard: highest };
  }

  return null;
}

/** Check if hand A beats hand B. */
export function isStronger(a: BigTwoPlayedHand, b: BigTwoPlayedHand): boolean {
  if (a.type !== b.type) {
    // 5-card hands have a strict hierarchy
    if (a.cards.length === 5 && b.cards.length === 5) {
      return FIVE_CARD_HIERARCHY[a.type] > FIVE_CARD_HIERARCHY[b.type];
    }
    return false; // Different types (e.g. single vs pair) cannot beat each other
  }
  return a.strength > b.strength;
}