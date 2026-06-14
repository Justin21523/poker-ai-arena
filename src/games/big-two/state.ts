import type { PlayerId } from "@/types/player";
import type { BigTwoPlayedHand } from "./types";

export interface BigTwoExtras {
  /** The last valid hand played on the table. Null if the round is cleared. */
  lastPlayedHand: BigTwoPlayedHand | null;
  /** The player who played the last hand. */
  lastPlayerId: PlayerId | null;
  /** Number of consecutive passes. */
  passCount: number;
  /** The player who has the "lead" (can play any hand type). */
  leadPlayerId: PlayerId;
  /** Flag for the very first turn of the game (must include 3♦). */
  isFirstTurn: boolean;
}

export const BIG_TWO_EXTRAS_KEY = "bigTwo" as const;

export function getBigTwoExtras(extras: Record<string, unknown>): BigTwoExtras | null {
  return (extras[BIG_TWO_EXTRAS_KEY] as BigTwoExtras) || null;
}