import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

const root = new URL("../", import.meta.url), cache = new Map();
const empty = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : empty), apply: () => empty, construct: () => empty });
/** Loads a module of the app. Whatever is not from the app is empty, so none of this may need a canvas. */
function load(name) {
  if (!name.startsWith("@/")) return empty;
  if (cache.has(name)) return cache.get(name);
  const exports = {}, file = [".ts", ".tsx"].map((end) => new URL(name.slice(2) + end, root)).find((url) => existsSync(url));
  cache.set(name, exports);
  if (!file) return exports;
  new Function("exports", "require", ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText)(exports, load);
  return exports;
}
const skull = "@/features/perabel/games/skullking/", { clock, luck } = load("@/features/perabel/shared/effects/clock");
const cue = load(`${skull}skull-cue`), { entryOf, landing } = load(`${skull}skull-duels`), sound = load(`${skull}skull-sound`);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const red = (n) => n - 1, blue = (n) => n + 13, black = (n) => n + 41, FLAG = 56, PIRATE = 61, TIGRESS = 66, MERMAID = 67, KING = 69, LOOT = 70, KRAKEN = 72, WHALE = 73;
const trick = (...cards) => cards.map((card, seat) => (Array.isArray(card) ? { seat, card: card[0], as: card[1] } : { seat, card }));
const lies = (seat) => [seat, 0], scenes = (...cards) => cue.aftermath(trick(...cards), lies, 1.3, "t").map(({ kind }) => kind);

test("the time of a show stands still, moves picture by picture and runs at another pace", async () => {
  const ran = [];
  clock.pace(0);
  const from = clock.now();
  clock.after(40, () => ran.push("late")); clock.after(10, () => ran.push("soon"));
  const forget = clock.after(20, () => ran.push("never"));
  forget();
  await sleep(60);
  assert.equal(clock.now(), from); assert.deepEqual(ran, []);
  clock.step(16); assert.deepEqual(ran, ["soon"]);
  clock.step(30); assert.deepEqual(ran, ["soon", "late"]);
  assert.ok(Math.abs(clock.now() - from - 46) < 1e-6);
  clock.pace(2);
  const start = clock.now(), real = performance.now();
  await sleep(50);
  assert.ok(Math.abs((clock.now() - start) / (performance.now() - real) - 2) < 0.1);
  clock.pace(1);
});
test("the same seed shows the same, and without one it is open again", () => {
  const draw = () => Array.from({ length: 5 }, () => luck.next());
  luck.fix(7); const first = draw(); luck.again();
  assert.deepEqual(draw(), first); assert.ok(first.every((one) => one >= 0 && one < 1));
  luck.fix(8); assert.notDeepEqual(draw(), first);
  luck.fix(null); assert.equal(luck.fixed, null);
});
test("black only cuts when it takes the lead from another suit", () => {
  assert.deepEqual(scenes(red(9), red(12), black(3)), ["cut"]);
  assert.deepEqual(scenes(black(2), black(3)), []);
  assert.deepEqual(scenes(red(9), black(5), black(3)), []);
  assert.deepEqual(scenes(red(9), PIRATE, black(3)), [], "a pirate leads already");
  assert.deepEqual(scenes(FLAG, LOOT, blue(4)), []);
});
test("a whale washes away the characters, and two beasts meet whoever came first", () => {
  assert.deepEqual(scenes(PIRATE, black(9), red(5), WHALE), ["washed"]);
  assert.deepEqual(cue.aftermath(trick(PIRATE, MERMAID, KING, black(9), red(5), WHALE), lies, 1.3, "t")[0].at.map(({ who }) => who), ["pirate", "mermaid", "king", null]);
  assert.deepEqual(scenes(red(5), KRAKEN, WHALE), ["rival"]);
  assert.deepEqual(scenes(red(5), WHALE, KRAKEN), ["rival"]);
  assert.deepEqual(scenes(red(5), red(7), KRAKEN), []);
});
test("the last number that is seen to lead is the one of the rules", () => {
  assert.equal(cue.leader(trick(blue(4), red(14), blue(9))).card, blue(9));
  assert.equal(cue.leader(trick(FLAG, red(3), blue(14))).card, red(3));
  assert.equal(cue.leader(trick(red(14), black(1))).card, black(1));
  assert.equal(cue.leader(trick(red(14), KING)), null);
  assert.equal(cue.leader(trick(FLAG, LOOT)), null);
});
test("a loot card only binds those who did not take it themselves", () => {
  assert.deepEqual(cue.pactsOf(trick(red(5), LOOT, red(9)), 2), [[1, 2]]);
  assert.deepEqual(cue.pactsOf(trick(LOOT, LOOT + 1, FLAG), 0), [[1, 0]]);
  assert.deepEqual(cue.prizeOf({ card: black(14), points: 20 }, [0, 0]).kind, "black");
  assert.deepEqual(cue.prizeOf({ card: red(14), points: 10 }, [0, 0]).kind, "fourteen");
  assert.deepEqual(cue.rimsOf(trick(red(14), black(14), red(3)), 1.3).map(({ look }) => look), ["gold", "black"]);
});
test("every card has an entry of its own length and a sound that fits to it", () => {
  const heard = new Set();
  for (let card = 0; card < 74; card++) for (const as of card === TIGRESS ? ["pirate", "escape"] : [undefined]) {
    assert.ok(landing({ card, as }) > 0, `${card} ${entryOf({ card, as })}`);
    const name = sound.scoreOf({ card, as });
    assert.ok(sound.scoreNames.includes(name), `${card}: ${name}`); heard.add(name);
  }
  assert.equal(heard.size, 17, "four suits, five pirates, both sides of the Tigress and six others");
});
test("sounds wait for their show, never pile up, and nothing is heard after leaving", () => {
  const made = [], nothing = new Proxy(() => {}, { get: () => nothing, apply: () => nothing });
  const table = { ready: () => true, synth: new Proxy({}, { get: (_, name) => (...args) => { made.push([name, args]); } }), bell: nothing, coin: nothing, drum: nothing, tick: nothing, play() {} };
  clock.pace(0);
  const one = sound.createSkullSound(table);
  one.play("king"); clock.step(20);
  const early = made.length;
  assert.ok(early > 0);
  one.stop(); clock.step(8000);
  assert.equal(made.length, early);
  for (let i = 0; i < 30; i++) one.play("won");
  clock.step(8000);
  const many = made.length - early;
  one.play("won"); clock.step(8000);
  assert.ok(many <= (made.length - early - many) * 6, "thirty at once are no louder than a few");
  const silent = sound.createSkullSound({ ...table, ready: () => false }), before = made.length;
  silent.play("king"); clock.step(8000);
  assert.equal(made.length, before);
  clock.pace(1);
});
test("administrators can hear every sound, and everything they choose is given back", () => {
  const { effects, tools } = load(`${skull}skullking-effects`);
  assert.deepEqual([...tools.sounds.map(({ id }) => id)].sort(), [...sound.scoreNames].sort());
  assert.equal(new Set(tools.sounds.map(({ name }) => name)).size, tools.sounds.length);
  for (const group of ["라운드", "숫자", "등장", "대결", "바다 생물", "트릭 승리", "동맹", "게임 끝"]) assert.ok(effects.some((effect) => effect.group === group), group);
  const { createLevel, BUDGET } = load(`${skull}effects/core/level`), level = createLevel({ colorGrade: true, lens: true }, false);
  assert.equal(level.tier, "high");
  tools.force("most"); assert.equal(level.tier, "ultra");
  tools.force("low"); assert.equal(level.tier, "low"); assert.ok(level.much(100) <= 100 * BUDGET.low.part);
  tools.force(null); assert.equal(level.tier, "high");
});
