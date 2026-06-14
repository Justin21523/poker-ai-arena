/**
 * Core card-related types. These are framework-agnostic and shared by every
 * game mode, the card engine, the AI, and the renderer.
 */

/** Standard French suits. */
export type Suit = "spades" | "hearts" | "diamonds" | "clubs";

/**
 * Rank is a number from 1..13 where:
 *   1  = Ace
 *   11 = Jack
 *   12 = Queen
 *   13 = King
 * Jokers use rank 0 and suit "joker".
 */
export type Rank = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export type JokerColor = "red" | "black";

/** Unique identifier for a card instance (so two 5♠ from different decks differ). */
export type CardId = string;

export interface Card {
  readonly id: CardId;
  readonly suit: Suit | "joker";
  readonly rank: Rank;
  /** Only meaningful when suit === "joker". */
  readonly jokerColor?: JokerColor;
  /** Optional per-game annotations (e.g. "isOldMaidCard"). */
  readonly tags?: Readonly<Record<string, unknown>>;
}

/** A card that is face-down hides everything but its id. */
export interface HiddenCard {
  readonly id: CardId;
  readonly hidden: true;
}

export type VisibleOrHiddenCard = Card | HiddenCard;

export function isHiddenCard(c: VisibleOrHiddenCard): c is HiddenCard {
  return (c as HiddenCard).hidden === true;
}

export function isVisibleCard(c: VisibleOrHiddenCard): c is Card {
  return !isHiddenCard(c);
}

/** Canonical suit order used for default sorting (bridge order). */
export const SUIT_ORDER: readonly Suit[] = [
  "clubs",
  "diamonds",
  "hearts",
  "spades",
];

/** Unicode glyphs for suits. */
export const SUIT_GLYPH: Record<Suit, string> = {
  spades: "♠",
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
};

/** Human-readable rank strings. */
export const RANK_LABEL: Record<Exclude<Rank, 0>, string> = {
  1: "A",
  2: "2",
  3: "3",
  4: "4",
  5: "5",
  6: "6",
  7: "7",
  8: "8",
  9: "9",
  10: "10",
  11: "J",
  12: "Q",
  13: "K",
};