# Chat bot commands

The code behind a team chat bot with slash commands, in TypeScript. It works for the simple cases, has
bugs, and is hard to change. Your job is to improve it.

```
starter/    bot.ts, bus.ts, stage1.test.ts, stage2.test.ts, stage3.test.ts
```

Needs Node 22.18 or newer (runs TypeScript directly, no install). Run:

```
node --test starter/stage1.test.ts
```

Optional type check: `npm install && npm run typecheck`.

## Rules

`receive(message)` returns the bot's replies, possibly none. A reply goes to the message's channel.

- A message starting with `/` is a command. Words are separated by any amount of space. Command names
  are not case sensitive. An unknown one gets `Unknown command. Try /help`.
- A refused command changes nothing.
- `/brb [reason]` marks you away: `ana is away: lunch`, or `ana is away` with no reason.
- `/back` replies `ana is back`, or `You are not away`.
- A normal message from someone who is away brings them back: `ana is back`.
- A normal message that mentions someone who is away (`@ana`) gets `ana is away: lunch`, once per person.
- `/coffee @user [n]` gives `n` coffees (a whole number, 1 if left out): `ana gave bo 2 coffee (total 2)`.
  Each person can give 5 a day (UTC). Otherwise: `You cannot give coffee to yourself`,
  `Only 3 left today`, or `Usage: /coffee @user [n]`.
- `/huddle HH:MM @user ...` books 30 minutes today (UTC) for you and the people named:
  `Huddle at 14:00: ana, bo`. Nobody can be in two huddles that overlap: `bo is busy at 14:15`.
  Otherwise: `Usage: /huddle HH:MM @user ...`.
- `/help` lists the commands, one per line, as `/name - what it does`.

Away status, coffee and huddles are shared by all channels of one bot.

## Stage 1: make `stage1.test.ts` pass

The tests do not cover every rule above. Add tests where you think they are needed.

## Stage 2: restructure

Make a new command something you add without editing the existing ones. `bot.register(command)` adds one:
it shows in `/help`, a name already taken throws, and a command that throws replies
`Something went wrong with /name` while the bot keeps working. No `any`.

## Stage 3: event bus

Other bots want to react to what happens here. Build `createBus` in `bus.ts`.

- `subscribe(type, handler)` returns a function that unsubscribes. Handlers run in the order they subscribed.
- An event published by a handler is delivered after all handlers of the current event have run.
- A handler that throws is passed to `onError` and does not stop the others.
- Subscribing or unsubscribing during a delivery takes effect from the next event.
- A chain of events that never ends is cut after 100 events and reported to `onError`.
- `createBot({ bus })` publishes `coffee.given` (`data: { to, n, total }`) and `huddle.booked`
  (`data: { time, people }`, people joined with `,`) after a successful command. `user` is the sender.
