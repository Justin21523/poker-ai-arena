import { BTNode } from "./node";
import type { BTContext, BTStatus } from "./types";

/** Inverts the result of its child (Success <-> Failure). Running remains Running. */
export class Inverter extends BTNode {
  constructor(name: string, public child: BTNode) {
    super(name);
  }

  tick(ctx: BTContext): BTStatus {
    const status = this.child.tick(ctx);
    if (status === "success") {
      this.record(ctx, "failure", "Inverted success");
      return "failure";
    }
    if (status === "failure") {
      this.record(ctx, "success", "Inverted failure");
      return "success";
    }
    this.record(ctx, "running");
    return "running";
  }
}

/** Evaluates a predicate. Returns Success if true, Failure if false. */
export class Condition extends BTNode {
  constructor(
    name: string,
    private predicate: (ctx: BTContext) => boolean,
  ) {
    super(name);
  }

  tick(ctx: BTContext): BTStatus {
    const result = this.predicate(ctx);
    const status: BTStatus = result ? "success" : "failure";
    this.record(ctx, status, result ? "Condition met" : "Condition not met");
    return status;
  }
}