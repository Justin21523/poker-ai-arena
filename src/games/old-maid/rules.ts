import type { Card, CardId } from "@/types/cards";
import type { GameAction, GameState, LogEntry } from "@/types/game";
import type { PlayerId } from "@/types/player";
import {
  buildOldMaidDeck,
  drawCards,
  shuffleDeck,
  sortStandard,
} from "@/core/cards/deck";
import { addToHand, makeHand } from "@/core/cards/hand";
import { stripPairsInPlace } from "@/core/cards/utils";
import {
  buildSeats,
  type ActionResult,
  type GameMode,
  type GameOverResult,
} from "@/core/game/gameMode";
import { getNextActiveSeat } from "@/core/game/turnController";
import { uid } from "@/utils/id";
import {
  OLD_MAID_EXTRAS_KEY,
  type OldMaidExtras,
} from "./state";

/** Shape of the "draw" action in Old Maid. */
export interface OldMaidDrawAction extends GameAction {
  type: "draw";
  payload: {
    fromPlayerId: PlayerId;
    /** Index into the offerer's hand (cards are face-down to the drawer). */
    cardIndex: number;
    /** Included for debug; real UI should not rely on this. */
    cardId?: CardId;
  };
}

function isDrawAction(a: GameAction): a is OldMaidDrawAction {
  return a.type === "draw";
}

function pushLog(
  state: GameState,
  entry: Omit<LogEntry, "id" | "at">,
): void {
  (state.log as LogEntry[]).push({
    ...entry,
    id: uid("log"),
    at: new Date().toISOString(),
  });
}

function computeLegalActions(
  state: GameState,
  playerId: PlayerId,
): GameAction[] {
  if (state.phase !== "playing") return [];
  if (state.turn?.activePlayerId !== playerId) return [];

  const extras = state.extras[OLD_MAID_EXTRAS_KEY] as OldMaidExtras | undefined;
  if (!extras) return [];

  const offererHand = state.hands[extras.offererId];
  if (!offererHand || offererHand.cards.length === 0) return [];

  return offererHand.cards.map((c, idx) => ({
    type: "draw",
    playerId,
    payload: {
      fromPlayerId: extras.offererId,
      cardIndex: idx,
      cardId: c.id,
    },
  }));
}

function applyDraw(state: GameState, action: OldMaidDrawAction): ActionResult {
  const drawerId = action.playerId;
  const fromPlayerId = action.payload.fromPlayerId;
  const cardIndex = action.payload.cardIndex;

  if (state.turn?.activePlayerId !== drawerId) {
    return { ok: false, error: "Not your turn" };
  }

  const extras = state.extras[OLD_MAID_EXTRAS_KEY] as OldMaidExtras | undefined;
  if (!extras || extras.offererId !== fromPlayerId) {
    return { ok: false, error: "Invalid offerer" };
  }

  const offererHand = state.hands[fromPlayerId];
  const drawerHand = state.hands[drawerId];
  if (!offererHand || !drawerHand) {
    return { ok: false, error: "Missing hand data" };
  }

  if (cardIndex < 0 || cardIndex >= offererHand.cards.length) {
    return { ok: false, error: `Invalid card index ${cardIndex}` };
  }

  // Move card from offerer to drawer.
  const drawn = offererHand.cards.splice(cardIndex, 1)[0];
  if (!drawn) return { ok: false, error: "Failed to splice drawn card" };
  addToHand(drawerHand, [drawn]);

  // Detect and strip new pairs in the drawer's hand.
  const paired: Card[] = stripPairsInPlace(drawerHand.cards);
  if (paired.length > 0) {
    sortStandard(drawerHand.cards);
    const discardPile = state.piles["discarded"] ?? (state.piles["discarded"] = []);
    discardPile.push(...paired);
  }

  // Update animation extras.
  extras.lastDrawnCardId = drawn.id;
  extras.lastPairedCardIds = paired.map((c) => c.id);

  pushLog(state, {
    turnNumber: state.turn.turnNumber,
    playerId: drawerId,
    level: "action",
    message:
      paired.length > 0
        ? `Drew from ${fromPlayerId} and paired ${paired.length / 2} set(s).`
        : `Drew from ${fromPlayerId}.`,
    details: {
      drawnCardId: drawn.id,
      pairedCardIds: paired.map((c) => c.id),
    },
  });

  // Eliminate players whose hands are now empty.
  const offererSeat = state.seats.find((s) => s.id === fromPlayerId);
  const drawerSeat = state.seats.find((s) => s.id === drawerId);
  if (offererSeat && offererHand.cards.length === 0 && !offererSeat.eliminated) {
    offererSeat.eliminated = true;
    pushLog(state, {
      turnNumber: state.turn.turnNumber,
      playerId: fromPlayerId,
      level: "system",
      message: `${offererSeat.name} is out (hand empty).`,
    });
  }
  if (drawerSeat && drawerHand.cards.length === 0 && !drawerSeat.eliminated) {
    drawerSeat.eliminated = true;
    pushLog(state, {
      turnNumber: state.turn.turnNumber,
      playerId: drawerId,
      level: "system",
      message: `${drawerSeat.name} is out (hand empty).`,
    });
  }

  // Game-over check.
  const gameOver = checkGameOver(state);
  if (gameOver) {
    state.phase = "finished";
    state.endedAt = new Date().toISOString();
    state.winners = gameOver.winners.slice();
    pushLog(state, {
      turnNumber: state.turn.turnNumber,
      playerId: "system",
      level: "system",
      message: `Game over — ${gameOver.reason}`,
    });
    return { ok: true, events: ["game-over"] };
  }

  // Advance turn.
  // New offerer = drawer if they still have cards, else next active after drawer.
  const newOffererId: PlayerId =
    drawerHand.cards.length > 0
      ? drawerId
      : getNextActiveSeat(state.seats, drawerId).id;
  const newDrawerSeat = getNextActiveSeat(state.seats, newOffererId);

  extras.offererId = newOffererId;

  const prevTurnNumber = state.turn.turnNumber;
  state.turn = {
    activePlayerId: newDrawerSeat.id,
    turnNumber: prevTurnNumber + 1,
    legalActions: [],
    aiThinking: false,
  };
  state.turn.legalActions = computeLegalActions(state, newDrawerSeat.id);

  return { ok: true, events: ["card-drawn"] };
}

function checkGameOver(state: GameState): GameOverResult | null {
  const active = state.seats.filter((s) => !s.eliminated);
  if (active.length <= 1) {
    if (active.length === 1) {
      const loser = active[0]!;
      const winners = state.seats
        .filter((s) => s.id !== loser.id)
        .map((s) => s.id);
      return {
        winners,
        losers: [loser.id],
        reason: `${loser.name} is left holding the Old Maid!`,
      };
    }
    // Everyone eliminated simultaneously — shouldn't happen with correct rules.
    return {
      winners: [],
      losers: [],
      reason: "Draw — no players remaining.",
    };
  }
  return null;
}

/**
 * The Old Maid game mode plugin.
 *
 * Deck: standard 52 minus one queen, plus one red Joker tagged as the Old Maid.
 * Play: deal all cards → strip initial pairs → players alternate drawing one
 * card from the previous player's hand. Last player holding the maid loses.
 */
export const OldMaidMode: GameMode = {
  id: "old-maid",
  name: "Old Maid",
  description: "Draw and discard. Don't be the last one holding the Old Maid!",
  minPlayers: 2,
  maxPlayers: 6,

  setup(ctx) {
    const deck = buildOldMaidDeck();
    shuffleDeck(deck, ctx.random);

    const seats = buildSeats(ctx.players);
    const hands = Object.fromEntries(
      seats.map((s) => [s.id, makeHand(s.id)]),
    ) as Record<PlayerId, ReturnType<typeof makeHand>>;

    // Round-robin deal.
    let seatCursor = 0;
    while (deck.cards.length > 0) {
      const seat = seats[seatCursor % seats.length];
      if (!seat) break;
      const drawn = drawCards(deck, 1);
      if (drawn.length === 0) break;
      addToHand(hands[seat.id], drawn);
      seatCursor++;
    }

    // Sort each hand and strip initial pairs.
    const discarded: Card[] = [];
    for (const seat of seats) {
      const hand = hands[seat.id]!;
      sortStandard(hand.cards);
      const paired = stripPairsInPlace(hand.cards);
      discarded.push(...paired);
      if (hand.cards.length === 0) seat.eliminated = true;
    }

    // Locate the maid card (red joker tagged as oldMaid).
    let maidCardId: CardId | null = null;
    for (const seat of seats) {
      const hand = hands[seat.id]!;
      const maid = hand.cards.find((c) => c.tags?.oldMaid === true);
      if (maid) {
        maidCardId = maid.id;
        break;
      }
    }

    // Determine first offerer (first non-eliminated seat) and first drawer.
    const firstOfferer = seats.find((s) => !s.eliminated);
    if (!firstOfferer) {
      throw new Error(
        "Old Maid setup failed: all players eliminated on initial pairs.",
      );
    }
    const firstDrawer = getNextActiveSeat(seats, firstOfferer.id);

    const extras: OldMaidExtras = {
      offererId: firstOfferer.id,
      maidCardId,
      lastDrawnCardId: null,
      lastPairedCardIds: [],
    };

    const state: GameState = {
      modeId: "old-maid",
      sessionId: ctx.sessionId,
      phase: "setup",
      seats,
      hands,
      piles: { discarded },
      turn: {
        activePlayerId: firstDrawer.id,
        turnNumber: 1,
        legalActions: [],
        aiThinking: false,
      },
      log: [],
      extras: { [OLD_MAID_EXTRAS_KEY]: extras },
      startedAt: null,
      endedAt: null,
      winners: [],
    };

    state.turn!.legalActions = computeLegalActions(state, firstDrawer.id);
    return state;
  },

  getLegalActions: computeLegalActions,

  applyAction(state, action) {
    if (!isDrawAction(action)) {
      return { ok: false, error: `Old Maid: unknown action type "${action.type}"` };
    }
    return applyDraw(state, action);
  },

  checkGameOver,
};
