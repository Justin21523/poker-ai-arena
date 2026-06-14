import type { BTContext, BTStatus, BTTraceEntry } from "./types";

export abstract class BTNode {
  constructor(public readonly name: string) {}

  abstract tick(ctx: BTContext): BTStatus;

  protected record(ctx: BTContext, status: BTStatus, note?: string): void {
    const entry: BTTraceEntry = { node: this.name, status };
    if (note) entry.note = note;
    ctx.trace.push(entry);
  }
}