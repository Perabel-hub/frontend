import { useEffect, useState } from "react";
import { kindOf } from "@/features/perabel/games/skullking/skull-duels";
import { createFoley } from "@/features/perabel/games/skullking/sound/foley";
import { TRIMS } from "@/features/perabel/games/skullking/sound/levels";
import { createMixer, type Mixer } from "@/features/perabel/games/skullking/sound/mixer";
import { scoreNames, soundOf, type Bus, type Score } from "@/features/perabel/games/skullking/sound/scores";
import { onSettings, onStrengths, soundSettings } from "@/features/perabel/games/skullking/sound/settings";
import { createDesk, render } from "@/features/perabel/games/skullking/sound/studio";
import { clock } from "@/features/perabel/shared/effects/clock";

export { scoreNames, type Score } from "@/features/perabel/games/skullking/sound/scores";

/** How many of each kind are heard at once. All layers of one sound count as one. */
const MOST: Record<Bus, number> = { ui: 2, card: 3, character: 2, combat: 2, reward: 2, alert: 1, voice: 1 };
/** What `levels.ts` was measured for. */
const FELT = -22;
/** As loud as a number card is, and how late a sound may still begin before it is left out. */
const CARD = 1, LATE = 160;
/** What steps back for something else, by how many dB and for how many seconds. */
const YIELDS: Partial<Record<Score, [buses: readonly Bus[], depth: number, seconds: number]>> = { king: [["card", "reward", "ui"], 2.5, 1.9], siren: [["card", "reward", "character"], 2, 1.2], turn: [["card", "character", "combat", "reward"], 3, 0.3], hurry: [["card", "character", "combat", "reward"], 3, 0.45] };
const OTHERS = ["card", "character", "combat", "reward"] as const;

/** Which sound belongs to a card that is played. */
export function scoreOf(play: { card: number; as?: "pirate" | "escape" }): Score {
  const { card, as } = play, kind = kindOf(play);
  if (card < 56) return (["red", "blue", "yellow", "black"] as const)[Math.floor(card / 14)];
  if (card === 66) return as === "escape" ? "tigressFlag" : "tigressPirate";
  return kind === "pirate" ? (["anchor", "sword", "powder", "curse", "twin"] as const)[card - 61] : (kind ?? "flag") as Score;
}
/** What may be needed at any moment is worked out first. */
const order = [...scoreNames].sort((a, b) => urgency(a) - urgency(b));
function urgency(name: Score) { const { bus, takes } = soundOf(name); return (bus === "ui" || bus === "alert" ? 0 : bus === "card" ? 1 : bus === "character" ? 2 : bus === "combat" ? 3 : 4) * 10 - takes; }

type Heard = { name: Score; bus: Bus; rank: number; stop: (ms?: number) => void };
/** Plays the sounds of the shows in the time of the shows. Whatever has not been heard yet can be taken back. */
export function createSkullSound(mixer: Mixer = createMixer(), foley = createFoley(), make = render) {
  const made = new Map<string, Promise<AudioBuffer | null>>(), kept = new Map<string, AudioBuffer | null>(), waiting = new Set<() => void>(), heard = new Set<Heard>(), last = new Map<Score, { at: number; take: number }>();
  let calm = soundSettings().calm, round = 0;
  /** One part of one take, from what was worked out before or as soon as it is. */
  function part(name: Score, index: number, take: number, step: number) {
    const key = [name, index, take, step, calm].join("/");
    let work = made.get(key);
    if (!work) {
      const { parts, room = "cabin" } = soundOf(name), desk = createDesk(take, { calm, step });
      parts[index][1](desk);
      const now = round;
      work = make(desk.layers, room, foley).catch(() => null).then((buffer) => { if (now === round) kept.set(key, buffer); return buffer; });
      made.set(key, work);
    }
    return { now: kept.get(key), soon: work };
  }
  function forget() { round++; made.clear(); kept.clear(); }
  const sound = {
    mixer,
    ready: mixer.ready,
    /** Loads the recordings and works out every sound while nothing else needs the device. Until then each one is made when it is asked for. */
    async prepare(signal: AbortSignal) {
      await foley.load(signal);
      if (signal.aborted) return;
      forget();
      const now = round;
      for (const name of order) {
        const { parts, takes, steps = 1 } = soundOf(name);
        for (let step = 0; step < steps; step++) for (let take = 0; take < (steps > 1 ? Math.min(takes, 3) : takes); take++) for (let i = 0; i < parts.length; i++) {
          await part(name, i, take, step).soon;
          if (signal.aborted || now !== round) return;
        }
      }
    },
    /** `x` is the place on the table from which it comes, `wait` how much later it begins, and `step` how far something is counted. */
    play(name: Score, { x = 0, wait = 0, loud = 1, step = 0 }: { x?: number; wait?: number; loud?: number; step?: number } = {}) {
      const own = soundOf(name), { parts, bus, rank, every = 0, steps = 1, spare } = own, before = last.get(name), due = clock.now() + wait;
      if ((calm && spare) || (before && due - before.at < every * (calm ? 2 : 1) && due >= before.at)) return () => {};
      // Never the same take twice in a row.
      const count = steps > 1 ? Math.min(own.takes, 3) : own.takes, take = !before || count < 2 ? Math.floor(Math.random() * count) : (before.take + 1 + Math.floor(Math.random() * (count - 1))) % count;
      last.set(name, { at: due, take });
      const pan = Math.max(-0.25, Math.min(0.25, x / 14)) * (calm ? 0.4 : 1), at = Math.min(steps - 1, Math.max(0, step)), sounding = new Set<(ms: number) => void>();
      let left = parts.length, over = false, crowd = 0, entry: Heard | null = null;
      const finish = () => { if (!left && !sounding.size && entry) heard.delete(entry); };
      const stop = (ms = 90) => { over = true; for (const end of waits) end(); waiting.delete(stop); for (const end of [...sounding]) end(ms); sounding.clear(); if (entry) heard.delete(entry); };
      /** Makes room before the first part, or says that there is none. */
      function enter() {
        const same = [...heard].filter((one) => one.bus === bus), all = [...heard];
        if (same.length >= MOST[bus]) { const least = same.reduce((a, b) => (b.rank > a.rank ? b : a)); if (least.rank < rank) return false; least.stop(70); }
        else if (all.length >= 6 && rank > 5) return false;
        crowd = Math.min(3, same.length);
        heard.add(entry = { name, bus, rank, stop });
        const yields = YIELDS[name];
        if (yields) mixer.duck(...yields);
        return true;
      }
      const waits = parts.map(([after], i) => clock.after(wait + after, () => {
        left--;
        // Nothing is made up for while nobody listens.
        if (over || !mixer.ready() || (!entry && !enter())) { if (!entry) over = true; if (!left) waiting.delete(stop); finish(); return; }
        const begin = (buffer: AudioBuffer | null) => {
          if (!buffer || over) return;
          const end = mixer.emit(buffer, { bus, pan, db: CARD + own.level + (TRIMS[name] ?? 0) + 20 * Math.log10(loud) - crowd * 1.5, ended: () => { sounding.delete(end); finish(); } });
          sounding.add(end);
        };
        const { now, soon } = part(name, i, take, at), asked = performance.now();
        if (now !== undefined) begin(now); else void soon.then((buffer) => { if (mixer.ready() && performance.now() - asked < LATE) begin(buffer); finish(); });
        if (!left) waiting.delete(stop);
      }));
      waiting.add(stop);
      return stop;
    },
    /** The announcer speaks, and everything else steps back a little. */
    yield(seconds: number) { mixer.duck(OTHERS, 3, seconds); },
    /** Lets go of everything that was going to be heard, and fades what is. */
    stop() { for (const stop of [...waiting]) stop(); for (const one of [...heard]) one.stop(); },
    get count() { return heard.size; },
    /** The calm sound is made of other recipes. Answers whether anything changed. */
    calm(on: boolean) { mixer.calm(on); if (on === calm) return false; calm = on; forget(); return true; },
    dispose() { sound.stop(); forget(); foley.drop(); mixer.dispose(); },
  };
  return sound;
}
export type SkullSound = ReturnType<typeof createSkullSound>;

/** How loud a sound feels at the usual volume, in LUFS of its loudest moment. */
export const feltAs = (name: Score) => FELT + CARD + soundOf(name).level;
/** The table on the screen. Administrators can hear its sounds alone. */
let table: SkullSound | null = null;
export const tableSound = () => table;

/** The sounds of one table. The browser only lets them be heard after the player has touched the page. */
export function useSkullSound(): SkullSound {
  const [skull] = useState(() => createSkullSound());
  useEffect(() => {
    let leave = new AbortController();
    const begin = () => { leave.abort(); leave = new AbortController(); void skull.prepare(leave.signal); };
    const unlock = () => skull.mixer.unlock(), seen = () => { if (document.hidden) { skull.stop(); skull.mixer.rest(); } else if (navigator.userActivation?.hasBeenActive ?? true) unlock(); };
    table = skull;
    skull.calm(soundSettings().calm); skull.mixer.follow(); begin();
    const stops = [onStrengths(skull.mixer.follow), onSettings(() => { if (skull.calm(soundSettings().calm)) begin(); })];
    addEventListener("pointerdown", unlock); addEventListener("keydown", unlock); document.addEventListener("visibilitychange", seen);
    return () => {
      removeEventListener("pointerdown", unlock); removeEventListener("keydown", unlock); document.removeEventListener("visibilitychange", seen);
      for (const stop of stops) stop();
      leave.abort(); skull.dispose();
      if (table === skull) table = null;
    };
  }, [skull]);
  return skull;
}
