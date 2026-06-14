import type { Card, CardId } from "./cards";
import type { PlayerHand, PlayerId, PlayerSeat } from "./player";

/** Lifecycle of a game session. */
export type GamePhase =
  | "idle"
  | "setup"
  | "playing"
  | "paused"
  | "finished";

/** Supported game modes — each implemented under src/games/<mode>. */
export type GameModeId =
  | "old-maid"
  | "big-two"
  | "hearts"
  | "blackjack"
  | "texas-holdem"
  | "poker-trainer"
  | "memory-match"
  | "sandbox";

/** Top-level state managed by Zustand and read by Phaser + React. */
export interface GameState {
  readonly modeId: GameModeId;
  readonly sessionId: string;
  phase: GamePhase;
  seats: PlayerSeat[];
  hands: Record<PlayerId, PlayerHand>;
  /** Shared discard / table piles, keyed by pile name (game-specific). */
  piles: Record<string, Card[]>;
  turn: TurnState | null;
  /** Running log of events, newest last. */
  log: ReadonlyArray<LogEntry>;
  /** Arbitrary game-specific payload (e.g. OldMaidExtras, BigTwoExtras). */
  extras: Record<string, unknown>;
  /** ISO timestamp of game start. */
  startedAt: string | null;
  /** ISO timestamp of game end. */
  endedAt: string | null;
  /** Winner(s) once finished. */
  winners: ReadonlyArray<PlayerId>;
}

export interface TurnState {
  /** Player whose turn it is. */
  activePlayerId: PlayerId;
  /** Monotonically increasing turn number. */
  turnNumber: number;
  /** Legal actions for the active player (computed by RuleEngine). */
  legalActions: ReadonlyArray<GameAction>;
  /** Status of AI thinking, if active player is AI. */
  aiThinking: boolean;
  /** Optional deadline (ms since epoch) for timed turns. */
  deadlineMs?: number;
}

/** A generic, serializable game action. Each game mode narrows `type`. */
export interface GameAction {
  readonly type: string;
  readonly playerId: PlayerId;
  readonly payload?: Record<string, unknown>;
}

/** A human-readable log entry for the Action Log UI. */
export interface LogEntry {
  readonly id: string;
  readonly at: string;
  readonly turnNumber: number;
  readonly playerId: PlayerId | "system";
  readonly level: "info" | "action" | "ai" | "system" | "warn";
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

/**
 * A minimal draw action used by several games (Old Maid, etc.).
 * Game modes may define their own specialized action types on top of GameAction.
 */
export interface DrawCardAction extends GameAction {
  readonly type: "draw";
  readonly payload: {
    fromPile: string;
    fromPlayerId?: PlayerId;
    cardId?: CardId;
  };
}

export interface DiscardAction extends GameAction {
  readonly type: "discard";
  readonly payload: {
    cardIds: ReadonlyArray<CardId>;
    toPile: string;
  };
}