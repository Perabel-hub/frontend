import type { Mixer } from "@/features/perabel/games/mahjong/sound/mixer";
import { note } from "@/features/perabel/games/mahjong/sound/cue";

/** One beat. Slow enough to think by. */
const BEAT = 1.1, BAR = BEAT * 4;
/** For each bar the tones of the strings, then the lines: each `|` is a bar, each word half a beat, or a whole one in the line of the flute. */
type Part = { pad: string; piano?: string; koto?: string; flute?: string; taps?: string };
const PARTS: Record<"a" | "b" | "c", Part> = {
  // The piano alone over quiet strings, and much room between its tones
  a: {
    pad: "D2 A2 E3 | G2 D3 A3 | B2 F#3 D4 | E2 B2 G3 | D2 A2 F#3 | G2 D3 B3 | A2 E3 D4 | D2 A2 E3",
    piano: "D3+A3 . . E4 . . F#4 . | G2+D3 . . B3 . D4 . . | B2+F#3 . . D4 . . E4 F#4 | E3+B3 . . G4 . . . . | D3+A3 . . A4 . F#4 . E4 | G2+D3 . . B4 . . A4 . | A2+E3 . . E4 . . D4 . | D3+A3 . . . . . . .",
  },
  // The long zither leads, with a drum that is hardly touched
  b: {
    pad: "D2 A2 D3 | G2 D3 B3 | B2 F#3 A3 | E2 B2 G3 | G2 D3 B3 | E2 B2 E3 | A2 E3 C#4 | D2 A2 D3",
    koto: "D4 . A4 . B4 . A4 . | G4 . B4 . D5 . . . | F#4 . A4 . B4 . D5 . | E4 . G4 . B4 . . A4 | B4 . D5 . E5 . D5 B4 | B4 . A4 . G4 . . . | E4 . A4 . B4 . A4 . | D4+A4 . . . . . . .",
    taps: "x . . . . x . . | x . . . . . . . | x . . . . x . . | x . . . . . x . | x . . . . x . . | x . . . . . . . | x . . . . x . . | x . . . . . . .",
  },
  // A flute of bamboo from further away, over broken chords
  c: {
    pad: "D2 A2 F#3 | G2 D3 B3 | E2 B2 G3 | G2 D3 A3 | B2 F#3 D4 | G2 D3 B3 | A2 E3 C#4 | D2 A2 E3",
    flute: "A4 . . B4 | D5 . . . | B4 . A4 . | G4 . . . | F#4 . . A4 | B4 . . . | A4 . E4 . | D4 . . .",
    piano: "D3 . A3 . E4 . . . | G2 . D3 . B3 . . . | E3 . B3 . G4 . . . | G2 . D3 . A3 . . . | B2 . F#3 . D4 . . . | G2 . D3 . B3 . D4 . | A2 . E3 . B3 . . . | D3 . A3 . . . . .",
  },
};
const ORDER = ["a", "b", "a", "c", "b", "c"] as const, bars = (text = "") => text.split("|").map((bar) => bar.trim().split(/\s+/).map((word) => word === "." || !word ? [] : word === "x" ? [0] : word.split("+").map(note)));
const SONG = ORDER.flatMap((name) => { const { pad, piano, koto, flute, taps } = PARTS[name], [p, k, f, d] = [piano, koto, flute, taps].map(bars); return pad.split("|").map((tones, i) => ({ part: name, pad: tones.trim().split(" ").map(note), piano: p[i] ?? [], koto: k[i] ?? [], flute: f[i] ?? [], taps: d[i] ?? [] })); });
/** Every tone that is needed, so that all of them can be made before. */
export const musicTones = [...new Set(SONG.flatMap(({ pad, piano, koto, flute }) => [...pad.map((n) => `strings/${n}`), ...piano.flat().map((n) => `piano/${n}`), ...koto.flat().map((n) => `koto/${n}`), ...flute.flat().map((n) => `flute/${n}`)])), "tap/52", "heart", "tremble/50", "block/50", "air", "far"];

/** The quiet music of the room. It is played bar by bar, a little differently every time, and after each round of it only the room is heard for a while. */
export function createMusic(mixer: Mixer) {
  const human = (size: number) => (Math.random() * 2 - 1) * size; let timer: ReturnType<typeof setInterval> | undefined, bar = 0, next = 0, tense = 0, aim = 0, air = 0, far = 0, warmed = -1, on = false;
  function play(at: number) {
    const now = mixer.now!, delay = (s = 0) => Math.max(0, at - now + s + human(0.014)), { part, pad, piano, koto, flute, taps } = SONG[bar % SONG.length], first = bar % 8 === 0, quiet = tense * 3;
    pad.forEach((n, i) => mixer.play(`strings/${n}`, { bus: "music", db: -13 - quiet * 0.3 + (i ? 0 : 1) + human(0.8), delay: delay(i * 0.05), hall: 0.35, pan: (i - 1) * 0.3 }));
    piano.forEach((tones, i) => tones.forEach((n, k) => { if (i % 2 && !first && Math.random() < 0.18) return; mixer.play(`piano/${n}`, { bus: "music", db: (part === "a" ? -8 : -12) - quiet - (i ? 1.5 : 0) + human(1.4), delay: delay(i * BEAT / 2 + k * 0.03), hall: 0.3, soft: 3400 }); }));
    koto.forEach((tones, i) => tones.forEach((n, k) => { if (i % 4 === 3 && Math.random() < 0.25) return; mixer.play(`koto/${n}`, { bus: "music", db: -11 - quiet - (i % 2 ? 2 : 0) + human(1.5), delay: delay(i * BEAT / 2 + k * 0.045), hall: 0.35, pan: 0.18, soft: 4200 }); }));
    flute.forEach((tones, i) => tones.forEach((n) => { const until = flute.slice(i + 1).findIndex((one) => one.length), held = (until < 0 ? flute.length - i : until + 1) * BEAT; mixer.play(`flute/${n}`, { bus: "music", db: -15 - quiet + human(1), delay: delay(i * BEAT), hall: 0.6, pan: -0.22, soft: 3600, long: Math.min(2.4, held) }); }));
    taps.forEach((tones, i) => { if (tones.length) mixer.play("tap/52", { bus: "music", db: -17 + (i ? -3 : 0) + human(1), delay: delay(i * BEAT / 2), hall: 0.4, pan: 0.3, soft: 1500 }); });
    // Somebody has declared: a pulse and a low tone that trembles come in under it, and go as slowly as they came.
    tense += (aim - tense) * 0.6; if (tense > 0.05) { const level = 20 * Math.log10(tense); mixer.play("heart", { bus: "music", db: -9 + level, delay: delay() }); mixer.play("heart", { bus: "music", db: -11 + level, delay: delay(BEAT * 2) }); mixer.play("tremble/50", { bus: "music", db: -15 + level, delay: delay(0.1), hall: 0.3 }); for (const s of [1.5, 3.5]) mixer.play("block/50", { bus: "music", db: -18 + level, delay: delay(BEAT * s), hall: 0.3, pan: 0.35 }); }
    bar++;
  }
  function tick() {
    const now = mixer.now; if (now === null) return;
    if (now > air) { mixer.play("air", { bus: "ambient", db: 0 }); air = now + 11.5; }
    if (now > far) { if (far) mixer.play("far", { bus: "ambient", db: -2 + human(2), pan: human(0.4) }); far = now + 18 + Math.random() * 16; }
    if (next < now - 1) next = now + 1.2;
    // The tones of the next bar are made while this one is heard.
    const soon = SONG[bar % SONG.length]; if (next !== warmed) { warmed = next; mixer.warm([...soon.pad.map((n) => `strings/${n}`), ...soon.piano.flat().map((n) => `piano/${n}`), ...soon.koto.flat().map((n) => `koto/${n}`), ...soon.flute.flat().map((n) => `flute/${n}`), "tap/52", "far", ...(aim ? ["heart", "tremble/50", "block/50"] : [])]); }
    while (next < now + 0.7) { if (!document.hidden) play(next); next += bar % SONG.length ? BAR : BAR + 14; }
  }
  return {
    start() { if (on) return; on = true; timer = setInterval(tick, 250); },
    tick,
    /** Somebody has declared riichi, or the hand is over. */
    tension(much: number) { aim = much; },
    stop() { on = false; clearInterval(timer); bar = next = tense = aim = air = far = 0; mixer.hush(["music", "ambient"], 0.8); },
  };
}
export type Music = ReturnType<typeof createMusic>;
