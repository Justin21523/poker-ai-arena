import type { GameModeId } from "@/types/game";
import type { GameMode } from "@/core/game/gameMode";
import { OldMaidMode } from "./old-maid";
import { BigTwoMode } from "./big-two";
/**
 * Central registry of all game mode plugins.
 * To add a new mode (Big Two, Hearts, etc.):
 *   1. Implement the GameMode interface in src/games/<mode>/rules.ts
 *   2. Import and register it here.
 */
const modes = new Map<GameModeId, GameMode>([
  ["old-maid", OldMaidMode],
  ["big-two", BigTwoMode],
]);

export function getGameMode(id: GameModeId): GameMode {
  const mode = modes.get(id);
  if (!mode) {
    throw new Error(`Game mode "${id}" is not registered.`);
  }
  return mode;
}

export function listGameModes(): GameMode[] {
  return Array.from(modes.values());
}

export function isGameModeRegistered(id: GameModeId): boolean {
  return modes.has(id);
}