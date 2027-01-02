/** node tools/petris-music/render.mjs <folder> [theme…] writes every song, and the single sounds the game adds to it, as WAVs, and what the game has to know about them; see docs/petris-music.md */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { RATE, studio } from "./studio.mjs";

const [folder, ...wanted] = process.argv.slice(2), here = dirname(fileURLToPath(import.meta.url));
if (!folder) throw new Error("Where to?");
mkdirSync(folder, { recursive: true });
const ALL = ["arcade", "sea", "dojo", "space", "retro", "cafe", "deep", "lodge"], lead = RATE / 4;
function write(name, left, right) {
  // A quarter of a second of the end before it and of the start after it: the seam is then never where the file is cut
  const n = left.length, all = n + lead * 2, file = Buffer.alloc(44 + all * 4);
  file.write("RIFF"); file.writeUInt32LE(36 + all * 4, 4); file.write("WAVEfmt ", 8); file.writeUInt32LE(16, 16); file.writeUInt16LE(1, 20); file.writeUInt16LE(2, 22); file.writeUInt32LE(RATE, 24); file.writeUInt32LE(RATE * 4, 28); file.writeUInt16LE(4, 32); file.writeUInt16LE(16, 34); file.write("data", 36); file.writeUInt32LE(all * 4, 40);
  for (let i = 0; i < all; i++) [left, right].forEach((side, c) => file.writeInt16LE(Math.round(side[(i - lead + n) % n] * 32767), 44 + i * 4 + c * 2));
  writeFileSync(join(folder, `${name}.wav`), file);
}
/** One sound in every second: the drums of the groove twice each, the pulse in three keys, and then the notes of the instrument that answers, two seconds each. */
const PULSE = [36, 40, 44], NOTES = 7;
function box({ groove, shine, pulse }) {
  const seconds = groove.length * 2 + PULSE.length + NOTES * 2 + 1, s = studio({ bpm: 120, bars: seconds / 2, seed: 5, room: [1.3, 3600], human: 0 }), second = 8, [voice, , from] = shine;
  let at = 0;
  for (const [drum] of groove) for (let i = 0; i < 2; i++) { s.hit(drum, at, .5, { room: .2 }); at += second; }
  for (const n of PULSE) { s.note(pulse[0], n, at, 3, .5, { room: 0 }); at += second; }
  for (let i = 0; i < NOTES; i++) { s.note(voice, from + i * 3, at, 4, .5, { room: .4 }); at += second * 2; }
  const sides = s.mix({ lufs: null, warm: .2 });
  // Each is as loud as the others; how loud they are played is up to the game.
  for (let slot = 0, long = 1; slot < seconds; slot += long) { long = slot >= groove.length * 2 + PULSE.length && slot < seconds - 1 ? 2 : 1; const a = slot * RATE, b = a + long * RATE, edge = RATE * .03; let most = 1e-6; for (const side of sides) for (let i = a; i < b; i++) most = Math.max(most, Math.abs(side[i])); for (const side of sides) for (let i = a; i < b; i++) side[i] *= (slot < seconds - 1 ? .6 / most : 0) * Math.min(1, (b - i) / edge); }
  return sides;
}
const file = join(here, "../../features/perabel/solo/blocks/sound/scores.json"), scores = JSON.parse(readFileSync(file, "utf8"));
for (const theme of wanted.length ? wanted : ALL) {
  const { s, left, right, kit } = (await import(`./songs/${theme}.mjs`)).default();
  write(theme, left, right); write(`${theme}-kit`, ...box(kit));
  const names = [...new Set(s.list.map(({ c }) => c.name))];
  scores[theme] = {
    bpm: s.bpm, bars: s.bars, swing: s.swing, seconds: Number((left.length / RATE).toFixed(4)),
    // Where a game may come in, so that it is not always the same bars that are heard first
    starts: Object.entries(s.from).flatMap(([part, all]) => (part === "rest" || part === "home" ? [] : all)).sort((a, b) => a - b),
    chords: names.map(name => { const { low, notes } = s.list.find(({ c }) => c.name === name).c; return [low % 12, ...new Set(notes.slice(1).map(n => n % 12))]; }),
    order: s.list.map(({ c }) => names.indexOf(c.name).toString(36)).join(""),
    // Decibels for the drums, the answer and the pulse, so that they stay behind this song
    balance: kit.balance, groove: kit.groove.map(([, line, loud]) => [line, loud]), answer: kit.shine[1], low: kit.shine[2], pulse: kit.pulse[1],
  };
  console.log(theme, scores[theme].seconds);
}
writeFileSync(file, `${JSON.stringify(Object.fromEntries(ALL.filter(theme => scores[theme]).map(theme => [theme, scores[theme]])), null, 1).replace(/\[\s+([^[\]{}]*?)\s+\]/g, (_, list) => `[${list.replace(/\s+/g, " ")}]`)}\n`);
