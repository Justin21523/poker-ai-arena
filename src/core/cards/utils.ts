import type { Card } from "@/types/cards";
import { sameRank } from "./card";

/**
 * Find all disjoint pairs in a hand (by RANK, ignoring suit).
 * Jokers (rank 0) are excluded from pairing.
 * Each card can belong to at most one pair. Returns an array of [a, b].
 */
export function findPairs(cards: ReadonlyArray<Card>): Array<[Card, Card]> {
  const used = new Set<string>();
  const pairs: Array<[Card, Card]> = [];
  
  for (let i = 0; i < cards.length; i++) {
    const a = cards[i]!;
    // Skip if already used or if it's a Joker (Jokers don't pair in Old Maid)
    if (used.has(a.id) || a.suit === "joker") continue;
    
    for (let j = i + 1; j < cards.length; j++) {
      const b = cards[j]!;
      if (used.has(b.id) || b.suit === "joker") continue;
      
      // Match by RANK, not identity
      if (sameRank(a, b)) {
        pairs.push([a, b]);
        used.add(a.id);
        used.add(b.id);
        break; // Move to next 'i'
      }
    }
  }
  return pairs;
}

/**
 * Group cards by rank. Jokers (rank 0) end up in their own bucket.
 */
export function groupByRank(
  cards: ReadonlyArray<Card>,
): Map<number, Card[]> {
  const map = new Map<number, Card[]>();
  for (const c of cards) {
    const list = map.get(c.rank);
    if (list) list.push(c);
    else map.set(c.rank, [c]);
  }
  return map;
}

/**
 * Group cards by rank+suit identity (i.e. only duplicates collapse).
 */
export function groupByIdentity(
  cards: ReadonlyArray<Card>,
): Map<string, Card[]> {
  const map = new Map<string, Card[]>();
  for (const c of cards) {
    const key = c.suit === "joker" ? `joker:${c.jokerColor ?? "?"}` : `${c.rank}:${c.suit}`;
    const list = map.get(key);
    if (list) list.push(c);
    else map.set(key, [c]);
  }
  return map;
}

/** Count how many pairs of same rank (regardless of suit) exist in a hand. */
export function countSameRankPairs(cards: ReadonlyArray<Card>): number {
  const groups = groupByRank(cards);
  let total = 0;
  for (const bucket of groups.values()) {
    total += Math.floor(bucket.length / 2);
  }
  return total;
}

/** Remove all matching pairs from a hand (by rank). Returns removed cards. */
export function stripPairs(cards: Card[]): Card[] {
  const pairs = findPairs(cards);
  const removedIds = new Set<string>();
  for (const [a, b] of pairs) {
    removedIds.add(a.id);
    removedIds.add(b.id);
  }
  const removed: Card[] = [];
  cards = cards.filter((c) => {
    if (removedIds.has(c.id)) {
      removed.push(c);
      return false;
    }
    return true;
  });
  return removed;
}

/** In-place variant: mutates the supplied array, returns the removed cards. */
export function stripPairsInPlace(cards: Card[]): Card[] {
  const pairs = findPairs(cards);
  const removedIds = new Set<string>();
  for (const [a, b] of pairs) {
    removedIds.add(a.id);
    removedIds.add(b.id);
  }
  const removed: Card[] = [];
  for (let i = cards.length - 1; i >= 0; i--) {
    const c = cards[i]!;
    if (removedIds.has(c.id)) {
      removed.push(c);
      cards.splice(i, 1);
    }
  }
  return removed;
}

/** Are two cards of the same rank (suit ignored)? */
export function isSameRankPair(a: Card, b: Card): boolean {
  return sameRank(a, b);
}