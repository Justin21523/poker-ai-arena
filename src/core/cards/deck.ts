import type { Card, Suit } from "@/types/cards";
import { SUIT_ORDER } from "@/types/cards";
import { makeCard, makeJoker } from "./card";
import { shuffle } from "@/utils/random";

/**
 * A Deck is an ordered sequence of cards. It is the single source of truth
 * for "what cards are still to be dealt" in any game mode.
 */
export interface Deck {
  cards: Card[];
}

/** Build a fresh standard 52-card French deck, unsorted. */
export function buildStandardDeck(): Deck {
  const cards: Card[] = [];
  for (const suit of SUIT_ORDER) {
    for (let rank = 1; rank <= 13; rank++) {
      cards.push(makeCard(suit, rank as Exclude<Card["rank"], 0>));
    }
  }
  return { cards };
}

/** Build a standard deck plus N jokers (default 1 red + 1 black). */
export function buildDeckWithJokers(
  jokers: { color: "red" | "black" }[] = [{ color: "red" }, { color: "black" }],
): Deck {
  const deck = buildStandardDeck();
  for (const j of jokers) {
    deck.cards.push(makeJoker(j.color));
  }
  return deck;
}

/** Build the 51-card Old Maid deck: standard 52 minus one specific card.
 *  By convention we remove the Queen of Clubs, then add a single red Joker
 *  as the "Old Maid" card. Game modes may override this. */
export function buildOldMaidDeck(): Deck {
  const deck = buildStandardDeck();
  const idx = deck.cards.findIndex(
    (c) => c.suit === "clubs" && c.rank === 12,
  );
  if (idx >= 0) deck.cards.splice(idx, 1);
  deck.cards.push(makeJoker("red", { oldMaid: true }));
  return deck;
}

/** Shuffle a deck in place using the supplied RNG. Returns the same Deck. */
export function shuffleDeck(deck: Deck, random: () => number): Deck {
  deck.cards = shuffle(deck.cards, random);
  return deck;
}

/** Draw the top N cards. Mutates the deck. Returns fewer if not enough. */
export function drawCards(deck: Deck, n: number): Card[] {
  return deck.cards.splice(0, n);
}

/** Peek at the top N cards without removing them. */
export function peekCards(deck: Deck, n: number): ReadonlyArray<Card> {
  return deck.cards.slice(0, n);
}

/** Push cards to the bottom of the deck. */
export function returnToBottom(deck: Deck, cards: ReadonlyArray<Card>): void {
  deck.cards.push(...cards);
}

/** Push cards to the top of the deck. */
export function returnToTop(deck: Deck, cards: ReadonlyArray<Card>): void {
  deck.cards.unshift(...cards);
}

/** Number of cards remaining. */
export function deckSize(deck: Deck): number {
  return deck.cards.length;
}

/** Default sort: by suit (bridge order), then by rank ascending. */
export function sortStandard(hand: Card[]): Card[] {
  const suitRank: Record<Suit | "joker", number> = {
    clubs: 0,
    diamonds: 1,
    hearts: 2,
    spades: 3,
    joker: 4,
  };
  hand.sort((a, b) => {
    const s = suitRank[a.suit] - suitRank[b.suit];
    if (s !== 0) return s;
    return a.rank - b.rank;
  });
  return hand;
}