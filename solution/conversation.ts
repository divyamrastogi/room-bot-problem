// What the workspace knows. No parsing and no reply text for commands in here.
const DAY = 86_400_000;
const SLOT = 30 * 60_000;
export const DAILY_COFFEE = 5;

export class Presence {
  #away = new Map<string, string>();

  leave(user: string, reason: string) {
    this.#away.set(user, reason);
  }

  comeBack(user: string): boolean {
    return this.#away.delete(user);
  }

  describe(user: string): string | undefined {
    const reason = this.#away.get(user);
    if (reason === undefined) return undefined;
    return `${user} is away${reason ? `: ${reason}` : ''}`;
  }
}

export class CoffeeLedger {
  #totals = new Map<string, number>();
  #given = new Map<string, number>();

  leftToday(giver: string, at: number): number {
    return DAILY_COFFEE - (this.#given.get(this.#key(giver, at)) ?? 0);
  }

  give(giver: string, to: string, n: number, at: number): number {
    this.#given.set(this.#key(giver, at), DAILY_COFFEE - this.leftToday(giver, at) + n);
    const total = (this.#totals.get(to) ?? 0) + n;
    this.#totals.set(to, total);
    return total;
  }

  #key(giver: string, at: number): string {
    return `${Math.floor(at / DAY)}:${giver}`;
  }
}

export class Calendar {
  #booked: { user: string; start: number }[] = [];

  // Checks everybody before booking anybody. Returns the busy person, if there is one.
  book(people: string[], start: number): string | undefined {
    const busy = people.find((user) =>
      this.#booked.some((slot) => slot.user === user && Math.abs(slot.start - start) < SLOT),
    );
    if (busy === undefined) for (const user of people) this.#booked.push({ user, start });
    return busy;
  }
}

export const startOfDay = (at: number) => Math.floor(at / DAY) * DAY;
