import type { AIContext, AIDecision, AIDifficulty, AIPlayer, AIPersonality } from "@/types/ai";
import type { GameAction } from "@/types/game";

export class RandomOldMaidAI implements AIPlayer {
  readonly id: string;
  readonly name: string;
  readonly personality: AIPersonality = "random";
  readonly difficulty: AIDifficulty = "easy";

  constructor(id: string, name = "Random Bot") {
    this.id = id;
    this.name = name;
  }

  async decide(ctx: AIContext): Promise<AIDecision> {
    const actions = ctx.legalActions;
    if (actions.length === 0) throw new Error("No legal actions");
    const idx = Math.floor(ctx.random() * actions.length);
    const action: GameAction = actions[idx]!;
    return {
      action,
      reason: `Uniform random pick (index ${idx})`,
      trace: [{ node: "RandomPick", status: "success", note: `idx ${idx}` }],
      thinkMs: 200,
    };
  }
}