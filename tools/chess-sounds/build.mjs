/**
 * Works out every sound of chess, writes them one behind the other into `public/audio/chess/pieces.mp3` and notes where each lies.
 * node tools/chess-sounds/build.mjs <ffmpeg> [folder for single WAVs to listen to]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { finished, sounds } from "./sounds.mjs";
import { dice, felt, RATE } from "./wood.mjs";

const [, , ffmpeg = "ffmpeg", folder] = process.argv, GAP = 0.06, LEAD = 0.1, root = fileURLToPath(new URL("../../", import.meta.url));
/** Where half of the energy lies below, where the strongest third of an octave lies, and how much lies under 100 Hz and between 2.5 and 6 kHz. */
function look(x) {
  const n = 8192, bins = new Float64Array(n / 2), re = new Float64Array(n), im = new Float64Array(n); let total = 0;
  for (let from = 0; from === 0 || from + n / 2 < x.length; from += n / 2) {
    for (let i = 0; i < n; i++) { re[i] = (x[from + i] ?? 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n) * (from ? 1 : i < n / 2 ? 0 : 1)); im[i] = 0; }
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
    for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + len / 2, r = re[q] * c - im[q] * s, m = re[q] * s + im[q] * c; re[q] = re[p] - r; im[q] = im[p] - m; re[p] += r; im[p] += m; } }
    for (let i = 0; i < n / 2; i++) { const e = re[i] ** 2 + im[i] ** 2; bins[i] += e; total += e; }
  }
  const part = (a, b) => { let s = 0; for (let i = Math.round(a * n / RATE); i < b * n / RATE; i++) s += bins[i] ?? 0; return s / total; }; let sum = 0, middle = 0; while (sum < total / 2) sum += bins[middle++];
  return { middle: Math.round(middle * RATE / n), deep: part(0, 100), body: part(200, 400), presence: part(2500, 6000) };
}
const made = sounds.flatMap((sound, k) => Array.from({ length: sound[1] }, (_, n) => ({ name: sound[1] > 1 ? `${sound[0]}${n + 1}` : sound[0], x: finished(sound, n, dice(k * 101 + n * 17 + 3)) })));
const total = Math.ceil(RATE * (LEAD + made.reduce((sum, { x }) => sum + x.length / RATE + GAP, 0))), all = new Float32Array(total), places = {};
// A short mark tells how much silence a decoder puts in front.
for (let i = 0; i < 44; i++) all[Math.round(0.04 * RATE) + i] = 0.8 * Math.sin(Math.PI * i / 44) * (i < 22 ? 1 : -1);
let at = Math.round(LEAD * RATE);
for (const { name, x } of made) { all.set(x, at); places[name] = [+(at / RATE).toFixed(4), +(x.length / RATE).toFixed(3)]; at += x.length + Math.round(GAP * RATE); }
const temp = mkdtempSync(join(tmpdir(), "chess-")), raw = (name, data) => { const file = join(temp, name); writeFileSync(file, Buffer.from(data.buffer, data.byteOffset, data.byteLength)); return ["-v", "error", "-y", "-f", "f32le", "-ar", String(RATE), "-ac", "1", "-i", file]; };
mkdirSync(join(root, "public/audio/chess"), { recursive: true });
execFileSync(ffmpeg, [...raw("all.raw", all), "-c:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1", join(root, "public/audio/chess/pieces.mp3")]);
if (folder) { mkdirSync(folder, { recursive: true }); for (const { name, x } of made) execFileSync(ffmpeg, [...raw("one.raw", x), join(folder, `${name}.wav`)]); }
rmSync(temp, { recursive: true });
const counts = Object.fromEntries(sounds.map(([name, many]) => [name, many]));
writeFileSync(join(root, "features/perabel/games/chess/sound/chess-pieces-map.ts"), `/** Where each sound lies in \`pieces.mp3\`, in seconds: [from, length]. Written by \`tools/chess-sounds/build.mjs\`. */\nexport const PIECES: Record<string, readonly [from: number, length: number]> = {\n${Object.entries(places).map(([name, place]) => `  ${name}: [${place.join(", ")}],`).join("\n")}\n};\n/** How many real variants there are of each. */\nexport const VARIANTS = ${JSON.stringify(counts, null, 2).replace(/"(\w+)":/g, "$1:").replace(/(\d)\n}/, "$1,\n}")} as const;\nexport type Piece = keyof typeof VARIANTS;\n`);
for (const [name, many] of sounds) {
  const some = made.filter((each) => each.name.replace(/\d+$/, "") === name), { x } = some[0], { middle, deep, body, presence } = look(x), peak = x.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  console.log(name.padEnd(13), String(many).padStart(2), `${Math.round(x.length / 44.1)} ms`.padStart(8), `middle ${middle} Hz`.padStart(15), `<100 ${(deep * 100).toFixed(1)}%`.padStart(12), `200-400 ${(body * 100).toFixed(0)}%`.padStart(13), `2.5-6k ${(presence * 100).toFixed(0)}%`.padStart(12), `peak ${peak.toFixed(2)}`, `felt ${felt(x).toFixed(3)}`);
}
console.log(`${made.length} sounds, ${(total / RATE).toFixed(1)} s`);
