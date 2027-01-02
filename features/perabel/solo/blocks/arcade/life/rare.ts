/** Something that is seldom seen in a place. */
export type Rare<Name extends string> = {
  name: Name;
  /** The least that must have happened: the level of the moment, and how lively the place is. */
  level: number; heat?: number;
  /** How likely it is then, and how many seconds pass before it may come again. */
  chance: number; rest: number;
};
/** So many seconds pass between any two of them, and before the first one in a game. */
const APART = 45, FIRST = 20;

/** Decides when something rare is seen. It hears of good moves only and never changes the game. */
export function createRares<Name extends string>(all: readonly Rare<Name>[], luck: () => number = Math.random) {
  const since = new Map<Name, number>();
  let clock = 0, last = FIRST - APART;
  return {
    step(seconds: number) { clock += seconds; },
    pick(level: number, heat: number): Name | null {
      if (clock - last < APART) return null;
      const ready = all.filter(each => level >= each.level && heat >= (each.heat ?? 0) && clock - (since.get(each.name) ?? -Infinity) >= each.rest && luck() < each.chance);
      if (!ready.length) return null;
      // What has not been seen for the longest time comes first.
      const { name } = ready.sort((a, b) => (since.get(a.name) ?? -1) - (since.get(b.name) ?? -1))[0];
      since.set(name, clock);
      last = clock;
      return name;
    },
  };
}
export type Rares<Name extends string> = ReturnType<typeof createRares<Name>>;
