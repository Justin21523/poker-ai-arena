import type { Card, CardId } from "@/types/cards";
import type { GameAction, GameState, LogEntry } from "@/types/game";
import type { PlayerId } from "@/types/player";
import { buildStandardDeck, drawCards, shuffleDeck, sortStandard } from "@/core/cards/deck";
import { addToHand, makeHand, removeFromHand } from "@/core/cards/hand";
import { buildSeats, type ActionResult, type GameMode, type GameOverResult, type GameSetupContext } from "@/core/game/gameMode";
import { getNextActiveSeat } from "@/core/game/turnController";
import { uid } from "@/utils/id";
import { isDiamond3, sortBigTwoHand } from "@/core/cards/bigTwoUtils";
import { evaluateHand, isStronger, type BigTwoPlayedHand } from "./evaluator";
import { BIG_TWO_EXTRAS_KEY, type BigTwoExtras } from "./state";

export interface BigTwoPlayAction extends GameAction {
  type: "play";
  payload: { cardIds: CardId[] };
}

export interface BigTwoPassAction extends GameAction {
  type: "pass";
}

export function isPlayAction(a: GameAction): a is BigTwoPlayAction { return a.type === "play"; }
export function isPassAction(a: GameAction): a is BigTwoPassAction { return a.type === "pass"; }

export function pushLog(state: GameState, entry: Omit<LogEntry, "id" | "at">): void {
  (state.log as LogEntry[]).push({ ...entry, id: uid("log"), at: new Date().toISOString() });
}

export function getLegalActions(state: GameState, playerId: PlayerId): GameAction[] {
  if (state.phase !== "playing" || state.turn?.activePlayerId !== playerId) return [];
  
  const extras = state.extras[BIG_TWO_EXTRAS_KEY] as BigTwoExtras | undefined;
  if (!extras) return [];

  const hand = state.hands[playerId]?.cards || [];
  const actions: GameAction[] = [];

  // If player is the lead (table is clear or they won the last round)
  if (extras.lastPlayedHand === null || extras.leadPlayerId === playerId) {
    // Can play any valid combination
    // For Batch 7, we generate Singles, Pairs, Threes. (5-card generation is complex, added as TODO for AI/Human UI)
    for (const card of hand) {
      actions.push({ type: "play", playerId, payload: { cardIds: [card.id] } });
    }
    // Pairs
    for (let i = 0; i < hand.length; i++) {
      for (let j = i + 1; j < hand.length; j++) {
        if (hand[i]!.rank === hand[j]!.rank) {
          actions.push({ type: "play", playerId, payload: { cardIds: [hand[i]!.id, hand[j]!.id] } });
        }
      }
    }
    // Threes
    for (let i = 0; i < hand.length; i++) {
      for (let j = i + 1; j < hand.length; j++) {
        for (let k = j + 1; k < hand.length; k++) {
          if (hand[i]!.rank === hand[j]!.rank && hand[j]!.rank === hand[k]!.rank) {
            actions.push({ type: "play", playerId, payload: { cardIds: [hand[i]!.id, hand[j]!.id, hand[k]!.id] } });
          }
        }
      }
    }
    
    // First turn restriction: MUST include Diamond 3
    if (extras.isFirstTurn) {
      return actions.filter((a) => {
        if (!isPlayAction(a)) return false;
        const cards = a.payload.cardIds.map((id) => hand.find((c) => c.id === id)!);
        return cards.some(isDiamond3);
      });
    }
    return actions;
  }

  // If following: must play same type and higher strength, OR pass.
  const target = extras.lastPlayedHand;
  
  // Generate valid plays that beat the target
  for (const card of hand) {
    const evalHand = evaluateHand([card]);
    if (evalHand && evalHand.type === target.type && isStronger(evalHand, target)) {
      actions.push({ type: "play", playerId, payload: { cardIds: [card.id] } });
    }
  }
  
  if (target.type === "pair") {
    for (let i = 0; i < hand.length; i++) {
      for (let j = i + 1; j < hand.length; j++) {
        if (hand[i]!.rank === hand[j]!.rank) {
          const evalHand = evaluateHand([hand[i]!, hand[j]!]);
          if (evalHand && isStronger(evalHand, target)) {
            actions.push({ type: "play", playerId, payload: { cardIds: [hand[i]!.id, hand[j]!.id] } });
          }
        }
      }
    }
  }

  if (target.type === "three") {
    for (let i = 0; i < hand.length; i++) {
      for (let j = i + 1; j < hand.length; j++) {
        for (let k = j + 1; k < hand.length; k++) {
          if (hand[i]!.rank === hand[j]!.rank && hand[j]!.rank === hand[k]!.rank) {
            const evalHand = evaluateHand([hand[i]!, hand[j]!, hand[k]!]);
            if (evalHand && isStronger(evalHand, target)) {
              actions.push({ type: "play", playerId, payload: { cardIds: [hand[i]!.id, hand[j]!.id, hand[k]!.id] } });
            }
          }
        }
      }
    }
  }

  // Pass is always an option when following (unless it's the first turn, but first turn is handled above as Lead)
  actions.push({ type: "pass", playerId });

  return actions;
}

function applyAction(state: GameState, action: GameAction): ActionResult {
  const extras = state.extras[BIG_TWO_EXTRAS_KEY] as BigTwoExtras;
  const playerId = action.playerId;

  if (isPassAction(action)) {
    if (extras.leadPlayerId === playerId || extras.lastPlayedHand === null) {
      return { ok: false, error: "Cannot pass when you have the lead." };
    }
    extras.passCount++;
    pushLog(state, { turnNumber: state.turn!.turnNumber, playerId, level: "action", message: "Passed." });

    // If everyone else passed, the last player gets the lead.
    const activeSeats = state.seats.filter((s) => !s.eliminated);
    if (extras.passCount >= activeSeats.length - 1) {
      extras.lastPlayedHand = null;
      extras.passCount = 0;
      // Lead remains with the last player who played
      state.turn!.activePlayerId = extras.leadPlayerId;
      state.turn!.legalActions = getLegalActions(state, extras.leadPlayerId);
      pushLog(state, { turnNumber: state.turn!.turnNumber, playerId: "system", level: "system", message: `Round cleared. ${state.seats.find(s=>s.id===extras.leadPlayerId)?.name} has the lead.` });
      return { ok: true, events: ["round-cleared"] };
    }

    // Advance turn
    advanceTurn(state);
    return { ok: true };
  }

  if (isPlayAction(action)) {
    const hand = state.hands[playerId]!;
    const playedCards = action.payload.cardIds.map((id) => hand.cards.find((c) => c.id === id)!);
    const evalHand = evaluateHand(playedCards);

    if (!evalHand) return { ok: false, error: "Invalid hand combination." };

    if (extras.isFirstTurn && !playedCards.some(isDiamond3)) {
      return { ok: false, error: "First turn must include the 3 of Diamonds." };
    }

    if (extras.lastPlayedHand && extras.leadPlayerId !== playerId) {
      if (evalHand.type !== extras.lastPlayedHand.type) return { ok: false, error: "Must play the same hand type." };
      if (!isStronger(evalHand, extras.lastPlayedHand)) return { ok: false, error: "Hand must be stronger than the last played hand." };
    }

    // Apply play
    removeFromHand(hand, action.payload.cardIds);
    sortBigTwoHand(hand.cards);

    // Move to played pile (for UI)
    state.piles["played"] = playedCards;

    extras.lastPlayedHand = evalHand;
    extras.lastPlayerId = playerId;
    extras.leadPlayerId = playerId;
    extras.passCount = 0;
    extras.isFirstTurn = false;

    pushLog(state, { turnNumber: state.turn!.turnNumber, playerId, level: "action", message: `Played ${evalHand.type} (${playedCards.length} cards).` });

    // Check win
    if (hand.cards.length === 0) {
      const seat = state.seats.find((s) => s.id === playerId)!;
      seat.eliminated = true; // In Big Two, "eliminated" means "finished/won"
      state.phase = "finished";
      state.winners = [playerId];
      state.endedAt = new Date().toISOString();
      pushLog(state, { turnNumber: state.turn!.turnNumber, playerId: "system", level: "system", message: `${seat.name} wins!` });
      return { ok: true, events: ["game-over"] };
    }

    advanceTurn(state);
    return { ok: true, events: ["cards-played"] };
  }

  return { ok: false, error: "Unknown action" };
}

function advanceTurn(state: GameState) {
  const nextSeat = getNextActiveSeat(state.seats, state.turn!.activePlayerId);
  state.turn!.turnNumber++;
  state.turn!.activePlayerId = nextSeat.id;
  state.turn!.legalActions = getLegalActions(state, nextSeat.id);
}

function checkGameOver(state: GameState): GameOverResult | null {
  if (state.phase === "finished") {
    return {
      winners: state.winners,
      losers: state.seats.filter((s) => !s.eliminated).map((s) => s.id),
      reason: "Player emptied hand.",
    };
  }
  return null;
}

export const BigTwoMode: GameMode = {
  id: "big-two",
  name: "Big Two",
  description: "Climb the ranks. First to empty wins.",
  minPlayers: 2,
  maxPlayers: 4,

  setup(ctx) {
    const deck = buildStandardDeck(); // 52 cards, no jokers
    shuffleDeck(deck, ctx.random);

    const seats = buildSeats(ctx.players);
    const hands = Object.fromEntries(seats.map((s) => [s.id, makeHand(s.id)]));

    // Deal 13 cards each
    for (let i = 0; i < 13; i++) {
      for (const seat of seats) {
        addToHand(hands[seat.id], drawCards(deck, 1));
      }
    }

    // Sort hands
    for (const seat of seats) {
      sortBigTwoHand(hands[seat.id].cards);
    }

    // Find who has Diamond 3
    let leadPlayerId = seats[0]!.id;
    for (const seat of seats) {
      if (hands[seat.id].cards.some(isDiamond3)) {
        leadPlayerId = seat.id;
        break;
      }
    }

    const extras: BigTwoExtras = {
      lastPlayedHand: null,
      lastPlayerId: null,
      passCount: 0,
      leadPlayerId,
      isFirstTurn: true,
    };

    const state: GameState = {
      modeId: "big-two",
      sessionId: ctx.sessionId,
      phase: "setup",
      seats,
      hands,
      piles: { played: [] },
      turn: {
        activePlayerId: leadPlayerId,
        turnNumber: 1,
        legalActions: [],
        aiThinking: false,
      },
      log: [],
      extras: { [BIG_TWO_EXTRAS_KEY]: extras },
      startedAt: null,
      endedAt: null,
      winners: [],
    };

    state.turn.legalActions = getLegalActions(state, leadPlayerId);
    return state;
  },

  getLegalActions,
  applyAction,
  checkGameOver,
};