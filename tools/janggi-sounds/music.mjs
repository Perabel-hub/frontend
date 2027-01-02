/**
 * Writes the music and the air of Janggi: `public/audio/janggi/music.mp3` and `air.mp3`. Both go round without a seam.
 * node tools/janggi-sounds/music.mjs <ffmpeg>
 * Everything is computed; no recording and no known melody is in it.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loudness, studio } from "../petris-music/studio.mjs";
import { dice, filter, RATE } from "./wood.mjs";

const [, , ffmpeg = "ffmpeg"] = process.argv, root = fileURLToPath(new URL("../../", import.meta.url)), LEAD = RATE / 4;
function write(name, [left, right], rate) {
  // A quarter of a second of the end before it and of the start after it: the seam is then never where the file is cut.
  const n = left.length, all = new Float32Array((n + LEAD * 2) * 2), temp = mkdtempSync(join(tmpdir(), "janggi-")), raw = join(temp, "all.raw");
  for (let i = 0; i < n + LEAD * 2; i++) { const k = (i - LEAD + n) % n; all[i * 2] = left[k]; all[i * 2 + 1] = right[k]; }
  writeFileSync(raw, Buffer.from(all.buffer));
  execFileSync(ffmpeg, ["-v", "error", "-y", "-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", raw, "-c:a", "libmp3lame", "-b:a", rate, "-map_metadata", "-1", join(root, `public/audio/janggi/${name}.mp3`)]);
  rmSync(temp, { recursive: true });
  console.log(name, (n / RATE).toFixed(4), "s", loudness([left, right]).toFixed(1), "LUFS");
}

/** Eight rounds of twelve slow beats, as in jungmori. The mode is a c d e g, with the low e and a as its home. */
function music() {
  const s = studio({ bpm: 60, bars: 24, seed: 23, room: [2.3, 3000], echo: 6, human: 0.02 }), r = dice(91), A = 57, beat = (round, at) => (round * 12 + at) * 4;
  const play = (name, midi, round, at, long, loud, how) => s.note(name, midi, beat(round, at), long * 4, loud, how);
  // The daegeum sings in every second round and breathes in between. [beat, steps above a, beats held]
  const songs = { 0: [[2, 12, 2.6], [5, 15, 0.8], [6, 12, 1], [7, 10, 2.8]], 1: [[6, 7, 1], [7, 10, 1], [8, 12, 3]], 3: [[1, 15, 2], [3.2, 17, 0.7], [4, 19, 3.2], [8, 17, 0.8], [9, 15, 2.4]], 4: [[3, 12, 1.4], [4.6, 10, 0.8], [5.5, 7, 4]], 6: [[1, 12, 1], [2, 15, 1], [3, 17, 2.6], [6, 15, 0.7], [6.8, 12, 0.7], [7.6, 10, 3]], 7: [[4, 7, 0.9], [5, 10, 0.9], [6, 12, 4]] };
  for (const [round, notes] of Object.entries(songs)) for (const [at, up, long] of notes) play("shakuhachi", A + up, Number(round), at, long, 0.105, { room: 0.75, side: 0.3, echo: 0.18 });
  // The gayageum answers with broken figures; the last of a round hangs in the air.
  const figures = [[[0, 0], [0.5, 7], [1, 12]], [[0, 12], [0.34, 10], [0.67, 7], [1.5, 3]], [[0, 7], [0.5, 10], [1, 15], [1.5, 12]], [[0, 3], [0.67, 7], [1.34, 10]], [[0, 15], [0.5, 12], [1, 7]]];
  for (let round = 0; round < 8; round++) for (const [n, at] of [0, 3.5, 6.5, 9.5].entries()) {
    if (songs[round] && n === 2 && r() > 0.45) continue;
    const figure = figures[Math.floor(r() * figures.length)];
    for (const [off, up] of figure) play("gayageum", A + up, round, at + off + (r() - 0.5) * 0.04, 2.2, 0.17 + 0.05 * r(), { room: 0.42, side: -0.32 });
  }
  // The geomungo steps underneath, and the janggu only touches the skin.
  for (let round = 0; round < 8; round++) { const low = [0, 0, -2, 0, -5, -2, 0, 0][round]; play("upright", A - 12 + low, round, 0, 3, 0.2, { room: 0.2, side: 0.08 }); play("upright", A - 5 + low, round, 6, 2, 0.14, { room: 0.2, side: 0.08 }); if (round % 2) play("upright", A - 12 + low, round, 9, 2, 0.12, { room: 0.2 }); }
  for (let round = 0; round < 8; round++) { const q = (at, name, loud) => s.hit(name, beat(round, at), loud, { room: 0.45, side: name === "small" ? 0.18 : -0.1 }); q(0, "thud", 0.09); q(4, "small", 0.022); q(5, "small", 0.03); q(8, "thud", 0.055); if (round % 2) { q(10, "small", 0.022); q(11, "small", 0.03); } }
  return s.mix({ lufs: -24, warm: 0.45, shape: { shakuhachi: { high: 3000, low: 220 }, gayageum: { high: 4200, low: 120 }, upright: { high: 900, low: 60 }, drums: { low: 90, high: 1800 } } });
}

/** A courtyard: a wind that comes and goes, leaves of bamboo, a few birds far away and, twice, a chime. */
function air() {
  const long = 64, n = long * RATE, tail = 6 * RATE, r = dice(5), sides = [new Float32Array(n + tail), new Float32Array(n + tail)], TAU = Math.PI * 2;
  /** Sways that fit a whole number of times into the loop, so that its ends meet. */
  const sway = (...parts) => { const all = parts.map(([times, much]) => [times, much, r() * TAU]); return (t) => all.reduce((sum, [times, much, phase]) => sum + much * Math.sin(TAU * times * t / long + phase), 0); };
  for (const [c, side] of sides.entries()) {
    const wind = new Float32Array(n + tail), leaves = new Float32Array(n + tail), gust = sway([2, 0.3], [5, 0.25], [11, 0.15]), stir = sway([3, 0.35], [7, 0.3], [17, 0.2]); let brown = 0;
    for (let i = 0; i < n + tail; i++) { brown = brown * 0.995 + (r() * 2 - 1) * 0.07; wind[i] = brown; leaves[i] = r() * 2 - 1; }
    const a = filter(filter(wind, "bp", 340, 0.5), "hp", 130), b = filter(filter(leaves, "bp", 2600, 0.6), "lp", 4200);
    for (let i = 0; i < n + tail; i++) { const t = i / RATE; side[i] += a[i] * (0.55 + gust(t)) * 0.9 + b[i] * Math.max(0, 0.12 + stir(t)) ** 2 * 0.05; }
    // The ends are laid over each other.
    for (let i = 0; i < tail; i++) { const u = i / tail; side[i] = side[i] * Math.sin(u * Math.PI / 2) + side[n + i] * Math.cos(u * Math.PI / 2); }
    void c;
  }
  const lay = (at, pan, seconds, make) => { const from = Math.round(at * RATE), l = Math.cos((pan + 1) * Math.PI / 4), q = Math.sin((pan + 1) * Math.PI / 4); let near = 0, far = 0; for (let i = 0; i < seconds * RATE; i++) { const v = make(i / RATE); near += (v - near) * 0.35; far = near; const k = (from + i) % n; sides[0][k] += far * l; sides[1][k] += far * q; for (const [late, much] of [[0.06, 0.4], [0.13, 0.28], [0.23, 0.16]]) { const w = (from + i + Math.round(late * RATE)) % n; sides[0][w] += far * q * much; sides[1][w] += far * l * much; } } };
  for (const [at, pan, hz, calls] of [[7, -0.7, 2350, 3], [19.5, 0.6, 1980, 2], [33, -0.35, 2550, 4], [46, 0.75, 2150, 3], [57.5, -0.6, 1900, 2]]) for (let k = 0; k < calls; k++) { let p = 0; const bend = 0.8 + r() * 0.4; lay(at + k * (0.24 + r() * 0.1), pan, 0.13, (t) => { const u = t / 0.13; p += TAU * hz * (1 + 0.1 * bend * Math.sin(Math.PI * u) - 0.05 * u) / RATE; return Math.sin(p) * Math.sin(Math.PI * u) ** 2 * 0.016; }); }
  for (const [at, pan] of [[14, 0.45], [41, 0.35]]) for (const [late, hz] of [[0, 1174], [0.5, 1396], [1.3, 1046]]) lay(at + late, pan, 3, (t) => (Math.sin(TAU * hz * t) + 0.3 * Math.sin(TAU * hz * 2.7 * t) * Math.exp(-t / 0.2)) * Math.exp(-t / 0.8) * Math.min(1, t / 0.008) * 0.011);
  const out = sides.map((side) => side.slice(0, n)), gain = 10 ** ((-33 - loudness(out)) / 20);
  return out.map((side) => side.map((v) => v * gain));
}
write("music", music(), "112k"); write("air", air(), "80k");
