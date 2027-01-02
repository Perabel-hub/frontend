// Writes the sound of a Gomoku stone as WAV files, all just as loud, to compare them by ear:
//   node scripts/gomoku-stone-wav.mjs [folder]
// The old table tap and the styles soft (A, the one of the match), premium (B) and crisp (C). Each plays black and white in turn.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const source = readFileSync(new URL("../features/perabel/games/gomoku/gomoku-stone.ts", import.meta.url), "utf8"), stone = {};
new Function("exports", ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(stone);
const rate = 48_000, folder = process.argv[2] ?? "gomoku-stone-wav", COUNT = 16, GAP = 0.55;

function oldTap(code) {
  const out = new Float32Array(rate * 0.12);
  for (const [hz, volume, decay] of [[580, .08, .11], [1480, .085, .048], [3250, .04, .019]]) for (let i = 0; i < decay * rate; i++) {
    const t = i / rate;
    out[i] += Math.sin(Math.PI * 2 * hz * (code === "w" ? 1.08 : 1) * t) * volume * (.0001 / volume) ** (t / decay);
  }
  const much = stone.stoneLoudness(stone.stoneSamples(rate, "b", 0), rate) / stone.stoneLoudness(out, rate);
  return out.map((value) => value * much);
}
function placed(style) {
  const tape = stone.grainSamples(rate, style), next = { b: stone.rounds(stone.STONE_VARIANTS), w: stone.rounds(stone.STONE_VARIANTS) };
  return (code) => {
    const out = stone.stoneSamples(rate, code, next[code](), style), from = Math.floor(Math.random() * stone.GRAINS) * stone.GRAIN * rate;
    for (let i = 0; i < stone.GRAIN * 0.9 * rate; i++) out[i] += tape[from + i];
    return out;
  };
}
function wav(name, make) {
  const all = new Float32Array(Math.ceil(rate * (COUNT * GAP + 0.3)));
  for (let k = 0; k < COUNT; k++) make("bw"[k % 2]).forEach((value, i) => { all[Math.floor((0.1 + k * GAP) * rate) + i] += value; });
  const file = Buffer.alloc(44 + all.length * 2);
  file.write("RIFF", 0); file.writeUInt32LE(36 + all.length * 2, 4); file.write("WAVEfmt ", 8); file.writeUInt32LE(16, 16); file.writeUInt16LE(1, 20); file.writeUInt16LE(1, 22);
  file.writeUInt32LE(rate, 24); file.writeUInt32LE(rate * 2, 28); file.writeUInt16LE(2, 32); file.writeUInt16LE(16, 34); file.write("data", 36); file.writeUInt32LE(all.length * 2, 40);
  all.forEach((value, i) => file.writeInt16LE(Math.round(Math.max(-1, Math.min(1, value)) * 32767), 44 + i * 2));
  writeFileSync(path.join(folder, `${name}.wav`), file);
}
mkdirSync(folder, { recursive: true });
wav("0-old-tap", oldTap);
for (const [name, style] of [["a-soft-click", "soft"], ["b-premium-stone", "premium"], ["c-crisp-click", "crisp"]]) wav(name, placed(style));
console.log(`Written to ${path.resolve(folder)}`);
