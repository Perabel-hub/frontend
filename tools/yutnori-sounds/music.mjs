/**
 * Writes the music and the air of Yutnori into `public/audio/yutnori/`. All of it goes round without a seam.
 * node tools/yutnori-sounds/music.mjs <ffmpeg>
 * Everything is computed; no recording and no known melody is in it. The music is one piece in three layers of the same length, which the game mixes.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loudness, studio } from "../petris-music/studio.mjs";
import { dice, filter, RATE } from "../janggi-sounds/wood.mjs";

const [, , ffmpeg = "ffmpeg"] = process.argv, root = fileURLToPath(new URL("../../", import.meta.url)), LEAD = RATE / 4;
mkdirSync(join(root, "public/audio/yutnori"), { recursive: true });
function write(name, [left, right], rate) {
  // A quarter of a second of the end before it and of the start after it: the seam is then never where the file is cut.
  const n = left.length, all = new Float32Array((n + LEAD * 2) * 2), temp = mkdtempSync(join(tmpdir(), "yutnori-")), raw = join(temp, "all.raw");
  for (let i = 0; i < n + LEAD * 2; i++) { const k = (i - LEAD + n) % n; all[i * 2] = left[k]; all[i * 2 + 1] = right[k]; }
  writeFileSync(raw, Buffer.from(all.buffer));
  execFileSync(ffmpeg, ["-v", "error", "-y", "-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", raw, "-c:a", "libmp3lame", "-b:a", rate, "-map_metadata", "-1", join(root, `public/audio/yutnori/${name}.mp3`)]);
  rmSync(temp, { recursive: true });
  let most = 0; for (const v of all) most = Math.max(most, Math.abs(v));
  console.log(name, (n / RATE).toFixed(4), "s", loudness([left, right]).toFixed(1), "LUFS, peak", most.toFixed(2));
}

/** 24 bars of four beats at 90 a minute, each beat in three, as in gutgeori: 64 seconds. The mode is a c d e g. */
const BARS = 24, SCALE = [0, 3, 5, 7, 10], A = 57, up = (n) => A + 12 * Math.floor(n / 5) + SCALE[((n % 5) + 5) % 5];
const desk = (seed) => { const s = studio({ bpm: 90, bars: BARS, seed, room: [2, 3200], echo: 4, human: 0.012 }), at = (bar, beat) => (bar * 4 + beat) * 4; return { s, note: (name, n, bar, beat, long, loud, how) => s.note(name, up(n), at(bar, beat), long * 4, loud, how), hit: (name, bar, beat, loud, how) => s.hit(name, at(bar, beat), loud, how) }; };
const T = 1 / 3, SHAPE = { shakuhachi: { high: 3200, low: 220 }, strings: { high: 2200, low: 320 }, gayageum: { high: 4600, low: 120 }, upright: { high: 900, low: 60 }, drums: { low: 90, high: 2400 } };
/** The ground below each bar, in steps of the mode: a question of eight bars, its answer, and a turn that leads back. */
const GROUND = [0, 0, -2, 0, -1, -2, 0, 0, 0, 2, 0, -1, -2, -1, 0, 0, 2, 2, 0, -1, -2, 0, -1, 0];
/** The tune: [beat, step, beats held] for some of the bars. */
const TUNE = { 0: [[0, 10, 1], [1, 12, 0.67], [1.67, 10, 0.33], [2, 8, 2]], 1: [[1, 7, 0.67], [1.67, 8, 0.33], [2, 10, 1.9]], 3: [[0, 12, 1], [1, 13, 0.67], [1.67, 12, 0.33], [2, 10, 1], [3, 8, 0.9]], 4: [[0, 7, 2.6]], 6: [[0, 8, 0.67], [0.67, 10, 0.33], [1, 12, 1], [2, 10, 0.67], [2.67, 8, 0.33], [3, 7, 0.9]], 7: [[0, 5, 3]], 9: [[0, 12, 1], [1, 15, 1.67], [2.67, 13, 0.33], [3, 12, 0.9]], 10: [[0, 10, 1], [1, 12, 2.5]], 12: [[0, 13, 0.67], [0.67, 12, 0.33], [1, 10, 1], [2, 8, 0.67], [2.67, 10, 0.33], [3, 8, 0.9]], 13: [[0, 7, 1], [1, 8, 2.5]], 15: [[1, 7, 0.67], [1.67, 8, 0.33], [2, 10, 1.8]], 16: [[0, 15, 1.67], [1.67, 13, 0.33], [2, 12, 1], [3, 13, 0.9]], 17: [[0, 12, 1], [1, 10, 2.4]], 19: [[0, 13, 0.67], [0.67, 12, 0.33], [1, 10, 1], [2, 12, 1.8]], 20: [[0, 8, 1], [1, 7, 2]], 22: [[0, 8, 0.67], [0.67, 7, 0.33], [1, 6, 1], [2, 7, 0.67], [2.67, 6, 0.33], [3, 4, 0.9]], 23: [[0, 5, 2.6]] };
function calm() {
  const { s, note } = desk(31), r = dice(77);
  for (const [bar, notes] of Object.entries(TUNE)) for (const [beat, n, long] of notes) note("shakuhachi", n, Number(bar), beat, long * 0.96, 0.1, { room: 0.7, side: 0.25, echo: 0.15 });
  // The gayageum walks through the bar where the flute is silent, and only touches it where it sings.
  const figures = [[[0, 0], [1, 2], [1 + 2 * T, 3], [2, 5], [3, 3]], [[0, 0], [2 * T, 2], [1, 3], [2, 5], [2 + 2 * T, 7], [3, 5]], [[0, 0], [1, 3], [2, 2], [2 + 2 * T, 3], [3, 5]]];
  for (let bar = 0; bar < BARS; bar++) for (const [beat, n] of TUNE[bar] ? [[0, 0], [2, 3]] : figures[Math.floor(r() * 3)]) note("gayageum", 5 + GROUND[bar] + n, bar, beat, 1.6, 0.15 + 0.04 * r(), { room: 0.4, side: -0.3 });
  for (let bar = 0; bar < BARS; bar += 2) note("upright", GROUND[bar] - 5, bar, 0, 3.4, 0.17, { room: 0.2 });
  return s.mix({ lufs: -25, warm: 0.42, shape: SHAPE });
}
function play() {
  const { s, note, hit } = desk(32), r = dice(78);
  // Broken figures in three, a second voice a little below the tune, and the janggu of a friendly dance
  for (let bar = 0; bar < BARS; bar++) {
    const quiet = bar % 8 === 7;
    for (let beat = 0; beat < 4; beat++) for (const [k, n] of [[0, [0, 3, 2, 3][beat]], [1, [3, 5, 5, 2][beat]], [2, [5, 2, 7, 5][beat]]]) { if ((quiet && beat > 1) || (k === 1 && r() > 0.55)) continue; note("gayageum", 5 + GROUND[bar] + n, bar, beat + k * T, 0.7, (k ? 0.08 : 0.13) + 0.03 * r(), { room: 0.34, side: 0.34 }); }
    note("upright", GROUND[bar] - 5, bar, 0, 1.5, 0.18, { room: 0.15 }); note("upright", GROUND[bar] - 2, bar, 2, 1.3, 0.12, { room: 0.15 });
    const drum = (beat, name, loud) => hit(name, bar, beat, loud, { room: 0.3, side: name === "small" ? 0.2 : -0.12 });
    drum(0, "thud", 0.13); drum(0, "small", 0.045); drum(1 + 2 * T, "small", 0.035); drum(2, "thud", 0.085); drum(2 + 2 * T, "small", 0.03); drum(3, "small", 0.05); if (bar % 4 === 3) { drum(3 + T, "small", 0.03); drum(3 + 2 * T, "small", 0.045); }
  }
  for (const [bar, notes] of Object.entries(TUNE)) if (Number(bar) % 8 > 2) for (const [beat, n, long] of notes) if (long >= 0.9) note("strings", n - 3, Number(bar), beat, long * 0.9, 0.045, { room: 0.55, side: -0.15 });
  return s.mix({ lufs: -25.5, warm: 0.4, shape: SHAPE });
}
function late() {
  const { s, note, hit } = desk(33);
  // Quicker hands on the janggu, a block of wood, and a low string that pushes on
  for (let bar = 0; bar < BARS; bar++) for (let beat = 0; beat < 4; beat++) {
    const drum = (k, name, loud, side = 0.15) => hit(name, bar, beat + k * T, loud, { room: 0.25, side });
    drum(0, beat % 2 ? "small" : "thud", beat % 2 ? 0.07 : 0.16, -0.1); drum(1, "small", 0.028); drum(2, "small", beat % 2 ? 0.06 : 0.045); if (beat === 1 || beat === 3) drum(0, "deepwood", 0.05, -0.3); if (bar % 8 === 7 && beat > 1) { drum(1, "small", 0.07); drum(2, "thud", 0.1); }
    note("upright", GROUND[bar] - 5 + (beat === 3 ? 2 : 0), bar, beat, 0.6, 0.13, { room: 0.1 }); if (beat % 2) note("upright", GROUND[bar], bar, beat + 2 * T, 0.3, 0.08, { room: 0.1 });
  }
  return s.mix({ lufs: -27, warm: 0.4, shape: SHAPE });
}

/** An old hall with open doors: a light wind, paper that stirs, birds far off and a chime under the eaves. */
function air() {
  const long = 48, n = long * RATE, tail = 5 * RATE, r = dice(15), sides = [new Float32Array(n + tail), new Float32Array(n + tail)], TAU = Math.PI * 2;
  const sway = (...parts) => { const all = parts.map(([times, much]) => [times, much, r() * TAU]); return (t) => all.reduce((sum, [times, much, phase]) => sum + much * Math.sin(TAU * times * t / long + phase), 0); };
  for (const side of sides) {
    const wind = new Float32Array(n + tail), paper = new Float32Array(n + tail), gust = sway([2, 0.28], [5, 0.22], [9, 0.16]), stir = sway([3, 0.3], [7, 0.3], [13, 0.2]); let brown = 0;
    for (let i = 0; i < n + tail; i++) { brown = brown * 0.995 + (r() * 2 - 1) * 0.07; wind[i] = brown; paper[i] = r() * 2 - 1; }
    const a = filter(filter(wind, "bp", 300, 0.5), "hp", 130), b = filter(filter(paper, "bp", 1900, 0.7), "lp", 3600);
    for (let i = 0; i < n + tail; i++) { const t = i / RATE; side[i] += a[i] * (0.5 + gust(t)) * 0.8 + b[i] * Math.max(0, 0.08 + stir(t)) ** 2 * 0.04; }
    for (let i = 0; i < tail; i++) { const u = i / tail; side[i] = side[i] * Math.sin(u * Math.PI / 2) + side[n + i] * Math.cos(u * Math.PI / 2); }
  }
  const lay = (at, pan, seconds, make) => { const from = Math.round(at * RATE), l = Math.cos((pan + 1) * Math.PI / 4), q = Math.sin((pan + 1) * Math.PI / 4); let far = 0; for (let i = 0; i < seconds * RATE; i++) { far += (make(i / RATE) - far) * 0.35; for (const [late_, much, a, b] of [[0, 1, l, q], [0.05, 0.4, q, l], [0.12, 0.26, l, q], [0.21, 0.15, q, l]]) { const k = (from + i + Math.round(late_ * RATE)) % n; sides[0][k] += far * a * much; sides[1][k] += far * b * much; } } };
  for (const [at, pan, hz, calls] of [[5, 0.65, 2200, 3], [16.5, -0.6, 2480, 4], [29, 0.4, 1950, 2], [39.5, -0.75, 2300, 3]]) for (let k = 0; k < calls; k++) { let p = 0; const bend = 0.8 + r() * 0.4; lay(at + k * (0.22 + r() * 0.1), pan, 0.12, (t) => { const u = t / 0.12; p += TAU * hz * (1 + 0.1 * bend * Math.sin(Math.PI * u) - 0.05 * u) / RATE; return Math.sin(p) * Math.sin(Math.PI * u) ** 2 * 0.013; }); }
  for (const [at, pan] of [[11, -0.4], [33.5, 0.5]]) for (const [wait, hz] of [[0, 1318], [0.7, 1174], [1.2, 1568]]) lay(at + wait, pan, 3, (t) => (Math.sin(TAU * hz * t) + 0.3 * Math.sin(TAU * hz * 2.7 * t) * Math.exp(-t / 0.2)) * Math.exp(-t / 0.8) * Math.min(1, t / 0.008) * 0.009);
  const out = sides.map((side) => side.slice(0, n)), gain = 10 ** ((-34 - loudness(out)) / 20);
  return out.map((side) => side.map((v) => v * gain));
}
write("music-calm", calm(), "96k"); write("music-play", play(), "96k"); write("music-late", late(), "96k"); write("air", air(), "80k");
