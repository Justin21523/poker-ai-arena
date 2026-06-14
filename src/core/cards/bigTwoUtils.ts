import type { Card, Rank, Suit } from "@/types/cards";

/**
 * Big Two specific card values.
 * Rank: 3 is lowest (0), 2 is highest (12).
 * Suit: Diamonds (0) < Clubs (1) < Hearts (2) < Spades (3).
 */

export const BIG_TWO_RANK_ORDER: Record<Exclude<Rank, 0>, number> = {
  3: 0, 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7,
  11: 8, 12: 9, 13: 10, 1: 11, 2: 12,
};

export const BIG_TWO_SUIT_ORDER: Record<Suit, number> = {
  diamonds: 0,
  clubs: 1,
  hearts: 2,
  spades: 3,
};

export function bigTwoRankValue(rank: Exclude<Rank, 0>): number {
  return BIG_TWO_RANK_ORDER[rank];
}

export function bigTwoSuitValue(suit: Suit): number {
  return BIG_TWO_SUIT_ORDER[suit];
}

/**
 * Compare two cards for Big Two.
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareBigTwoCards(a: Card, b: Card): number {
  if (a.suit === "joker" || b.suit === "joker") throw new Error("Jokers not allowed in Big Two");
  
  const rankA = bigTwoRankValue(a.rank as Exclude<Rank, 0>);
  const rankB = bigTwoRankValue(b.rank as Exclude<Rank, 0>);
  
  if (rankA !== rankB) return rankA - rankB;
  
  const suitA = bigTwoSuitValue(a.suit as Suit);
  const suitB = bigTwoSuitValue(b.suit as Suit);
  return suitA - suitB;
}

/** Sort hand from lowest to highest according to Big Two rules. */
export function sortBigTwoHand(cards: Card[]): Card[] {
  return cards.sort(compareBigTwoCards);
}

/** Check if a card is the Diamond 3 (the starting card). */
export function isDiamond3(card: Card): boolean {
  return card.rank === 3 && card.suit === "diamonds";
}

/** Get the highest card in a list (used for tie-breaking in some hands). */
export function getHighestCard(cards: Card[]): Card {
  if (cards.length === 0) throw new Error("Cannot get highest card of empty list");
  return cards.reduce((max, c) => (compareBigTwoCards(c, max) > 0 ? c : max), cards[0]!);
}