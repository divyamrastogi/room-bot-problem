import type { Bus } from './bus.ts';
import type { Command } from './bot.ts';
import { Calendar, CoffeeLedger, Presence, startOfDay } from './conversation.ts';

const mention = (word = '') => /^@([\w-]+)$/.exec(word)?.[1];

export const brb = (presence: Presence): Command => ({
  name: 'brb',
  help: 'mark yourself away',
  run: ({ user, args }) => {
    presence.leave(user, args.join(' '));
    return presence.describe(user)!;
  },
});

export const back = (presence: Presence): Command => ({
  name: 'back',
  help: 'you are back',
  run: ({ user }) => (presence.comeBack(user) ? `${user} is back` : 'You are not away'),
});

export const coffee = (ledger: CoffeeLedger, bus?: Bus): Command => ({
  name: 'coffee',
  help: 'give someone a coffee',
  run: ({ channel, user, args, at }) => {
    const to = mention(args[0]);
    const amount = args[1] ?? '1';
    const n = Number(amount);
    if (!to || !/^\d+$/.test(amount) || n < 1 || args.length > 2) return 'Usage: /coffee @user [n]';
    if (to === user) return 'You cannot give coffee to yourself';
    const left = ledger.leftToday(user, at);
    if (n > left) return `Only ${left} left today`;
    const total = ledger.give(user, to, n, at);
    bus?.publish({ type: 'coffee.given', channel, user, data: { to, n, total } });
    return `${user} gave ${to} ${n} coffee (total ${total})`;
  },
});

export const huddle = (calendar: Calendar, bus?: Bus): Command => ({
  name: 'huddle',
  help: 'book 30 minutes',
  run: ({ channel, user, args, at }) => {
    const usage = 'Usage: /huddle HH:MM @user ...';
    const [time = '', ...words] = args;
    const clock = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    const names = words.map(mention);
    if (!clock || names.some((name) => !name)) return usage;
    const people = [...new Set([user, ...(names as string[])])];
    if (people.length < 2) return usage;
    const start = startOfDay(at) + (Number(clock[1]) * 60 + Number(clock[2])) * 60_000;
    const busy = calendar.book(people, start);
    if (busy) return `${busy} is busy at ${time}`;
    bus?.publish({ type: 'huddle.booked', channel, user, data: { time, people: people.join(',') } });
    return `Huddle at ${time}: ${people.join(', ')}`;
  },
});

export const help = (list: () => Iterable<Command>): Command => ({
  name: 'help',
  help: 'this list',
  run: () => Array.from(list(), (command) => `/${command.name} - ${command.help}`).join('\n'),
});
