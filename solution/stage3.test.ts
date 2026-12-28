import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBot } from './bot.ts';
import { createBus, type BotEvent } from './bus.ts';

const event = (type: string): BotEvent => ({ type, channel: 'general', user: 'ana', data: {} });

test('subscribers hear about coffee, and only when it was given', () => {
  const bus = createBus();
  const seen: BotEvent[] = [];
  bus.subscribe('coffee.given', (e) => seen.push(e));
  const bot = createBot({ bus });
  bot.receive({ channel: 'kitchen', user: 'ana', text: '/coffee @ana', at: 0 });
  bot.receive({ channel: 'kitchen', user: 'ana', text: '/coffee @bo 2', at: 0 });
  assert.deepEqual(seen, [{ type: 'coffee.given', channel: 'kitchen', user: 'ana', data: { to: 'bo', n: 2, total: 2 } }]);
});

test('an event published by a handler waits its turn', () => {
  const bus = createBus();
  const log: string[] = [];
  bus.subscribe('a', () => {
    log.push('a1');
    bus.publish(event('b'));
  });
  bus.subscribe('a', () => log.push('a2'));
  bus.subscribe('b', () => log.push('b'));
  bus.publish(event('a'));
  assert.deepEqual(log, ['a1', 'a2', 'b']);
});
