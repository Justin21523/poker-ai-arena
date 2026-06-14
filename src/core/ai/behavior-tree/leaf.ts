import type { GameAction } from "@/types/game";
import { BTNode } from "./node";
import type { BTContext, BTStatus } from "./types";

export interface BTActionResult {
  status: BTStatus;
  action?: GameAction;
  reason?: string;
}

/** Executes a specific game action or logic. */
export class Action extends BTNode {
  constructor(
    name: string,
    private execute: (ctx: BTContext) => BTActionResult,
  ) {
    super(name);
  }

  tick(ctx: BTContext): BTStatus {
    const result = this.execute(ctx);
    
    if (result.action) {
      ctx.bb.set("decision_action", result.action);
    }
    if (result.reason) {
      ctx.bb.set("decision_reason", result.reason);
    }

    this.record(ctx, result.status, result.reason);
    return result.status;
  }
}