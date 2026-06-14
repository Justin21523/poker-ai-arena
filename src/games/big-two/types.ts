import type { Card } from "@/types/cards";

export type BigTwoHandType =
  | "single"
  | "pair"
  | "three"
  | "straight"
  | "flush"
  | "full_house"
  | "four_of_a_kind"
  | "straight_flush"
  | "invalid";

export interface BigTwoPlayedHand {
  type: BigTwoHandType;
  cards: Card[];
  /** A numeric value representing the strength of the hand for comparison. */
  strength: number;
  /** The highest card, used for tie-breaking and determining the "lead" suit/rank. */
  highestCard: Card;
}

/** 5-card hand type hierarchy (higher index = stronger). */
export const FIVE_CARD_HIERARCHY: Record<string, number> = {
  straight: 0,
  flush: 1,
  full_house: 2,
  four_of_a_kind: 3,
  straight_flush: 4,
};