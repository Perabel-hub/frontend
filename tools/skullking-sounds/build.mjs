/**
 * Cuts the recordings into `public/audio/skullking/foley.mp3` and writes down where each piece lies.
 * node tools/skullking-sounds/build.mjs <folder with the unpacked recordings> <ffmpeg>
 * The recordings and their licences are listed in `public/audio/skullking/CREDITS.md`.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, parse } from "node:path";
import { fileURLToPath } from "node:url";
import { clips } from "./clips.mjs";

const [, , folder, ffmpeg = "ffmpeg"] = process.argv, RATE = 44100, GAP = 0.05, LEAD = 0.1;
const root = fileURLToPath(new URL("../../", import.meta.url)), files = new Map(readdirSync(folder, { recursive: true, withFileTypes: true }).filter((file) => file.isFile() && /\.(ogg|flac)$/.test(file.name)).map((file) => [parse(file.name).name, join(file.parentPath, file.name)]));
const read = (name) => { const bytes = execFileSync(ffmpeg, ["-v", "error", "-i", files.get(name), "-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"], { maxBuffer: 2 ** 28 }); return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)); };
/** One biquad of the cookbook of R. Bristow-Johnson. */
function filter(x, type, hz, q = Math.SQRT1_2, db = 0) {
  const w = 2 * Math.PI * hz / RATE, c = Math.cos(w), a = Math.sin(w) / (2 * q), A = 10 ** (db / 40);
  const [b0, b1, b2, a0, a1, a2] = type === "hp" ? [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + a, -2 * c, 1 - a] : type === "lp" ? [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + a, -2 * c, 1 - a] : [1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A];
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
/** How loud the loudest twentieth of a second is, heard as by an ear that minds 2 to 5 kHz more and the deep less. */
function felt(x) {
  const y = filter(filter(x, "bell", 3200, 0.8, 4), "hp", 150), w = Math.round(RATE * 0.05); let sum = 0, most = 0;
  for (let i = 0; i < y.length; i++) { sum += y[i] ** 2 - (i >= w ? y[i - w] ** 2 : 0); most = Math.max(most, sum); }
  return Math.sqrt(most / w);
}
const made = clips.map(([name, file, from, to, { hp, lp, dip, fade = 24 }]) => {
  let x = read(file);
  x = filter(filter(x, "hp", hp), "hp", hp); x = filter(x, "lp", lp);
  if (dip) x = filter(x, "bell", dip[0], dip[2], dip[1]);
  x = x.slice(Math.round(from * RATE / 1000), Math.round(to * RATE / 1000));
  const rise = Math.round(RATE * (fade > 100 ? fade / 1000 : 0.0015)), end = Math.min(x.length, Math.round(RATE * Math.max(fade, (to - from) * 0.25) / 1000));
  for (let i = 0; i < rise; i++) x[i] *= Math.sin(i / rise * Math.PI / 2) ** 2;
  for (let i = 0; i < end; i++) x[x.length - 1 - i] *= Math.sin(i / end * Math.PI / 2) ** 2;
  // Every piece feels as loud as the others, so that a recipe only says how much of a material it wants.
  const much = Math.min(0.1 / felt(x), 0.89 / x.reduce((most, v) => Math.max(most, Math.abs(v)), 0));
  return { name, x: x.map((v) => v * much) };
});
const total = Math.ceil(RATE * (LEAD + made.reduce((sum, { x }) => sum + x.length / RATE + GAP, 0))), all = new Float32Array(total), places = {};
// A short mark tells how much silence a decoder puts in front.
for (let i = 0; i < 44; i++) all[Math.round(0.04 * RATE) + i] = 0.8 * Math.sin(Math.PI * i / 44) * (i < 22 ? 1 : -1);
let at = Math.round(LEAD * RATE);
for (const { name, x } of made) { all.set(x, at); places[name] = [+(at / RATE).toFixed(4), +(x.length / RATE).toFixed(3)]; at += x.length + Math.round(GAP * RATE); }
const temp = mkdtempSync(join(tmpdir(), "foley-"));
writeFileSync(join(temp, "all.raw"), Buffer.from(all.buffer));
execFileSync(ffmpeg, ["-v", "error", "-y", "-f", "f32le", "-ar", String(RATE), "-ac", "1", "-i", join(temp, "all.raw"), "-c:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1", join(root, "public/audio/skullking/foley.mp3")]);
rmSync(temp, { recursive: true });
writeFileSync(join(root, "features/perabel/games/skullking/sound/foley-map.ts"), `/** Where each piece lies in \`foley.mp3\`, in seconds: [from, length]. Written by \`tools/skullking-sounds/build.mjs\`. */\nexport const FOLEY = {\n${Object.entries(places).map(([name, place]) => `  ${name}: [${place.join(", ")}],`).join("\n")}\n} as const;\nexport type Piece = keyof typeof FOLEY;\n`);
console.log(`${made.length} pieces, ${(total / RATE).toFixed(1)} s`);
