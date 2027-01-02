import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

const root = new URL("../", import.meta.url), cache = new Map(), at = "@/features/perabel/games/mahjong/";
const empty = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : empty), apply: () => empty, construct: () => empty });
/** Loads a module of the app without a browser. */
function load(name) {
  if (!name.startsWith("@/")) return empty;
  if (cache.has(name)) return cache.get(name);
  const exports = {}, file = [".ts", ".tsx", "/index.ts"].map((end) => new URL(name.slice(2) + end, root)).find((url) => existsSync(url)); cache.set(name, exports);
  new Function("exports", "require", ts.transpileModule(readFileSync(file, "utf8").replaceAll("import.meta.url", "undefined"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText)(exports, load);
  return exports;
}
const { SCORES } = load(`${at}sound/score`), { filmCues } = load(`${at}cinematic/audio/films`), { RECIPES, record, takesOf } = load(`${at}sound/recipes`), { loudness } = load(`${at}sound/tape`), { musicTones } = load(`${at}sound/music`);
const { pacing } = load(`${at}cinematic/core/pacing`), { greatTime } = load(`${at}timeline`), { volumesFrom, USUAL } = load(`${at}sound/sound-settings`), { BUSES } = load(`${at}sound/mixer`);
const sets = [["daisangen", "tsuuiisou"], ["tenhou", "kokushi"], ["daisuushii", "tsuuiisou", "suuankou", "suukantsu"]];

test("every cue names a sound that can be made, at a time and a level that make sense", () => {
  const all = [...Object.entries(SCORES), ...sets.map((names) => [names.join("+"), filmCues(names, [])])];
  for (const [name, cues] of all) {
    assert.ok(cues.length, name);
    for (const [when, sound, db = 0, { bus = "game", pan = 0 } = {}] of cues) {
      assert.ok(RECIPES[sound.split("/")[0]], `${name}: ${sound}`); assert.ok(!sound.includes("/") || Number.isFinite(Number(sound.split("/")[1])), `${name}: ${sound}`);
      assert.ok(when >= 0 && db > -45 && db <= 3 && Math.abs(pan) <= 1 && bus in BUSES, `${name}: ${sound} ${when} ${db} ${pan}`);
    }
  }
  for (const tone of musicTones) assert.ok(RECIPES[tone.split("/")[0]], tone);
});
test("the tiles sound a little different each time, briefly and equally loud", () => {
  for (const name of ["river", "hand", "wall"]) {
    assert.ok(takesOf(name) >= 8, name);
    const takes = [0, 1, 2, 3].map((take) => record(name, take));
    for (const tape of takes) { assert.ok(tape.left.length / 44100 < 0.5, name); assert.ok(Math.abs(loudness(tape) + 20) < 1, `${name} ${loudness(tape)}`); assert.ok(tape.left.every(Number.isFinite)); }
    assert.ok(takes[0].left.some((value, i) => Math.abs(value - takes[1].left[i]) > 0.01), name);
  }
});
test("the sounds of a shared picture follow its time and end with it", () => {
  for (const names of sets) {
    const long = greatTime(names.length) / 1000, pace = pacing(long, names.includes("tenhou")), cues = filmCues(names, []);
    assert.ok(cues.every(([when]) => when < long), names.join());
    for (const moment of [1, 3, 4.6, 6.45, 8]) assert.ok(Math.abs(pace.film(pace.real(moment)) - moment) < 0.15, `${names} ${moment}`);
  }
});
test("volumes that were saved are made whole", () => {
  assert.deepEqual(volumesFrom(null), USUAL); assert.deepEqual(volumesFrom({ music: 0, tiles: 300, shows: "x" }), { ...USUAL, music: 0 });
});
