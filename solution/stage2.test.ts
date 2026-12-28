import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBot } from './bot.ts';

const say = (bot: ReturnType<typeof createBot>, text: string) =>
  bot.receive({ channel: 'general', user: 'ana', text, at: 0 }).map((reply) => reply.text);

const ping = { name: 'ping', help: 'check the bot', run: ({ args }: { args: string[] }) => ['pong', ...args].join(' ') };

test('a registered command runs and shows in help', () => {
  const bot = createBot();
  bot.register(ping);
  assert.deepEqual(say(bot, '/Ping  a   b'), ['pong a b']);
  assert.ok(say(bot, '/help')[0]?.includes('/ping - check the bot'));
});

test('a taken name throws', () => {
  const bot = createBot();
  bot.register(ping);
  assert.throws(() => bot.register(ping));
  assert.throws(() => bot.register({ ...ping, name: 'Coffee' }));
});

test('a command that throws does not take the bot down', () => {
  const bot = createBot();
  bot.register({
    name: 'boom',
    help: 'fails',
    run: () => {
      throw new Error('no');
    },
  });
  assert.deepEqual(say(bot, '/boom'), ['Something went wrong with /boom']);
  assert.deepEqual(say(bot, '/back'), ['You are not away']);
});
