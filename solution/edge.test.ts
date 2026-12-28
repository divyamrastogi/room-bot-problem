import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBot } from './bot.ts';
import { createBus, type BotEvent } from './bus.ts';

const DAY = 86_400_000;
const NOW = Date.UTC(2027, 0, 4, 9, 0);
const say = (bot: ReturnType<typeof createBot>, user: string, text: string, at = NOW) =>
  bot.receive({ channel: 'general', user, text, at }).map((reply) => reply.text);
const event = (type: string): BotEvent => ({ type, channel: 'general', user: 'ana', data: {} });

test('only whole positive amounts of coffee', () => {
  const bot = createBot();
  for (const amount of ['-3', '0', '1.5', 'lots']) {
    assert.deepEqual(say(bot, 'ana', `/coffee @bo ${amount}`), ['Usage: /coffee @user [n]']);
  }
  assert.deepEqual(say(bot, 'ana', '/coffee @bo'), ['ana gave bo 1 coffee (total 1)']);
});

test('a user name that is also an object property', () => {
  assert.deepEqual(say(createBot(), 'ana', '/coffee @constructor'), ['ana gave constructor 1 coffee (total 1)']);
});

test('a refused huddle books nobody', () => {
  const bot = createBot();
  say(bot, 'bo', '/huddle 14:00 @cy');
  assert.deepEqual(say(bot, 'ana', '/huddle 14:00 @bo'), ['bo is busy at 14:00']);
  assert.deepEqual(say(bot, 'ana', '/huddle 14:00 @dee'), ['Huddle at 14:00: ana, dee']);
});

test('mentioning bob is not mentioning bo', () => {
  const bot = createBot();
  say(bot, 'bo', '/brb');
  assert.deepEqual(say(bot, 'ana', 'hi @bob'), []);
});

test('the limit resets on the same date next month', () => {
  const bot = createBot();
  say(bot, 'ana', '/coffee @bo 5');
  assert.deepEqual(say(bot, 'ana', '/coffee @bo', NOW + 31 * DAY), ['ana gave bo 1 coffee (total 6)']);
});

test('a failing handler does not stop the others', () => {
  const errors: unknown[] = [];
  const bus = createBus({ onError: (error) => errors.push(error) });
  let reached = false;
  bus.subscribe('a', () => {
    throw new Error('no');
  });
  bus.subscribe('a', () => (reached = true));
  bus.publish(event('a'));
  assert.equal(reached, true);
  assert.equal(errors.length, 1);
});

test('unsubscribing during a delivery counts from the next event', () => {
  const bus = createBus();
  const log: string[] = [];
  let stop = () => {};
  bus.subscribe('a', () => stop());
  stop = bus.subscribe('a', () => log.push('second'));
  bus.publish(event('a'));
  bus.publish(event('a'));
  assert.deepEqual(log, ['second']);
});

test('an endless chain is cut at 100', () => {
  const errors: unknown[] = [];
  const bus = createBus({ onError: (error) => errors.push(error) });
  let seen = 0;
  bus.subscribe('a', () => {
    seen++;
    bus.publish(event('a'));
  });
  bus.publish(event('a'));
  assert.equal(seen, 100);
  assert.equal(errors.length, 1);
  bus.publish(event('a'));
  assert.equal(seen, 200);
});
