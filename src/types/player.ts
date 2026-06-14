import type { Card, CardId } from "./cards";

export type PlayerId = string;

export type PlayerKind = "human" | "ai";

export interface PlayerSeat {
  readonly id: PlayerId;
  readonly name: string;
  readonly kind: PlayerKind;
  /** Index around the table, 0..N-1, used for rendering positions. */
  readonly seatIndex: number;
  /** Optional AI identifier; undefined for humans. */
  readonly aiId?: string;
  /** Has this player been eliminated from the current hand/game? */
  eliminated: boolean;
}

/** A player's hand of cards, always kept sorted by the game engine. */
export interface PlayerHand {
  readonly playerId: PlayerId;
  cards: Card[];
}

/** A selection made by a human player (card ids they've clicked / dragged). */
export interface Selection {
  cardIds: ReadonlyArray<CardId>;
}