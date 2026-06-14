import type { AIContext, AIDecision, AIDifficulty, AIPlayer, AIPersonality } from "@/types/ai";
import type { GameAction } from "@/types/game";
import { evaluateHand } from "./evaluator";
import { getBigTwoExtras } from "./state";
import { isPlayAction, isPassAction, type BigTwoPlayAction } from "./rules";
import { BehaviorTreeAI } from "@/core/ai/players/behaviorTreeAI";
import { Selector, Sequence, Condition, Action, type BTContext } from "@/core/ai/behavior-tree";

export type BigTwoAIType = "random" | "basic" | "bt";

export function createBigTwoAI(id: string, type: BigTwoAIType, name?: string): AIPlayer {
  if (type === "basic") return new BasicBigTwoAI(id, name ?? "Strategic Bot");
  if (type === "bt") return new BehaviorTreeAI(id, name ?? "Deep Thought", buildBigTwoBT(), "hard");
  return new RandomBigTwoAI(id, name ?? "RNG Bot");
}

export class RandomBigTwoAI implements AIPlayer {
  readonly id: string;
  readonly name: string;
  readonly personality: AIPersonality = "random";
  readonly difficulty: AIDifficulty = "easy";

  constructor(id: string, name = "RNG Big Two") {
    this.id = id;
    this.name = name;
  }

  async decide(ctx: AIContext): Promise<AIDecision> {
    const actions = ctx.legalActions;
    const plays = actions.filter(isPlayAction);
    const passes = actions.filter(isPassAction);

    let action: GameAction;
    if (plays.length > 0 && (passes.length === 0 || ctx.random() > 0.3)) {
      action = plays[Math.floor(ctx.random() * plays.length)]!;
    } else if (passes.length > 0) {
      action = passes[0]!;
    } else {
      action = actions[0]!;
    }

    return { action, reason: `Random choice.`, thinkMs: 300 };
  }
}

export class BasicBigTwoAI implements AIPlayer {
  readonly id: string;
  readonly name: string;
  readonly personality: AIPersonality = "basic";
  readonly difficulty: AIDifficulty = "normal";

  constructor(id: string, name = "Strategic Bot") {
    this.id = id;
    this.name = name;
  }

  async decide(ctx: AIContext): Promise<AIDecision> {
    const actions = ctx.legalActions;
    const plays = actions.filter(isPlayAction) as BigTwoPlayAction[];
    const passes = actions.filter(isPassAction);

    if (plays.length === 0) {
      return { action: passes[0]!, reason: "No valid plays, forced pass.", thinkMs: 400 };
    }

    const state = ctx.state;
    const extras = getBigTwoExtras(state.extras)!;
    const isLead = extras.lastPlayedHand === null || extras.leadPlayerId === ctx.selfId;
    const handSize = state.hands[ctx.selfId].cards.length;

    const evaluatedPlays = plays.map((a) => {
      const cards = a.payload.cardIds.map((id) => state.hands[ctx.selfId].cards.find((c) => c.id === id)!);
      return { action: a, eval: evaluateHand(cards)! };
    });

    if (isLead) {
      const typePriority: Record<string, number> = {
        single: 0, pair: 1, three: 2, straight: 3, flush: 4, 
        full_house: 5, four_of_a_kind: 6, straight_flush: 7
      };
      
      evaluatedPlays.sort((a, b) => {
        const pA = typePriority[a.eval.type] ?? 99;
        const pB = typePriority[b.eval.type] ?? 99;
        if (pA !== pB) return pA - pB;
        return a.eval.strength - b.eval.strength;
      });

      let chosen = evaluatedPlays[0]!;
      if (handSize > 3) {
        const nonTwoPlay = evaluatedPlays.find((p) => !p.eval.cards.some((c) => c.rank === 2));
        if (nonTwoPlay) chosen = nonTwoPlay;
      }

      return { action: chosen.action, reason: `Leading with weakest ${chosen.eval.type}.`, thinkMs: 400 };
    } 
    
    const target = extras.lastPlayedHand!;
    evaluatedPlays.sort((a, b) => a.eval.strength - b.eval.strength);
    const weakest = evaluatedPlays[0]!;

    const targetIsWeak = target.strength < 20; 
    const usesBomb = weakest.eval.type === "four_of_a_kind" || weakest.eval.type === "straight_flush";
    const usesTwo = weakest.eval.cards.some((c) => c.rank === 2);

    if (passes.length > 0 && targetIsWeak && (usesBomb || usesTwo)) {
      return { action: passes[0]!, reason: `Target is weak, saving ${usesBomb ? "bomb" : "2"}.`, thinkMs: 400 };
    }

    return { action: weakest.action, reason: `Following with weakest valid ${weakest.eval.type}.`, thinkMs: 400 };
  }
}

// ---------------------------------------------------------------------------
// Behavior Tree AI for Big Two
// ---------------------------------------------------------------------------

const TYPE_PRIORITY: Record<string, number> = {
  single: 0, pair: 1, three: 2, straight: 3, flush: 4,
  full_house: 5, four_of_a_kind: 6, straight_flush: 7,
};

function evalPlays(ctx: BTContext) {
  const plays = ctx.ai.legalActions.filter(isPlayAction) as BigTwoPlayAction[];
  return plays.map((a) => {
    const cards = a.payload.cardIds.map(
      (id) => ctx.ai.state.hands[ctx.ai.selfId]!.cards.find((c) => c.id === id)!,
    );
    return { action: a as GameAction, eval: evaluateHand(cards)! };
  });
}

function buildBigTwoBT() {
  return new Selector("Root", [

    // ── Branch 1: Forced pass — no play actions available ──────────────────
    new Sequence("Forced Pass", [
      new Condition("No plays", (ctx) =>
        ctx.ai.legalActions.filter(isPlayAction).length === 0,
      ),
      new Action("Pass", (ctx) => {
        const pass = ctx.ai.legalActions.find(isPassAction);
        return pass
          ? { status: "success" as const, action: pass, reason: "No plays, forced pass." }
          : { status: "failure" as const };
      }),
    ]),

    // ── Branch 2: Leading ──────────────────────────────────────────────────
    new Sequence("Lead", [
      new Condition("I am lead", (ctx) => {
        const extras = getBigTwoExtras(ctx.ai.state.extras);
        return !extras || extras.lastPlayedHand === null || extras.leadPlayerId === ctx.ai.selfId;
      }),
      new Action("Play weakest safe lead", (ctx) => {
        const handSize = ctx.ai.state.hands[ctx.ai.selfId]?.cards.length ?? 99;
        const evaluated = evalPlays(ctx);

        evaluated.sort((a, b) => {
          const pa = TYPE_PRIORITY[a.eval.type] ?? 99;
          const pb = TYPE_PRIORITY[b.eval.type] ?? 99;
          return pa !== pb ? pa - pb : a.eval.strength - b.eval.strength;
        });

        let chosen = evaluated[0]!;
        // When we have many cards, avoid leading with 2s or bombs
        if (handSize > 4) {
          const conservative = evaluated.find(
            (p) =>
              !p.eval.cards.some((c) => c.rank === 2) &&
              p.eval.type !== "four_of_a_kind" &&
              p.eval.type !== "straight_flush",
          );
          if (conservative) chosen = conservative;
        }

        return {
          status: "success" as const,
          action: chosen.action,
          reason: `Lead ${chosen.eval.type} (str ${chosen.eval.strength}).`,
        };
      }),
    ]),

    // ── Branch 3: Near win — clear cards fast ──────────────────────────────
    new Sequence("Near Win Push", [
      new Condition("≤4 cards left", (ctx) =>
        (ctx.ai.state.hands[ctx.ai.selfId]?.cards.length ?? 99) <= 4,
      ),
      new Condition("Can play", (ctx) =>
        ctx.ai.legalActions.filter(isPlayAction).length > 0,
      ),
      new Action("Play weakest to clear", (ctx) => {
        const evaluated = evalPlays(ctx);
        evaluated.sort((a, b) => a.eval.strength - b.eval.strength);
        const chosen = evaluated[0]!;
        return {
          status: "success" as const,
          action: chosen.action,
          reason: `Near win, clearing with ${chosen.eval.type}.`,
        };
      }),
    ]),

    // ── Branch 4: Strategic follow ─────────────────────────────────────────
    new Sequence("Strategic Follow", [
      new Condition("Can play", (ctx) =>
        ctx.ai.legalActions.filter(isPlayAction).length > 0,
      ),
      new Action("Follow optimally", (ctx) => {
        const extras = getBigTwoExtras(ctx.ai.state.extras)!;
        const passes = ctx.ai.legalActions.filter(isPassAction);
        const target = extras.lastPlayedHand!;

        const evaluated = evalPlays(ctx);
        evaluated.sort((a, b) => a.eval.strength - b.eval.strength);
        const weakest = evaluated[0]!;

        const isBomb =
          weakest.eval.type === "four_of_a_kind" ||
          weakest.eval.type === "straight_flush";
        const uses2 = weakest.eval.cards.some((c) => c.rank === 2);

        // Save bombs and 2s when the target is beatable cheaply
        if (passes.length > 0 && target.strength < 18 && (isBomb || uses2)) {
          return {
            status: "success" as const,
            action: passes[0]!,
            reason: `Target weak (${target.strength}), saving ${isBomb ? "bomb" : "2"}.`,
          };
        }

        return {
          status: "success" as const,
          action: weakest.action,
          reason: `Follow ${weakest.eval.type} (str ${weakest.eval.strength}).`,
        };
      }),
    ]),

    // ── Fallback ───────────────────────────────────────────────────────────
    new Action("Fallback", (ctx) => {
      const action = ctx.ai.legalActions[0];
      return action
        ? { status: "success" as const, action, reason: "Fallback." }
        : { status: "failure" as const };
    }),
  ]);
}