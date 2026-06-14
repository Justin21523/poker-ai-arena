import type { PlayerId, PlayerSeat } from "@/types/player";

/**
 * Return the next non-eliminated seat after `afterId` (clockwise around the table).
 * Throws if no active seat exists (should never happen mid-game).
 */
export function getNextActiveSeat(
  seats: ReadonlyArray<PlayerSeat>,
  afterId: PlayerId,
): PlayerSeat {
  const startIdx = seats.findIndex((s) => s.id === afterId);
  if (startIdx < 0) {
    throw new Error(`getNextActiveSeat: seat ${afterId} not found`);
  }
  for (let step = 1; step <= seats.length; step++) {
    const idx = (startIdx + step) % seats.length;
    const seat = seats[idx];
    if (seat && !seat.eliminated) return seat;
  }
  throw new Error("getNextActiveSeat: no active seats remaining");
}

/** Convenience: return only the non-eliminated seats. */
export function getActiveSeats(
  seats: ReadonlyArray<PlayerSeat>,
): PlayerSeat[] {
  return seats.filter((s) => !s.eliminated);
}

/** Count how many seats are still in play. */
export function countActiveSeats(
  seats: ReadonlyArray<PlayerSeat>,
): number {
  return getActiveSeats(seats).length;
}