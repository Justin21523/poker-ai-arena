/**
 * A minimal, typed event emitter used by the GameEngine.
 * Framework-agnostic: no Phaser/React dependency.
 */
type EventHandler<T> = (data: T) => void;

export class TypedEventEmitter<Events extends Record<string, unknown>> {
  private handlers = new Map<keyof Events, Set<EventHandler<unknown>>>();

  on<E extends keyof Events>(event: E, handler: EventHandler<Events[E]>): void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as EventHandler<unknown>);
  }

  off<E extends keyof Events>(event: E, handler: EventHandler<Events[E]>): void {
    this.handlers.get(event)?.delete(handler as EventHandler<unknown>);
  }

  emit<E extends keyof Events>(event: E, data: Events[E]): void {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const h of set) {
      try {
        h(data);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error(`[EventEmitter] handler for "${String(event)}" threw:`, err);
      }
    }
  }

  removeAll(): void {
    this.handlers.clear();
  }
}

export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));