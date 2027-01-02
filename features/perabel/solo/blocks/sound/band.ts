import { barOf, chordAt, climb, drumCut, fullness, noteCut, pulseCut, stepAt, type Cut, type Mood, type Score } from "@/features/perabel/solo/blocks/sound/score";

/** How far ahead notes are handed to the clock of the player, and how often that is done */
export const AHEAD = .28, EVERY = 90;
/** The file has this much of its end before it, as songs do. */
const LEAD = .25;

/** Players who join in while a song goes on: more drums and an instrument that answers in a series of clears, a low pulse when it gets tight. They come in and leave with the bars, and play the chords of the song. */
export function createBand(context: AudioContext, out: AudioNode, sounds: AudioBuffer, score: Score, /** When the first bar of the song was played, or would have been */ zero: () => number) {
  const bar = barOf(score), [GROOVE, ANSWER, PULSE] = [.36, .2, .34].map((loud, i) => loud * 10 ** (score.balance[i] / 20));
  let next = -1, full = 0, tight = 0, push = false, mood: Mood = { combo: 0, danger: false, near: false }, bars = 0;
  function hit({ at, long, rate }: Cut, when: number, loud: number, side = 0) {
    const gain = new GainNode(context, { gain: loud }), source = new AudioBufferSourceNode(context, { buffer: sounds, playbackRate: rate });
    const last = side && "StereoPannerNode" in window ? source.connect(gain).connect(new StereoPannerNode(context, { pan: side })) : source.connect(gain);
    last.connect(out);
    source.start(Math.max(context.currentTime, when), LEAD + at, long);
  }
  /** Who plays is settled at the beginning of a bar: everything comes in at once with it, and leaves one after the other. */
  function settle() {
    const wanted = fullness(mood.combo);
    bars++;
    if (wanted >= full) full = wanted; else if (bars % 2 === 0) full--;
    tight = Math.max(0, Math.min(1, tight + (mood.danger ? .5 : -.5)));
    push = mood.near;
  }
  function step(at: number) {
    const k = ((at % 16) + 16) % 16, here = Math.floor(at / 16), when = zero() + here * bar + stepAt(score, k), chord = chordAt(score, here);
    const drums = Math.max(full, push ? 1 : 0);
    score.groove.forEach(([line, loud], drum) => {
      // The softest two come first, hands later.
      if (!drums || drum > 1 && full < drum) return;
      const c = line[k]; if (c !== "x" && c !== "o") return;
      hit(drumCut(drum, (at + drum) % 3 === 0), when, GROOVE * loud * (c === "x" ? 1 : .55) * (.92 + Math.random() * .16) * (push && !full ? .7 : 1), (drum % 2 ? 1 : -1) * .3);
    });
    // The instrument leaves every second bar to the song, until the series is long.
    const answer = score.answer[k];
    if (full > 1 && answer !== "." && (full > 2 || here % 2)) {
      const keys = climb(chord, score.low, 8), which = Number(answer), key = keys[which] ?? keys[0];
      hit(noteCut(score, key), when, ANSWER * (k % 4 ? .75 : 1), Math.sin(at * 1.7) * .4);
      if (full > 3 && k % 4 === 0) hit(noteCut(score, keys[which + 2] ?? keys[4]), when + .012, ANSWER * .6, -Math.sin(at * 1.7) * .4);
    }
    const low = score.pulse[k];
    if (tight && (low === "x" || low === "o")) hit(pulseCut(score, chord[0]), when, PULSE * tight);
  }
  /** What is heard right now: its chord, and how long until the next eighth */
  const chordNow = () => chordAt(score, Math.floor((context.currentTime - zero()) / bar));
  const wait = () => { const eighth = bar / 8, into = (context.currentTime - zero()) % eighth; return eighth - into < .03 ? eighth * 2 - into : eighth - into; };
  /** A short flourish on the next eighth: notes of the chord one after the other */
  function flourish(many: number, loud: number, apart = bar / 16, chord = chordNow(), delay = wait()) {
    climb(chord, score.low, many).forEach((key, i) => hit(noteCut(score, key), context.currentTime + delay + i * apart, ANSWER * loud, (i % 2 ? 1 : -1) * .35));
    return delay + many * apart;
  }
  return {
    flourish, chordNow,
    feel(next: Mood) { mood = next; },
    /** Hands over what is to be played in the next moment. */
    tick() {
      const now = context.currentTime - zero(), here = Math.ceil(now / bar * 16 + .01);
      // After a rest nothing is made up for.
      if (next < here) next = here;
      while (zero() + next * bar / 16 < context.currentTime + AHEAD) { if (next % 16 === 0) settle(); step(next++); }
    },
    /** The song comes home: its first chord, rolled wide over a low root. Tells for how long that is heard. */
    finale() {
      const home = score.chords[0], beat = bar / 4, first = flourish(4, 1, bar / 32), at = Math.max(first, beat);
      flourish(7, 1.25, bar / 32, home, at); flourish(3, .8, .012, home, at + beat * 1.5);
      hit(pulseCut(score, home[0]), context.currentTime + at, PULSE * 1.5); hit(pulseCut(score, home[0]), context.currentTime + at + beat * 1.5, PULSE);
      return at + beat * 1.5 + 2;
    },
  };
}
export type Band = ReturnType<typeof createBand>;
