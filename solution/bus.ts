export type BotEvent = { type: string; channel: string; user: string; data: Record<string, string | number> };
export type Handler = (event: BotEvent) => void;
export type Bus = {
  publish: (event: BotEvent) => void;
  subscribe: (type: string, handler: Handler) => () => void;
};

const MAX_CHAIN = 100;

export function createBus({
  onError = (error: unknown) => console.error(error),
}: { onError?: (error: unknown, event: BotEvent) => void } = {}): Bus {
  // Lists are replaced, never changed in place, so a delivery in progress keeps the list it started with.
  const handlers = new Map<string, Handler[]>();
  const queue: BotEvent[] = [];
  let draining = false;

  function deliver(event: BotEvent) {
    for (const handler of handlers.get(event.type) ?? []) {
      try {
        handler(event);
      } catch (error) {
        onError(error, event);
      }
    }
  }

  return {
    // A publish made by a handler only queues: no recursion, and events arrive in order.
    publish(event) {
      queue.push(event);
      if (draining) return;
      draining = true;
      try {
        let delivered = 0;
        for (let next = queue.shift(); next; next = queue.shift()) {
          if (++delivered > MAX_CHAIN) {
            queue.length = 0;
            onError(new Error(`event chain cut after ${MAX_CHAIN} events`), next);
            return;
          }
          deliver(next);
        }
      } finally {
        draining = false;
      }
    },
    subscribe(type, handler) {
      // A wrapper gives every subscription its own identity, even for the same function twice.
      const own: Handler = (event) => handler(event);
      handlers.set(type, [...(handlers.get(type) ?? []), own]);
      return () => handlers.set(type, (handlers.get(type) ?? []).filter((other) => other !== own));
    },
  };
}
