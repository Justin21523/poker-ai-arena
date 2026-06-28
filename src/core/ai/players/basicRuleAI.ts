import type { AIContext, AIDecision, AIDifficulty, AIPlayer, AIPersonality } from "@/types/ai";
import type { GameAction } from "@/types/game";
import { logger } from "@/utils/logger";

/**
 * A heuristic-based AI for Old Maid.
 * Strategy: Humans tend to hide the "Old Maid" card at the extreme edges 
 * (index 0 or last) or dead center. This AI avoids those "danger zones".
 */
export class BasicRuleOldMaidAI implements AIPlayer {
  readonly id: string;
  readonly name: string;
  readonly personality: AIPersonality = "basic";
  readonly difficulty: AIDifficulty = "normal";

  constructor(id: string, name = "Rule Bot") {
    this.id = id;
    this.name = name;
  }

  async decide(ctx: AIContext): Promise<AIDecision> {
    const actions = ctx.legalActions;
    if (actions.length === 0) throw new Error("No legal actions");

    const handSize = actions.length;
    let targetIndex: number;
    let reason: string;

    if (handSize === 1) {
      targetIndex = 0;
      reason = "Only 1 card left, forced draw.";
    } else if (handSize <= 3) {
      // Small hand: high risk, just pick randomly but avoid index 0 if possible
      targetIndex = handSize === 2 ? 1 : Math.floor(ctx.random() * handSize);
      reason = `Small hand (${handSize}), avoiding edge index 0.`;
    } else {
      // Large hand: avoid edges (0, last) and exact center.
      const center = Math.floor(handSize / 2);
      const safeZones = [];
      for (let i = 1; i < handSize - 1; i++) {
        if (i !== center) safeZones.push(i);
      }
      
      const pick = safeZones[Math.floor(ctx.random() * safeZones.length)];
      targetIndex = pick ?? 0;
      reason = `Large hand (${handSize}). Avoided edges and center. Picked safe zone index ${targetIndex}.`;
    }

    const action: GameAction = actions[targetIndex]!;
    logger.debug(`[BasicRuleAI] ${reason}`);

    return {
      action,
      reason,
      trace: [{ node: "HeuristicEval", status: "success", note: reason }],
      thinkMs: 400,
    };
  }
}
