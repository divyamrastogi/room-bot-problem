export type BotEvent = { type: string; channel: string; user: string; data: Record<string, string | number> };
export type Handler = (event: BotEvent) => void;
export type Bus = {
  publish: (event: BotEvent) => void;
  subscribe: (type: string, handler: Handler) => () => void;
};

// Stage 3
export function createBus(_options: { onError?: (error: unknown, event: BotEvent) => void } = {}): Bus {
  throw new Error('not implemented');
}
