import { clamp, createTimeline, type Cue } from "@/features/perabel/games/yacht/effects/core/effect-timeline";

/**
 * Something that is shown, in milliseconds from its own beginning. For `hold` it is the only thing that is looked at;
 * what is left of it until `end` may run on while the next one begins.
 */
export type Show = {
  name: string; hold: number; end: number;
  /** From here on the next one may begin if it is already waiting. Without it nothing is cut short. */
  cut?: number;
  cues?: Cue[];
  begin?: () => void;
  draw?: (t: number) => void;
  /** Called once when it is over or was skipped, so that nothing of it is left. */
  done?: () => void;
};
type Running = { show: Show; since: number; line: ReturnType<typeof createTimeline> };
/** So many may wait. If more come, the oldest are over at once: nobody is kept from the match by its shows. */
const WAITING = 3;

/** Shows one thing after the other, whatever the server sends and however fast it does. */
export function createQueue() {
  let waiting: Show[] = [], running: Running[] = [], pace = 1;
  const free = (now: number) => running.every(({ show, since }) => (now - since) / pace >= (waiting.length && show.cut !== undefined ? Math.min(show.cut, show.hold) : show.hold));
  const over = ({ show }: Running) => show.done?.();
  function start(now: number) {
    const show = waiting.shift()!; show.begin?.();
    running.push({ show, since: now, line: createTimeline(show.cues ?? []) });
  }
  return {
    /** 1 is the usual length of every show, less is shorter. */
    pace(next: number) { pace = next; },
    add(...shows: Show[]) { waiting.push(...shows); while (waiting.length > WAITING) { const skipped = waiting.shift()!; skipped.done?.(); } },
    /** Goes on to this moment, and tells whether anything is still to be shown. */
    step(now: number) {
      for (let guard = 0; waiting.length && free(now) && guard < 8; guard++) start(now);
      for (const one of running) one.line.to((now - one.since) / pace);
      running = running.filter((one) => { if ((now - one.since) / pace < one.show.end) return true; over(one); return false; });
      return running.length > 0 || waiting.length > 0;
    },
    draw(now: number) { for (const { show, since } of running) show.draw?.(clamp((now - since) / pace, 0, show.end)); },
    clear() { for (const one of running) over(one); for (const show of waiting) show.done?.(); waiting = []; running = []; },
    get waiting(): readonly Show[] { return waiting; },
    get running(): readonly Show[] { return running.map(({ show }) => show); },
    /** Something is the only thing to look at right now. */
    busy: (now: number) => waiting.length > 0 || !free(now),
  };
}
export type Queue = ReturnType<typeof createQueue>;
