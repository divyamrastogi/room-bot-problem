import type { Bus } from './bus.ts';

export type Message = { channel: string; user: string; text: string; at: number };
export type Reply = { channel: string; text: string };
export type CommandContext = { channel: string; user: string; args: string[]; at: number };
export type Command = { name: string; help: string; run: (context: CommandContext) => string };

const away: Record<string, string> = {};
const coffee: Record<string, number> = {};
const given: Record<string, number> = {};
const huddles: { u: string; start: number }[] = [];

export function createBot(_options: { bus?: Bus } = {}) {
  function receive(m: Message): Reply[] {
    const out: Reply[] = [];
    if (m.text[0] === '/') {
      const p = m.text.split(' ');
      if (p[0]!.toLowerCase() === '/brb') {
        let r = '';
        for (let i = 1; i < p.length; i++) {
          r = r + (i > 1 ? ' ' : '') + p[i];
        }
        away[m.user] = r;
        out.push({ channel: m.channel, text: m.user + ' is away' + (r ? ': ' + r : '') });
      } else if (p[0]!.toLowerCase() === '/back') {
        if (away[m.user] !== undefined) {
          delete away[m.user];
          out.push({ channel: m.channel, text: m.user + ' is back' });
        } else {
          out.push({ channel: m.channel, text: 'You are not away' });
        }
      } else if (p[0]!.toLowerCase() === '/coffee') {
        if (p[1] && p[1][0] === '@') {
          const to = p[1].substring(1);
          const n = p[2] ? Number(p[2]) : 1;
          const key = m.user + ':' + new Date(m.at).getDate();
          if (!given[key]) given[key] = 0;
          if (given[key]! < 5) {
            given[key] = given[key]! + n;
            if (!coffee[to]) coffee[to] = 0;
            coffee[to] = coffee[to]! + n;
            out.push({ channel: m.channel, text: m.user + ' gave ' + to + ' ' + n + ' coffee (total ' + coffee[to] + ')' });
          } else {
            out.push({ channel: m.channel, text: 'Only 0 left today' });
          }
        } else {
          out.push({ channel: m.channel, text: 'Usage: /coffee @user [n]' });
        }
      } else if (p[0]!.toLowerCase() === '/huddle') {
        if (p[1] && /^\d\d:\d\d$/.test(p[1]) && p.length > 2) {
          const hh = Number(p[1].split(':')[0]);
          const mm = Number(p[1].split(':')[1]);
          if (hh < 24 && mm < 60) {
            const start = Math.floor(m.at / 86400000) * 86400000 + hh * 3600000 + mm * 60000;
            const who = [m.user];
            for (let i = 2; i < p.length; i++) {
              if (p[i]![0] === '@') {
                if (who.indexOf(p[i]!.substring(1)) === -1) who.push(p[i]!.substring(1));
              }
            }
            for (let i = 0; i < who.length; i++) {
              for (let j = 0; j < huddles.length; j++) {
                if (huddles[j]!.u === who[i] && huddles[j]!.start === start) {
                  return [{ channel: m.channel, text: who[i] + ' is busy at ' + p[1] }];
                }
              }
              huddles.push({ u: who[i]!, start: start });
            }
            out.push({ channel: m.channel, text: 'Huddle at ' + p[1] + ': ' + who.join(', ') });
          } else {
            out.push({ channel: m.channel, text: 'Usage: /huddle HH:MM @user ...' });
          }
        } else {
          out.push({ channel: m.channel, text: 'Usage: /huddle HH:MM @user ...' });
        }
      } else if (p[0]!.toLowerCase() === '/help') {
        out.push({
          channel: m.channel,
          text: '/brb - mark yourself away\n/back - you are back\n/coffee - give someone a coffee\n/huddle - book 30 minutes\n/help - this list',
        });
      } else {
        out.push({ channel: m.channel, text: 'Unknown command. Try /help' });
      }
    } else {
      if (away[m.user] !== undefined) {
        delete away[m.user];
        out.push({ channel: m.channel, text: m.user + ' is back' });
      }
      for (const u in away) {
        if (m.text.includes('@' + u)) {
          out.push({ channel: m.channel, text: u + ' is away' + (away[u] ? ': ' + away[u] : '') });
        }
      }
    }
    return out;
  }

  // Stage 2
  function register(_command: Command): void {
    throw new Error('not implemented');
  }

  return { receive, register };
}
