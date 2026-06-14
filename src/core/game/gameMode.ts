import type { GameAction, GameModeId, GameState } from "@/types/game";
import type { PlayerId, PlayerKind, PlayerSeat } from "@/types/player";

/** Player configuration passed to a game mode during setup. */
export interface PlayerConfig {
  readonly id: PlayerId;
  readonly name: string;
  readonly kind: PlayerKind;
  readonly seatIndex: number;
  /** Optional AI identifier (for UI/telemetry). */
  readonly aiId?: string;
}

/** Context supplied to GameMode.setup(). */
export interface GameSetupContext {
  readonly modeId: GameModeId;
  readonly sessionId: string;
  readonly players: ReadonlyArray<PlayerConfig>;
  /** Seeded RNG — modes must use this instead of Math.random. */
  readonly random: () => number;
}

/** Result returned by GameMode.applyAction(). */
export interface ActionResult {
  readonly ok: boolean;
  readonly error?: string;
  /** Free-form event tags the UI/Phaser can react to (e.g. "card-drawn"). */
  readonly events?: ReadonlyArray<string>;
}

/** Result returned by GameMode.checkGameOver(). */
export interface GameOverResult {
  readonly winners: ReadonlyArray<PlayerId>;
  readonly losers: ReadonlyArray<PlayerId>;
  readonly reason: string;
}

/**
 * The plugin contract every game mode must implement.
 * All methods operate on a GameState that may be an Immer draft.
 */
export interface GameMode {
  readonly id: GameModeId;
  readonly name: string;
  readonly description: string;
  readonly minPlayers: number;
  readonly maxPlayers: number;

  setup(ctx: GameSetupContext): GameState;
  getLegalActions(state: GameState, playerId: PlayerId): GameAction[];
  applyAction(state: GameState, action: GameAction): ActionResult;
  checkGameOver(state: GameState): GameOverResult | null;
}

/** Utility: build the seats array from player configs. */
export function buildSeats(players: ReadonlyArray<PlayerConfig>): PlayerSeat[] {
  return players.map((p) => ({
    id: p.id,
    name: p.name,
    kind: p.kind,
    seatIndex: p.seatIndex,
    aiId: p.aiId,
    eliminated: false,
  }));
}