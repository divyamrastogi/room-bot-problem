import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBot } from './bot.ts';

const DAY = 86_400_000;
const NOW = Date.UTC(2027, 0, 4, 9, 0);
const say = (bot: ReturnType<typeof createBot>, user: string, text: string, at = NOW) =>
  bot.receive({ channel: 'general', user, text, at }).map((reply) => reply.text);

test('away, mentioned, and back', () => {
  const bot = createBot();
  assert.deepEqual(say(bot, 'ana', '/brb lunch break'), ['ana is away: lunch break']);
  assert.deepEqual(say(bot, 'bo', 'are you there @ana?'), ['ana is away: lunch break']);
  assert.deepEqual(say(bot, 'ana', 'back now'), ['ana is back']);
  assert.deepEqual(say(bot, 'ana', '/back'), ['You are not away']);
});

test('coffee adds up', () => {
  const bot = createBot();
  say(bot, 'cleo', '/coffee @dev');
  assert.deepEqual(say(bot, 'cleo', '/COFFEE @dev 2'), ['cleo gave dev 2 coffee (total 3)']);
});

test('a huddle is booked, and the same slot is refused', () => {
  const bot = createBot();
  assert.deepEqual(say(bot, 'eli', '/huddle 10:00 @fay'), ['Huddle at 10:00: eli, fay']);
  assert.deepEqual(say(bot, 'gus', '/huddle 10:00 @fay'), ['fay is busy at 10:00']);
});

test('help and unknown commands', () => {
  const bot = createBot();
  const [help] = say(bot, 'hal', '/help');
  for (const name of ['/brb', '/back', '/coffee', '/huddle', '/help']) assert.ok(help?.includes(name));
  assert.deepEqual(say(bot, 'hal', '/dance'), ['Unknown command. Try /help']);
});

test('extra spaces do not matter', () => {
  const bot = createBot();
  assert.deepEqual(say(bot, 'ivy', '/coffee   @jon   2'), ['ivy gave jon 2 coffee (total 2)']);
});

test('nobody gives more than 5 a day', () => {
  const bot = createBot();
  assert.deepEqual(say(bot, 'kim', '/coffee @lou 6'), ['Only 5 left today']);
  say(bot, 'kim', '/coffee @lou 4');
  assert.deepEqual(say(bot, 'kim', '/coffee @lou 2'), ['Only 1 left today']);
  assert.deepEqual(say(bot, 'kim', '/coffee @lou 2', NOW + DAY), ['kim gave lou 2 coffee (total 6)']);
});

test('no coffee for yourself', () => {
  const bot = createBot();
  assert.deepEqual(say(bot, 'mia', '/coffee @mia'), ['You cannot give coffee to yourself']);
});

test('overlapping huddles are refused', () => {
  const bot = createBot();
  say(bot, 'ned', '/huddle 14:00 @oz');
  assert.deepEqual(say(bot, 'pam', '/huddle 14:15 @oz'), ['oz is busy at 14:15']);
  assert.deepEqual(say(bot, 'quin', '/huddle 14:30 @oz'), ['Huddle at 14:30: quin, oz']);
});

test('two bots do not share anything', () => {
  say(createBot(), 'rae', '/brb');
  assert.deepEqual(say(createBot(), 'rae', '/back'), ['You are not away']);
});
