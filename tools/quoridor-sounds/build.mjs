/**
 * Works out every sound of Quoridor and writes `public/audio/quoridor/sounds.mp3` and where each variant lies in it.
 * node tools/quoridor-sounds/build.mjs <ffmpeg> [folder for the single sounds as WAV]
 * The recorded knocks come out of the sheet of Skull King (CC0, see `public/audio/skullking/CREDITS.md`); all else is computed.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { dice, felt, RATE } from "../janggi-sounds/wood.mjs";
import { clips, PLACE_LEAD, quiet } from "./clips.mjs";

const [, , ffmpeg = "ffmpeg", single] = process.argv, root = fileURLToPath(new URL("../../", import.meta.url)), GAP = 0.05, LEAD = 0.1, REFERENCE = 0.2;
const bytes = execFileSync(ffmpeg, ["-v", "error", "-i", join(root, "public/audio/skullking/foley.mp3"), "-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"], { maxBuffer: 2 ** 28 }), sheet = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const text = readFileSync(join(root, "features/perabel/games/skullking/sound/foley-map.ts"), "utf8"), places = Object.fromEntries([...text.matchAll(/(\w+): \[([\d.]+), ([\d.]+)\]/g)].map(([, name, from, long]) => [name, [Number(from), Number(long)]]));
// The mark at 0.04 s tells how much silence the decoder has put in front.
let mark = 0; for (let i = 0; i < RATE * 0.095; i++) if (Math.abs(sheet[i]) > Math.abs(sheet[mark])) mark = i;
const shift = mark / RATE - 0.04 - 11 / RATE;
const foley = (name) => { const [from, long] = places[name] ?? (() => { throw new Error(name); })(), at = Math.round((from + shift) * RATE); return sheet.slice(at, at + Math.round(long * RATE)); };

const made = [];
for (const [name, { many, db, make }] of Object.entries(clips)) for (let i = 0; i < many; i++) {
  const got = make(dice(name.split("").reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 7) + i * 977), i, foley); let sides = Array.isArray(got) ? got : [got, got];
  const middle = sides[0].map((v, k) => (v + sides[1][k]) / 2), long = 1;
  // What rings on for nothing is cut off.
  let most = 0; for (const side of sides) for (const v of side) most = Math.max(most, Math.abs(v));
  let end = sides[0].length; while (end > RATE * 0.05 && Math.abs(sides[0][end - 1]) < most * 0.0012 && Math.abs(sides[1][end - 1]) < most * 0.0012) end--;
  const gain = Math.min(REFERENCE * 10 ** (db / 20) * long / felt(middle), 0.84 / most), fade = Math.round(RATE * 0.012);
  sides = sides.map((side) => side.slice(0, end).map((v, k) => v * gain * Math.min(1, (end - k) / fade)));
  made.push({ name, sides });
}
const total = Math.ceil(RATE * (LEAD + made.reduce((sum, { sides }) => sum + sides[0].length / RATE + GAP, 0.1))), all = new Float32Array(total * 2), map = {};
for (let i = 0; i < 44; i++) all[(Math.round(0.04 * RATE) + i) * 2] = all[(Math.round(0.04 * RATE) + i) * 2 + 1] = 0.8 * Math.sin(Math.PI * i / 44) * (i < 22 ? 1 : -1);
let at = Math.round(LEAD * RATE);
for (const { name, sides } of made) { const n = sides[0].length; for (let i = 0; i < n; i++) { all[(at + i) * 2] = sides[0][i]; all[(at + i) * 2 + 1] = sides[1][i]; } (map[name] ??= []).push([+(at / RATE).toFixed(4), +(n / RATE).toFixed(3)]); at += n + Math.round(GAP * RATE); }
const temp = mkdtempSync(join(tmpdir(), "quoridor-")), raw = join(temp, "all.raw"), put = (to, ...how) => execFileSync(ffmpeg, ["-v", "error", "-y", "-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", raw, ...how, "-map_metadata", "-1", to]);
writeFileSync(raw, Buffer.from(all.buffer));
mkdirSync(join(root, "public/audio/quoridor"), { recursive: true });
put(join(root, "public/audio/quoridor/sounds.mp3"), "-c:a", "libmp3lame", "-b:a", "128k");
if (single) { mkdirSync(single, { recursive: true }); for (const [name, list] of Object.entries(map)) list.forEach(([from, long], i) => put(join(single, `${name}-${i + 1}.wav`), "-ss", String(from), "-t", String(long))); }
// The quiet of the room goes round: its file holds a quarter of a second more at both ends.
{
  const seconds = 40, edge = RATE / 4, sides = quiet(dice, seconds, foley), n = sides[0].length, out = new Float32Array((n + edge * 2) * 2); let most = 0;
  for (let i = 0; i < n + edge * 2; i++) for (let k = 0; k < 2; k++) { const v = sides[k][(i - edge + n) % n]; out[i * 2 + k] = v; most = Math.max(most, Math.abs(v)); }
  const gain = Math.min(0.5 / most, 0.09 / felt(sides[0])); writeFileSync(raw, Buffer.from(out.map((v) => v * gain).buffer)); put(join(root, "public/audio/quoridor/air.mp3"), "-c:a", "libmp3lame", "-b:a", "64k");
}
rmSync(temp, { recursive: true });
writeFileSync(join(root, "features/perabel/games/quoridor/sound/sound-map.ts"), `/** Where each variant lies in \`sounds.mp3\`, in seconds: [from, length]. Written by \`tools/quoridor-sounds/build.mjs\`. */\nexport const SOUNDS = {\n${Object.entries(map).map(([name, list]) => `  "${name}": [${list.map((place) => `[${place.join(", ")}]`).join(", ")}],`).join("\n")}\n} satisfies Record<string, [from: number, long: number][]>;\nexport type SoundName = keyof typeof SOUNDS;\n/** Seconds from the beginning of \`place\` and \`last\` until the wall stands in its groove. */\nexport const PLACE_LEAD = ${PLACE_LEAD};\n`);
console.log(`${made.length} variants of ${Object.keys(map).length} sounds, ${(total / RATE).toFixed(1)} s`);
