import { create } from "zustand";
import type { GameAction, GameState, GameModeId } from "@/types/game";
import type { AIPlayer } from "@/types/ai";
import type { PlayerKind } from "@/types/player";
import { GameEngine } from "@/core/game/gameEngine";
import { createOldMaidAI } from "@/games/old-maid/ai";
import { logger } from "@/utils/logger";
import { createBigTwoAI, type BigTwoAIType } from "@/games/big-two/ai"; // <--- ADD IMPORT

export type OldMaidAIType = "random" | "basic" | "bt";

export type { BigTwoAIType }; // <--- ADD EXPORT

export interface PlayerSlotConfig {
  id: string;
  name: string;
  kind: PlayerKind;
  ai?: AIPlayer;
}

interface GameStoreState {
  gameState: GameState | null;
  isRunning: boolean;
  lastError: string | null;
  lastConfig: { modeId: GameModeId; players: PlayerSlotConfig[]; seed?: number } | null;

  /**
   * Start a new game. Builds an engine, wires event listeners, and
   * publishes the initial state.
   */
  startGame: (modeId: GameModeId, players: PlayerSlotConfig[], seed?: number) => void;

  /** Submit a player action (human or debug-forced). */
  submitAction: (action: GameAction) => { ok: boolean; error?: string };

  /** End the current session and release the engine. */
  endGame: () => void;
  
  // Debug tools
  forceEndGame: () => void;
  restartGame: () => void;
}

/** Module-scoped engine reference (not serializable — kept outside Zustand). */
let activeEngine: GameEngine | null = null;

/** Build a default 3-player roster: 1 human + 2 random AIs. */
export function buildOldMaidRoster(ai1Type: OldMaidAIType, ai2Type: OldMaidAIType): PlayerSlotConfig[] {
  return [
    { id: "human-1", name: "You", kind: "human" },
    {
      id: "ai-1",
      name: ai1Type === "bt" ? "Alice (Deep)" : ai1Type === "basic" ? "Alice (Smart)" : "Alice (RNG)",
      kind: "ai",
      ai: createOldMaidAI("ai-alice", ai1Type),
    },
    {
      id: "ai-2",
      name: ai2Type === "bt" ? "Bob (Deep)" : ai2Type === "basic" ? "Bob (Smart)" : "Bob (RNG)",
      kind: "ai",
      ai: createOldMaidAI("ai-bob", ai2Type),
    },
  ];
}

export function buildBigTwoRoster(ai1: BigTwoAIType, ai2: BigTwoAIType, ai3: BigTwoAIType): PlayerSlotConfig[] {
  return [
    { id: "human-1", name: "You", kind: "human" },
    { id: "ai-1", name: "Alice", kind: "ai", ai: createBigTwoAI("ai-alice", ai1, "Alice") },
    { id: "ai-2", name: "Bob", kind: "ai", ai: createBigTwoAI("ai-bob", ai2, "Bob") },
    { id: "ai-3", name: "Charlie", kind: "ai", ai: createBigTwoAI("ai-charlie", ai3, "Charlie") },
  ];
}

/** Convenience wrapper with sensible defaults (mirrors GameLobby initial state). */
export function buildDefaultOldMaidRoster(): PlayerSlotConfig[] {
  return buildOldMaidRoster("basic", "bt");
}

export function buildDefaultBigTwoRoster(): PlayerSlotConfig[] {
  return buildBigTwoRoster("random", "basic", "bt");
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  gameState: null,
  isRunning: false,
  lastError: null,
  lastConfig: null,
  // For debug tools, re-run the last config or force-end the game.
  startGame: (modeId, players, seed) => {
    // Tear down any existing engine.
    get().endGame();

    try {
      const engine = new GameEngine({ modeId, players, seed });

      const onStateChanged = (state: GameState) => {
        set({ gameState: state, isRunning: state.phase === "playing" });
      };
      const onError = (err: Error) => {
        logger.error("[gameStore] engine error", err);
        set({ lastError: err.message });
      };

      engine.on("stateChanged", onStateChanged);
      engine.on("error", onError);
      engine.on("gameOver", () => {
        set({ isRunning: false });
      });

      activeEngine = engine;
      engine.start();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error("[gameStore] startGame failed", err);
      set({ lastError: msg });
    }
  },

  submitAction: (action) => {
    if (!activeEngine) {
      return { ok: false, error: "No active game" };
    }
    return activeEngine.submitAction(action);
  },

  endGame: () => {
    if (activeEngine) {
      activeEngine.dispose();
      activeEngine = null;
    }
    set({ gameState: null, isRunning: false, lastError: null });
  },


  forceEndGame: () => {
    if (activeEngine) {
      activeEngine.forceEndGame([], "Debug panel force end");
    }
  },

  restartGame: () => {
    const config = get().lastConfig;
    if (config) {
      get().startGame(config.modeId, config.players, config.seed);
    }
  },
}));