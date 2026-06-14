import type { Card, CardId, JokerColor, Rank, Suit } from "@/types/cards";
import { uid } from "@/utils/id";

/**
 * Create a standard card. Each card gets a unique `id` so that two cards
 * with the same rank+suit (e.g. from two decks) remain distinguishable.
 */
export function makeCard(
  suit: Suit,
  rank: Exclude<Rank, 0>,
  tags?: Record<string, unknown>,
): Card {
  return {
    id: uid("c"),
    suit,
    rank,
    ...(tags ? { tags } : {}),
  };
}

/**
 * Create a Joker. Most games use one or two jokers.
 */
export function makeJoker(
  color: JokerColor = "red",
  tags?: Record<string, unknown>,
): Card {
  return {
    id: uid("j"),
    suit: "joker",
    rank: 0,
    jokerColor: color,
    ...(tags ? { tags } : {}),
  };
}

/** Cards are "the same rank+suit" (used for pair detection, etc.). */
export function sameIdentity(a: Card, b: Card): boolean {
  if (a.id === b.id) return true;
  if (a.suit === "joker" || b.suit === "joker") return false;
  return a.suit === b.suit && a.rank === b.rank;
}

/** Cards share rank (regardless of suit). */
export function sameRank(a: Card, b: Card): boolean {
  return a.rank === b.rank;
}

/** Cards share suit (jokers never share suit with anything). */
export function sameSuit(a: Card, b: Card): boolean {
  if (a.suit === "joker" || b.suit === "joker") return false;
  return a.suit === b.suit;
}

/** Human-readable label like "A♠" or "JOKER(red)". */
export function cardLabel(c: Card): string {
  if (c.suit === "joker") {
    return `JOKER(${c.jokerColor ?? "?"})`;
  }
  const rankLabel =
    c.rank === 1
      ? "A"
      : c.rank === 11
        ? "J"
        : c.rank === 12
          ? "Q"
          : c.rank === 13
            ? "K"
            : String(c.rank);
  const suitGlyph =
    c.suit === "spades"
      ? "♠"
      : c.suit === "hearts"
        ? "♥"
        : c.suit === "diamonds"
          ? "♦"
          : "♣";
  return `${rankLabel}${suitGlyph}`;
}

/** Look up a card by id in a list; returns undefined if missing. */
export function findCardById(
  cards: ReadonlyArray<Card>,
  id: CardId,
): Card | undefined {
  return cards.find((c) => c.id === id);
}