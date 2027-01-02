import { shuffled } from "@/features/perabel/games/go/sound/go-stone";
import type { OthelloMove } from "@/features/perabel/games/othello/othello-events";
import { placeTiming, strokeLoudness, strokes } from "@/features/perabel/games/othello/othello-timing";
import { PLACED, placedDisc, TURNED, turnedDiscs } from "@/features/perabel/games/othello/sound/othello-disc";
import { createSynth } from "@/features/perabel/shared/effects/synth";
import { clock } from "@/features/perabel/shared/effects/clock";

/** Every sound of Reversi is made on this device. Nothing is heard before the player has touched the page or while it is hidden. */
export function createOthelloSound() {
  const synth = createSynth(), kept = new Map<string, AudioBuffer>(), deal = { placed: shuffled(PLACED), turned: shuffled(TURNED) };
  let level = 1, planned: (() => void)[] = [];
  function sample(key: string, make: (rate: number) => Float32Array<ArrayBuffer>) {
    let found = kept.get(key);
    if (!found) { const made = make(synth.rate), buffer = synth.keep(made, made, synth.rate); if (!buffer) return null; kept.set(key, found = buffer); }
    return found;
  }
  const placed = (n: number) => sample(`placed ${n}`, (rate) => placedDisc(rate, n)), turned = (n: number, many: boolean) => sample(`turned ${n} ${many}`, (rate) => turnedDiscs(rate, n, many));
  /** It is heard when the eye sees it, also in a show that an administrator has slowed down. */
  function after(ms: number, make: () => AudioBuffer | null, strength: number, side: number) {
    planned.push(clock.after(ms, () => {
      const buffer = synth.now === null || !level || document.hidden ? null : make();
      if (buffer) synth.show(buffer, strength, { side: side * 0.14, rate: 0.985 + Math.random() * 0.03 });
    }));
  }
  const sound = {
    unlock() {
      synth.unlock();
      if (kept.size || synth.now === null) return;
      const left = [...Array.from({ length: PLACED }, (_, n) => () => placed(n)), ...[false, true].flatMap((many) => Array.from({ length: TURNED }, (_, n) => () => turned(n, many)))];
      const next = () => { const make = left.shift(); if (!make || synth.now === null) return; make(); setTimeout(next, 12); };
      next();
    },
    loud(next: number) { level = next; synth.loud(next); },
    /** One disc is put down and others come down after it, heard as a few short strokes. */
    move({ flips }: OthelloMove, { still, side }: { still: boolean; side: number }) {
      sound.hush();
      after(still ? 0 : Math.max(0, placeTiming.fall - 12), () => placed(deal.placed()), 1.05, side);
      const counts = Array.from({ length: flips.at(-1)?.ring ?? 0 }, (_, k) => flips.filter(({ ring }) => ring === k + 1).length);
      // Without motion all of them change at once, so one stroke is enough.
      const heard = still ? flips.length ? [{ at: 90, count: flips.length }] : [] : strokes(counts), loud = strokeLoudness(heard);
      heard.forEach(({ at, count }, k) => after(at - 12, () => turned(deal.turned(), count > 1), loud[k], side * 0.5));
    },
    /** Nothing that was planned is heard any more. */
    hush() { for (const stop of planned) stop(); planned = []; },
    dispose() { sound.hush(); kept.clear(); synth.dispose(); },
  };
  return sound;
}
export type OthelloSound = ReturnType<typeof createOthelloSound>;
