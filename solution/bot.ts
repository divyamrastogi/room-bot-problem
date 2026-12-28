import type { Bus } from './bus.ts';
import { back, brb, coffee, help, huddle } from './commands.ts';
import { Calendar, CoffeeLedger, Presence } from './conversation.ts';

export type Message = { channel: string; user: string; text: string; at: number };
export type Reply = { channel: string; text: string };
export type CommandContext = { channel: string; user: string; args: string[]; at: number };
export type Command = { name: string; help: string; run: (context: CommandContext) => string };

export function createBot({ bus }: { bus?: Bus } = {}) {
  const presence = new Presence();
  const commands = new Map<string, Command>();

  function register(command: Command): void {
    const key = command.name.toLowerCase();
    if (commands.has(key)) throw new Error(`/${key} is taken`);
    commands.set(key, command);
  }

  for (const command of [
    brb(presence),
    back(presence),
    coffee(new CoffeeLedger(), bus),
    huddle(new Calendar(), bus),
    help(() => commands.values()),
  ]) {
    register(command);
  }

  function runCommand({ channel, user, text, at }: Message): string {
    const [head = '', ...args] = text.trim().split(/\s+/);
    const name = head.slice(1).toLowerCase();
    const command = commands.get(name);
    if (!command) return 'Unknown command. Try /help';
    try {
      return command.run({ channel, user, args, at });
    } catch (error) {
      console.error(error);
      return `Something went wrong with /${name}`;
    }
  }

  function chat({ user, text }: Message): string[] {
    const returned = presence.comeBack(user) ? [`${user} is back`] : [];
    const mentioned = new Set(Array.from(text.matchAll(/(?<![\w-])@([\w-]+)/g), (match) => match[1]!));
    return [...returned, ...Array.from(mentioned, (name) => presence.describe(name)).filter((t) => t !== undefined)];
  }

  function receive(message: Message): Reply[] {
    const texts = message.text.startsWith('/') ? [runCommand(message)] : chat(message);
    return texts.map((text) => ({ channel: message.channel, text }));
  }

  return { receive, register };
}
