import type { AIContext } from "@/types/ai";

export type BTStatus = "success" | "failure" | "running";

export interface BTTraceEntry {
  node: string;
  status: BTStatus;
  note?: string;
}

/**
 * Blackboard is a shared memory space for BT nodes during a single tick.
 * For persistent memory across turns, nodes should read/write to `ctx.aiContext.memory`.
 */
export class Blackboard {
  private data = new Map<string, unknown>();

  get<T>(key: string): T | undefined {
    return this.data.get(key) as T | undefined;
  }

  set<T>(key: string, value: T): void {
    this.data.set(key, value);
  }

  has(key: string): boolean {
    return this.data.has(key);
  }

  clear(): void {
    this.data.clear();
  }
}

export interface BTContext {
  ai: AIContext;
  bb: Blackboard;
  trace: BTTraceEntry[];
}