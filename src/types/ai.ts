import type { GameAction, GameState } from "./game";
import type { PlayerId } from "./player";

/** Personality / archetype label for UI display. */
export type AIPersonality =
  | "random"
  | "basic"
  | "aggressive"
  | "defensive"
  | "memory"
  | "simulation"
  | "behavior-tree";

/** Difficulty tier — affects decision time and search depth. */
export type AIDifficulty = "easy" | "normal" | "hard" | "expert";

/**
 * Context passed to an AI when it must decide an action.
 * The engine constructs this fresh each turn; AIs must not mutate it.
 */
export interface AIContext {
  readonly state: GameState;
  readonly selfId: PlayerId;
  readonly legalActions: ReadonlyArray<GameAction>;
  readonly turnNumber: number;
  /** Seeded RNG so AI decisions are reproducible in tests. */
  readonly random: () => number;
  /** Optional per-AI persistent memory, mutated between turns. */
  readonly memory: Record<string, unknown>;
}

/** The decision returned by an AI. */
export interface AIDecision {
  readonly action: GameAction;
  /** Optional explanation for the debug panel. */
  readonly reason?: string;
  /** Optional trace from a behavior tree or utility scorer. */
  readonly trace?: ReadonlyArray<AITraceEntry>;
  /** Simulated thinking delay in ms (for UX pacing). */
  readonly thinkMs?: number;
}

export interface AITraceEntry {
  readonly node: string;
  readonly status: "success" | "failure" | "running";
  readonly note?: string;
}

/** Common interface every AI player must implement. */
export interface AIPlayer {
  readonly id: string;
  readonly name: string;
  readonly personality: AIPersonality;
  readonly difficulty: AIDifficulty;
  decide(ctx: AIContext): AIDecision | Promise<AIDecision>;
}