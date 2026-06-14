import type { AIPlayer } from "@/types/ai";
import { RandomOldMaidAI } from "./randomAI";
import { BasicRuleOldMaidAI } from "@/core/ai/players/basicRuleAI";
import { BehaviorTreeAI } from "@/core/ai/players/behaviorTreeAI";
import { 
  Selector, Sequence, Condition, Action, type BTContext 
} from "@/core/ai/behavior-tree";

// Re-export Random AI for backwards compatibility
export { RandomOldMaidAI } from "./randomAI";

/** Factory to create Old Maid AI instances based on type. */
export function createOldMaidAI(id: string, type: "random" | "basic" | "bt", name?: string): AIPlayer {
  switch (type) {
    case "random":
      return new RandomOldMaidAI(id, name ?? "Random Bot");
    case "basic":
      return new BasicRuleOldMaidAI(id, name ?? "Rule Bot");
    case "bt":
      return new BehaviorTreeAI(id, name ?? "Deep Thought", buildOldMaidBT(), "hard");
    default:
      return new RandomOldMaidAI(id, name ?? "Random Bot");
  }
}

/**
 * Builds the Behavior Tree for Old Maid.
 * Logic:
 * 1. If offerer has 1 card -> Draw it (Forced).
 * 2. If offerer has 2-3 cards -> Pick random, avoid index 0.
 * 3. Fallback -> Pick a "safe zone" index (avoid edges and center).
 */
function buildOldMaidBT() {
  return new Selector("Root", [
    // Branch 1: Forced Draw
    new Sequence("Forced Draw", [
      new Condition("Offerer has 1 card", (ctx: BTContext) => {
        return ctx.ai.legalActions.length === 1;
      }),
      new Action("Draw the only card", () => ({
        status: "success",
        action: undefined, // Will be filled by the wrapper logic below
        reason: "Only 1 card available.",
      })),
    ]),

    // Branch 2: Small Hand Heuristic
    new Sequence("Small Hand", [
      new Condition("Offerer has 2-3 cards", (ctx: BTContext) => {
        const len = ctx.ai.legalActions.length;
        return len >= 2 && len <= 3;
      }),
      new Action("Avoid edge index 0", (ctx: BTContext) => {
        const actions = ctx.ai.legalActions;
        const idx = actions.length === 2 ? 1 : Math.floor(ctx.ai.random() * actions.length);
        return {
          status: "success",
          action: actions[idx],
          reason: `Small hand. Picked index ${idx}.`,
        };
      }),
    ]),

    // Branch 3: Large Hand Safe Zone
    new Action("Large Hand Safe Zone", (ctx: BTContext) => {
      const actions = ctx.ai.legalActions;
      const len = actions.length;
      const center = Math.floor(len / 2);
      const safeZones = [];
      for (let i = 1; i < len - 1; i++) {
        if (i !== center) safeZones.push(i);
      }
      const pick = safeZones[Math.floor(ctx.ai.random() * safeZones.length)] ?? 0;
      return {
        status: "success",
        action: actions[pick],
        reason: `Large hand (${len}). Picked safe zone index ${pick}.`,
      };
    }),
  ]);
}