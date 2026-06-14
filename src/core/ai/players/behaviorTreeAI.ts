import type { AIContext, AIDecision, AIDifficulty, AIPlayer, AIPersonality } from "@/types/ai";
import type { GameAction } from "@/types/game";
import { Blackboard, type BTContext, type BTNode } from "@/core/ai/behavior-tree";

/**
 * Wraps a Behavior Tree to act as an AIPlayer.
 * The tree is built externally (game-specific) and injected here.
 */
export class BehaviorTreeAI implements AIPlayer {
  readonly id: string;
  readonly name: string;
  readonly personality: AIPersonality = "behavior-tree";
  readonly difficulty: AIDifficulty;

  constructor(
    id: string,
    name: string,
    private root: BTNode,
    difficulty: AIDifficulty = "hard",
  ) {
    this.id = id;
    this.name = name;
    this.difficulty = difficulty;
  }

  async decide(ctx: AIContext): Promise<AIDecision> {
    const bb = new Blackboard();
    const btCtx: BTContext = {
      ai: ctx,
      bb,
      trace: [],
    };

    const status = this.root.tick(btCtx);

    if (status === "failure" || !bb.has("decision_action")) {
      // Fallback if BT fails to produce an action
      const fallbackAction = ctx.legalActions[0];
      if (!fallbackAction) throw new Error("BT failed and no legal actions exist");
      
      return {
        action: fallbackAction,
        reason: "BT failed, fallback to first legal action.",
        trace: btCtx.trace,
        thinkMs: 300,
      };
    }

    return {
      action: bb.get<GameAction>("decision_action")!,
      reason: bb.get<string>("decision_reason") ?? "BT success",
      trace: btCtx.trace,
      thinkMs: 500,
    };
  }
}