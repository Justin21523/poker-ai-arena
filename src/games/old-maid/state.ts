import type { CardId } from "@/types/cards";
import type { PlayerId } from "@/types/player";

/**
 * Old-Maid-specific payload stored inside GameState.extras.
 * All fields are plain JSON so the state remains serializable.
 */
export interface OldMaidExtras {
  /** The player currently offering their hand to be drawn from. */
  offererId: PlayerId;
  /** The card id of the unique "Old Maid" card (the joker). */
  maidCardId: CardId | null;
  /** Id of the most recently drawn card (for animation). */
  lastDrawnCardId: CardId | null;
  /** Ids of cards removed as a pair on the last draw (for animation). */
  lastPairedCardIds: ReadonlyArray<CardId>;
}

export const OLD_MAID_EXTRAS_KEY = "oldMaid" as const;

export function getOldMaidExtras(
  extras: Record<string, unknown>,
): OldMaidExtras | null {
  const v = extras[OLD_MAID_EXTRAS_KEY];
  if (!v || typeof v !== "object") return null;
  return v as OldMaidExtras;
}