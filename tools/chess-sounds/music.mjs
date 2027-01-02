/**
 * The music and the quiet sounds of the places for chess. Every piece plays for more than five minutes and goes through several scenes,
 * so that nothing comes back soon. No voice, no drums, 55 to 68 beats a minute, all computed by the studio of Petris.
 * node tools/chess-sounds/music.mjs <ffmpeg> [club library midnight silent fire rain]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { key, loudness, RATE, studio } from "../petris-music/studio.mjs";
import { dice, filter } from "./wood.mjs";

const [, , ffmpeg = "ffmpeg", ...wanted] = process.argv, folder = fileURLToPath(new URL("../../public/audio/chess/", import.meta.url));
/** Chords as their notes from low to high, one for each bar. */
const chords = {
  Dm: "d3 a3 c4 f4", Dm9: "d3 a3 e4 f4", Gm: "g2 d3 bb3 f4", Gm9: "g2 d3 a3 bb3", C7: "c3 g3 bb3 e4", C9: "c3 bb3 d4 e4", F: "f2 c3 a3 e4", F6: "f2 c3 a3 d4", Bb: "bb2 f3 a3 d4", Em7: "e3 g3 bb3 d4", A7: "a2 e3 g3 c#4", A7b: "a2 g3 bb3 c#4", Am: "a2 e3 g3 c4", Am9: "a2 e3 b3 c4",
  D: "d3 a3 d4 f#4", Dadd: "d3 a3 e4 f#4", Bm: "b2 f#3 a3 d4", G: "g2 d3 b3 f#4", Em: "e3 g3 b3 d4", Asus: "a2 e3 a3 d4", A: "a2 e3 a3 c#4", "F#m": "f#2 c#3 a3 e4", Gadd: "g2 d3 a3 b3",
};
const tones = (name) => chords[name].split(" ").map(key), pick = (r, all) => all[Math.floor(r() * all.length)];
/** Walks calmly over the notes of a scale near the chord, and rests as often as it plays. */
function melody(s, { from, bars, plan, scale, low, high, voice, loud, rest = 0.35, how }) {
  const steps = []; for (let n = low; n <= high; n++) if (scale.includes(n % 12)) steps.push(n);
  let now = Math.floor(steps.length / 2);
  for (let bar = 0; bar < bars; bar++) {
    const inside = tones(plan[(from + bar) % plan.length]).map((n) => n % 12); let at = s.r() < 0.5 ? 0 : 4;
    if (bar % 4 === 3) at = 8;
    while (at < 15) {
      const long = pick(s.r, [4, 4, 6, 8, 8, 12]);
      if (s.r() > rest) {
        now = Math.max(0, Math.min(steps.length - 1, now + pick(s.r, [-2, -1, -1, 1, 1, 2, 3, -3])));
        // A note that is held belongs to the chord
        if (long >= 6) for (let k = 0; k < 4 && !inside.includes(steps[now] % 12); k++) now = Math.max(0, Math.min(steps.length - 1, now + (k % 2 ? -k - 1 : k + 1)));
        s.note(voice, steps[now], (from + bar) * 16 + at, long * 1.1, loud * (0.8 + s.r() * 0.35), how);
      }
      at += long;
    }
  }
}
const DORIAN = [2, 4, 5, 7, 9, 10, 0], MAJOR = [2, 4, 6, 7, 9, 11, 1];
const songs = {
  /** Classic Chess Club: a felt piano, a soft double bass and now and then a muted guitar. */
  club() {
    const plan = ["Dm9", "Gm9", "C9", "F", "Bb", "Em7", "A7b", "Dm", "Gm", "C7", "Am", "Dm9", "Bb", "Gm9", "A7", "Dm"], bars = 88, s = studio({ bpm: 66, bars, swing: 0.16, seed: 11, room: [1.5, 3000], human: 0.018 });
    for (let bar = 0; bar < bars; bar++) {
      const [root, ...rest] = tones(plan[bar % 16]), scene = Math.floor(bar / 11), at = bar * 16;
      if (scene % 4 !== 3) { s.note("contra", root - (root > 45 ? 12 : 0), at, 7, 0.3, { room: 0.08 }); if (s.r() < 0.7) s.note("contra", (s.r() < 0.5 ? rest[0] : root + 7) - 12, at + 8 + (s.r() < 0.3 ? 2 : 0), 6, 0.24, { room: 0.08 }); }
      const voice = scene % 3 === 1 ? "jazz" : "felt", where = pick(s.r, [[0, 9], [2, 10], [0, 6], [4]]);
      for (const on of where) rest.forEach((n, i) => s.note(voice, n, at + on + i * 0.12, 6 + s.r() * 3, (voice === "jazz" ? 0.1 : 0.085) * (1 - i * 0.08), { side: voice === "jazz" ? 0.3 : -0.18, room: 0.3 }));
    }
    for (const [from, count, voice, low, loud] of [[4, 8, "felt", 69, 0.13], [16, 12, "felt", 65, 0.13], [34, 9, "jazz", 62, 0.15], [46, 11, "felt", 72, 0.11], [60, 8, "jazz", 65, 0.14], [71, 13, "felt", 67, 0.125]]) melody(s, { from, bars: count, plan, scale: DORIAN, low, high: low + 15, voice, loud, rest: 0.42, how: { side: voice === "jazz" ? 0.25 : -0.1, room: 0.34 } });
    return s.mix({ warm: 0.45, lufs: -23, shape: { felt: { low: 130, high: 4600 }, jazz: { low: 150, high: 3600 }, contra: { high: 900 } } });
  },
  /** Royal Library: a cello that takes its time over a few held strings, and a harp far behind. */
  library() {
    const plan = ["D", "Bm", "Gadd", "Asus", "D", "F#m", "G", "A", "Em", "Gadd", "Bm", "Asus", "G", "Dadd", "Em", "A"], bars = 76, s = studio({ bpm: 58, bars, seed: 23, room: [2.6, 2800], human: 0.02 });
    for (let bar = 0; bar < bars; bar++) {
      const all = tones(plan[bar % 16]), scene = Math.floor(bar / 9.5), at = bar * 16;
      if (scene % 4 !== 2) all.forEach((n, i) => s.note("strings", n, at, 16.5, 0.05 - i * 0.006, { side: (i - 1.5) * 0.3, room: 0.5 }));
      if (scene % 3 !== 0) [0, 1, 2, 3, 2, 1].forEach((k, i) => { if (s.r() < 0.72) s.note("harp", all[k] + (i === 3 ? 12 : 0), at + i * 2.66, 5, 0.085, { side: 0.34, room: 0.55 }); });
      if (scene % 4 === 2) all.slice(1).forEach((n, i) => s.note("felt", n, at + i * 0.2, 14, 0.075, { side: -0.3, room: 0.5 }));
    }
    for (const [from, count, low] of [[3, 9, 50], [15, 12, 52], [32, 9, 47], [44, 13, 50], [62, 11, 52]]) melody(s, { from, bars: count, plan, scale: MAJOR, low, high: low + 16, voice: "strings", loud: 0.16, rest: 0.25, how: { side: -0.12, room: 0.45, bus: "cello" } });
    return s.mix({ warm: 0.55, lufs: -24, shape: { strings: { low: 120, high: 1900 }, cello: { low: 65, high: 1700, gain: 1.15 }, harp: { low: 140, high: 4200 } } });
  },
  /** Midnight Chess: single notes of a felt piano over a slow cloud, with much space for the rain. */
  midnight() {
    const plan = ["Am9", "F", "Dm9", "Em7", "F6", "C9", "Bb", "Am", "Dm9", "Gm9", "F", "Am9", "Bb", "Dm", "Gm", "A7b"], bars = 74, s = studio({ bpm: 56, bars, seed: 37, room: [3.2, 2400], human: 0.03 });
    for (let bar = 0; bar < bars; bar++) {
      const all = tones(plan[bar % 16]), scene = Math.floor(bar / 9), at = bar * 16;
      if (bar % 2 === 0) all.slice(0, 3).forEach((n, i) => s.note("cloud", n, at, 31, 0.045, { side: (i - 1) * 0.5, room: 0.6 }));
      if (scene % 4 !== 1) { s.note("felt", all[0], at, 14, 0.11, { side: -0.15, room: 0.4 }); s.note("felt", all[2], at + 6 + s.r() * 2, 9, 0.075, { side: 0.05, room: 0.4 }); if (s.r() < 0.6) s.note("felt", all[3], at + 10, 6, 0.065, { side: 0.1, room: 0.45 }); }
      else s.note("jazz", all[0], at, 12, 0.11, { side: 0.2, room: 0.3 });
    }
    for (const [from, count, low, voice] of [[2, 8, 69, "felt"], [13, 9, 72, "felt"], [28, 10, 64, "rhodes"], [42, 10, 69, "felt"], [56, 15, 67, "rhodes"]]) melody(s, { from, bars: count, plan, scale: [2, 4, 5, 7, 9, 0, 10], low, high: low + 14, voice, loud: voice === "felt" ? 0.11 : 0.06, rest: 0.5, how: { side: 0.14, room: 0.6 } });
    return s.mix({ warm: 0.6, lufs: -24, shape: { felt: { low: 110, high: 3600 }, rhodes: { low: 150, high: 2400 }, cloud: { low: 120, high: 1400 } } });
  },
  /** Silent Tournament: almost nothing. One held sound, a few notes of a soft bell, and long rests. */
  silent() {
    const plan = ["Dadd", "Dadd", "Gadd", "Gadd", "Bm", "Bm", "Asus", "Asus", "Em", "Em", "Dadd", "Dadd"], bars = 72, s = studio({ bpm: 55, bars, seed: 51, room: [3.6, 2200], human: 0.03 });
    for (let bar = 0; bar < bars; bar += 2) {
      const all = tones(plan[bar % 12]);
      [all[0], all[1], all[3]].forEach((n, i) => s.note("cloud", n, bar * 16, 31, 0.05 - i * 0.009, { side: (i - 1) * 0.55, room: 0.6 }));
      for (let k = 0; k < 3; k++) if (s.r() < 0.55) s.note(s.r() < 0.5 ? "tongue" : "felt", pick(s.r, all.slice(1)) + 12, bar * 16 + Math.floor(s.r() * 7) * 4, 10, 0.055, { side: (s.r() - 0.5) * 0.8, room: 0.75 });
    }
    return s.mix({ warm: 0.6, lufs: -26, shape: { cloud: { low: 110, high: 1200 }, tongue: { high: 2600 }, felt: { high: 3000 } } });
  },
};
/** Something that goes on without a beginning or an end: the last second runs over into the first. */
function endless(seconds, make) {
  const n = seconds * RATE, over = RATE * 2, [l, r] = make(n + over); const close = (x) => { const out = x.slice(0, n); for (let i = 0; i < over; i++) { const u = i / over; out[i] = x[i] * Math.sqrt(u) + x[n + i] * Math.sqrt(1 - u); } return out; };
  return [close(l), close(r)];
}
const places = {
  /** A fire that has burned down: a low breath and now and then a small crack */
  fire: () => endless(40, (n) => [1, 2].map((side) => {
    const r = dice(side * 31), both = dice(99), x = new Float32Array(n); let low = 0;
    for (let i = 0; i < n; i++) { low += (r() * 2 - 1 - low) * 0.02; x[i] = low * (0.7 + 0.3 * Math.sin(i / RATE * 0.9) * Math.sin(i / RATE * 0.37 + 1)); }
    const out = filter(filter(x, "lp", 480), "hp", 90);
    for (let at = 0; at < n;) { at += Math.round(RATE * (0.05 + both() ** 2.5 * 1.5)); const loud = 0.02 + both() ** 5 * 0.24, long = 60 + both() * 260, pan = both(), hz = 900 + both() * 1500, much = loud * (side === 1 ? 1 - pan * 0.7 : 0.3 + pan * 0.7); let y1 = 0, y2 = 0; const c = 2 * 0.975 * Math.cos(2 * Math.PI * hz / RATE); for (let i = 0; i < 1600 && at + i < n; i++) { const v = c * y1 - 0.95 * y2 + (both() * 2 - 1) * Math.exp(-i / long) * 0.18; y2 = y1; y1 = v; out[at + i] += v * much; } }
    return filter(out, "lp", 3600);
  })),
  /** Rain on a window at night */
  rain: () => endless(40, (n) => [1, 2].map((side) => {
    const r = dice(side * 77), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = (r() * 2 - 1) * (0.8 + 0.2 * Math.sin(i / RATE * 0.5 + side));
    const out = filter(filter(filter(x, "lp", 1500), "lp", 2600), "hp", 240).map((v) => v * 0.3), drop = new Float32Array(n);
    for (let at = 0; at < n;) { at += Math.round(RATE * (0.004 + r() ** 2 * 0.09)); const loud = 0.02 + r() ** 6 * 0.3, hz = 700 + r() * 1700; for (let i = 0; i < 700 && at + i < n; i++) drop[at + i] += Math.sin(2 * Math.PI * hz * (1 + i / 9000) * i / RATE) * Math.exp(-i / 110) * Math.min(1, i / 20) * loud; }
    const soft = filter(drop, "lp", 2400); for (let i = 0; i < n; i++) out[i] += soft[i] * 0.5; return out;
  })),
};
mkdirSync(folder, { recursive: true });
for (const name of wanted.length ? wanted : [...Object.keys(songs), ...Object.keys(places)]) {
  let sides = (songs[name] ?? places[name])();
  if (places[name]) { const gain = 10 ** ((-30 - loudness(sides)) / 20); sides = sides.map((x) => x.map((v) => v * gain)); }
  const n = sides[0].length, both = new Float32Array(n * 2); let peak = 0; for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) { both[i * 2 + c] = sides[c][i]; peak = Math.max(peak, Math.abs(sides[c][i])); }
  const temp = mkdtempSync(join(tmpdir(), "chess-")), file = join(temp, "all.raw");
  writeFileSync(file, Buffer.from(both.buffer));
  execFileSync(ffmpeg, ["-v", "error", "-y", "-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", file, "-c:a", "libmp3lame", "-b:a", places[name] ? "56k" : "72k", "-ar", "32000", "-joint_stereo", "1", "-map_metadata", "-1", join(folder, `${name}.mp3`)]);
  rmSync(temp, { recursive: true });
  console.log(name, `${(n / RATE).toFixed(1)} s`, `${loudness(sides).toFixed(1)} LUFS`, `peak ${peak.toFixed(2)}`);
}
