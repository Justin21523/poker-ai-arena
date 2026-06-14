import { produce } from "immer";
import type {
  AIContext,
  AIDecision,
  AIPlayer,
} from "@/types/ai";
import type { GameAction, GameModeId, GameState } from "@/types/game";
import type { PlayerId, PlayerKind } from "@/types/player";
import { mulberry32, makeSeed } from "@/utils/random";
import { uid } from "@/utils/id";
import { logger } from "@/utils/logger";
import { TypedEventEmitter, sleep } from "./events";
import type { PlayerConfig } from "./gameMode";
import { getGameMode } from "@/games/registry";

export interface GameEnginePlayerConfig {
  id: PlayerId;
  name: string;
  kind: PlayerKind;
  ai?: AIPlayer;
}

export interface GameEngineConfig {
  modeId: GameModeId;
  players: ReadonlyArray<GameEnginePlayerConfig>;
  seed?: number;
}

export interface GameEngineEvents {
  stateChanged: GameState;
  actionApplied: { action: GameAction; state: GameState };
  gameOver: GameState;
  error: Error;
}

/**
 * The framework-agnostic orchestrator for a single game session.
 * - Owns the canonical GameState (immutable snapshots exposed externally).
 * - Delegates rule logic to the active GameMode plugin.
 * - Drives AI turns via the AIPlayer interface.
 * - Emits events so React / Phaser / debug tools can react.
 */
export class GameEngine extends TypedEventEmitter<GameEngineEvents> {
  private state: GameState;
  private readonly mode;
  private readonly ais = new Map<PlayerId, AIPlayer>();
  private readonly rng: () => number;
  private readonly seed: number;
  private aiRunning = false;
  private disposed = false;

  constructor(config: GameEngineConfig) {
    super();
    this.seed = config.seed ?? makeSeed();
    this.rng = mulberry32(this.seed);
    this.mode = getGameMode(config.modeId);

    const playerConfigs: PlayerConfig[] = config.players.map((p, i) => ({
      id: p.id,
      name: p.name,
      kind: p.kind,
      seatIndex: i,
      aiId: p.ai?.id,
    }));

    for (const p of config.players) {
      if (p.kind === "ai" && p.ai) {
        this.ais.set(p.id, p.ai);
      }
    }

    this.state = this.mode.setup({
      modeId: config.modeId,
      sessionId: uid("sess"),
      players: playerConfigs,
      random: this.rng,
    });

    logger.info(
      `[GameEngine] Initialized ${this.mode.name} with seed ${this.seed}`,
    );
  }

  // ---------- Public API ----------

  getState(): GameState {
    return this.state;
  }

  getSeed(): number {
    return this.seed;
  }

  /**
   * Start the game. Emits the initial state and schedules the first AI
   * turn (if the starting player is AI).
   */
  start(): void {
    if (this.state.phase !== "idle" && this.state.phase !== "setup") {
      logger.warn("[GameEngine] start() called but game already in progress");
      return;
    }
    this.state = produce(this.state, (draft) => {
      draft.phase = "playing";
      draft.startedAt = new Date().toISOString();
      draft.log.push({
        id: uid("log"),
        at: new Date().toISOString(),
        turnNumber: 0,
        playerId: "system",
        level: "system",
        message: `${this.mode.name} started. Seed: ${this.seed}`,
      });
      // Recompute legalActions now that phase is "playing"; setup() computed
      // them while phase was still "setup", so they were always empty.
      if (draft.turn) {
        draft.turn.legalActions = this.mode.getLegalActions(
          draft as GameState,
          draft.turn.activePlayerId,
        );
      }
    });
    this.emit("stateChanged", this.state);
    this.scheduleNextTurn();
  }
  
  /** Forcefully end the game (used by debug tools). */
  forceEndGame(winnerIds: string[] = [], reason = "Forced end by debug tools"): void {
    if (this.disposed) return;
    this.state = produce(this.state, (draft) => {
      draft.phase = "finished";
      draft.endedAt = new Date().toISOString();
      draft.winners = winnerIds;
      draft.log.push({
        id: uid("log"),
        at: new Date().toISOString(),
        turnNumber: draft.turn?.turnNumber ?? 0,
        playerId: "system",
        level: "warn",
        message: `Game forcefully ended: ${reason}`,
      });
    });
    this.emit("stateChanged", this.state);
    this.emit("gameOver", this.state);
  }

  /**
   * Submit an action on behalf of a player (typically the human).
   * Returns the result synchronously; schedules AI follow-up asynchronously.
   */
  submitAction(action: GameAction): { ok: boolean; error?: string } {
    if (this.disposed) {
      return { ok: false, error: "Engine disposed" };
    }
    if (this.state.phase !== "playing") {
      return { ok: false, error: `Game not in playing phase (${this.state.phase})` };
    }
    if (this.state.turn?.activePlayerId !== action.playerId) {
      return {
        ok: false,
        error: `Not ${action.playerId}'s turn (active: ${this.state.turn?.activePlayerId})`,
      };
    }

    let result: ReturnType<typeof this.mode.applyAction> = { ok: false };
    const nextState = produce(this.state, (draft) => {
      result = this.mode.applyAction(draft, action);
    });

    if (!result.ok) {
      logger.warn(`[GameEngine] Action rejected: ${result.error}`);
      return result;
    }

    this.state = nextState;
    this.emit("actionApplied", { action, state: this.state });
    this.emit("stateChanged", this.state);

    // Check for game over
    if (this.state.phase === "finished") {
      this.emit("gameOver", this.state);
      return result;
    }

    this.scheduleNextTurn();
    return result;
  }

  /** Force a specific action for debugging — bypasses turn validation. */
  forceAction(action: GameAction): void {
    const nextState = produce(this.state, (draft) => {
      this.mode.applyAction(draft, action);
    });
    this.state = nextState;
    this.emit("stateChanged", this.state);
  }

  dispose(): void {
    this.disposed = true;
    this.removeAll();
    this.ais.clear();
  }

  // ---------- AI orchestration ----------

  private scheduleNextTurn(): void {
    if (this.disposed) return;
    if (this.aiRunning) return;
    if (this.state.phase !== "playing") return;

    const active = this.state.turn?.activePlayerId;
    if (!active) return;
    const seat = this.state.seats.find((s) => s.id === active);
    if (!seat || seat.kind !== "ai") return;

    // Defer so the current call stack (and React render) can complete.
    setTimeout(() => {
      void this.runAITurn(active);
    }, 50);
  }

  private async runAITurn(playerId: PlayerId): Promise<void> {
    if (this.aiRunning || this.disposed) return;
    if (this.state.phase !== "playing") return;
    if (this.state.turn?.activePlayerId !== playerId) return;

    const ai = this.ais.get(playerId);
    if (!ai) {
      this.emit("error", new Error(`No AI registered for ${playerId}`));
      return;
    }

    this.aiRunning = true;
    try {
      this.state = produce(this.state, (draft) => {
        if (draft.turn) draft.turn.aiThinking = true;
      });
      this.emit("stateChanged", this.state);

      await sleep(350);

      const ctx: AIContext = {
        state: this.state,
        selfId: playerId,
        legalActions: this.state.turn?.legalActions ?? [],
        turnNumber: this.state.turn?.turnNumber ?? 0,
        random: this.rng,
        memory: {},
      };

      const decision: AIDecision = await ai.decide(ctx);

      if (decision.thinkMs && decision.thinkMs > 0) {
        await sleep(decision.thinkMs);
      }

      // Log AI thought process BEFORE applying the action
      this.state = produce(this.state, (draft) => {
        if (draft.turn) draft.turn.aiThinking = false;
        draft.log.push({
          id: uid("log"),
          at: new Date().toISOString(),
          turnNumber: draft.turn?.turnNumber ?? 0,
          playerId,
          level: "ai",
          message: `${ai.name} decided: ${decision.reason}`,
          details: { 
            trace: decision.trace, 
            reason: decision.reason,
            actionType: decision.action.type
          },
        });
      });
      this.emit("stateChanged", this.state);

      this.aiRunning = false;
      this.submitAction(decision.action);
    } catch (err) {
      this.aiRunning = false;
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error("[GameEngine] AI turn failed", error);
      this.emit("error", error);
    }
  }


}