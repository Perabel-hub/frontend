/** node tools/petris-music/render.mjs <folder> [theme…] writes every song as a WAV that is played round and round; see docs/petris-music.md */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import songs from "./songs.mjs";
import { RATE } from "./studio.mjs";

const [folder, ...wanted] = process.argv.slice(2);
if (!folder) throw new Error("Where to?");
mkdirSync(folder, { recursive: true });
for (const theme of wanted.length ? wanted : Object.keys(songs)) {
  const [left, right] = songs[theme](), n = left.length, lead = RATE / 4;
  // A quarter of a second of the end before it and of the start after it: the seam is then never where the file is cut
  const all = n + lead * 2, file = Buffer.alloc(44 + all * 4);
  file.write("RIFF"); file.writeUInt32LE(36 + all * 4, 4); file.write("WAVEfmt ", 8); file.writeUInt32LE(16, 16); file.writeUInt16LE(1, 20); file.writeUInt16LE(2, 22); file.writeUInt32LE(RATE, 24); file.writeUInt32LE(RATE * 4, 28); file.writeUInt16LE(4, 32); file.writeUInt16LE(16, 34); file.write("data", 36); file.writeUInt32LE(all * 4, 40);
  for (let i = 0; i < all; i++) [left, right].forEach((side, c) => file.writeInt16LE(Math.round(side[(i - lead + n) % n] * 32767), 44 + i * 4 + c * 2));
  writeFileSync(join(folder, `${theme}.wav`), file);
  console.log(theme, (n / RATE).toFixed(4));
}
