import type { Card, CardId } from "@/types/cards";
import type { PlayerHand, PlayerId } from "@/types/player";
import { findCardById } from "./card";

/** Create an empty hand for a player. */
export function makeHand(playerId: PlayerId): PlayerHand {
  return { playerId, cards: [] };
}

/** Add cards to a hand. Mutates. */
export function addToHand(hand: PlayerHand, cards: ReadonlyArray<Card>): void {
  hand.cards.push(...cards);
}

/**
 * Remove specific cards by id. Returns the removed cards.
 * Throws if any id is not present.
 */
export function removeFromHand(
  hand: PlayerHand,
  cardIds: ReadonlyArray<CardId>,
): Card[] {
  const removed: Card[] = [];
  for (const id of cardIds) {
    const idx = hand.cards.findIndex((c) => c.id === id);
    if (idx < 0) {
      throw new Error(`removeFromHand: card id ${id} not in hand ${hand.playerId}`);
    }
    const [c] = hand.cards.splice(idx, 1);
    if (!c) {
      throw new Error(`removeFromHand: splice returned undefined for id ${id}`);
    }
    removed.push(c);
  }
  return removed;
}

/** Get a card by id or undefined. */
export function getCard(hand: PlayerHand, id: CardId): Card | undefined {
  return findCardById(hand.cards, id);
}

/** Hand size. */
export function handSize(hand: PlayerHand): number {
  return hand.cards.length;
}