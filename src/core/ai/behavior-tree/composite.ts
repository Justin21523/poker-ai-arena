import { BTNode } from "./node";
import type { BTContext, BTStatus } from "./types";

/** Runs children in order. Fails on first failure. Succeeds if all succeed. */
export class Sequence extends BTNode {
  constructor(name: string, public children: BTNode[]) {
    super(name);
  }

  tick(ctx: BTContext): BTStatus {
    for (const child of this.children) {
      const status = child.tick(ctx);
      if (status !== "success") {
        this.record(ctx, status, `Child "${child.name}" returned ${status}`);
        return status;
      }
    }
    this.record(ctx, "success");
    return "success";
  }
}

/** Runs children in order. Succeeds on first success. Fails if all fail. */
export class Selector extends BTNode {
  constructor(name: string, public children: BTNode[]) {
    super(name);
  }

  tick(ctx: BTContext): BTStatus {
    for (const child of this.children) {
      const status = child.tick(ctx);
      if (status !== "failure") {
        this.record(ctx, status, `Child "${child.name}" returned ${status}`);
        return status;
      }
    }
    this.record(ctx, "failure", "All children failed");
    return "failure";
  }
}