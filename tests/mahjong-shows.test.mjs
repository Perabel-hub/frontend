import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

const root = new URL("../", import.meta.url), cache = new Map();
const empty = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : empty), apply: () => empty, construct: () => empty });
/** Loads a module of the app. Whatever is not from the app is empty, so none of this may need a canvas. */
function load(name) {
  if (!name.startsWith("@/") || name.endsWith(".css")) return empty;
  if (cache.has(name)) return cache.get(name);
  const exports = {}, file = [".ts", ".tsx", "/index.ts"].map((end) => new URL(name.slice(2) + end, root)).find((url) => existsSync(url));
  cache.set(name, exports);
  if (!file) return exports;
  new Function("exports", "require", ts.transpileModule(readFileSync(file, "utf8").replaceAll("import.meta.url", "undefined"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText)(exports, load);
  return exports;
}
const at = "@/features/perabel/games/mahjong/", { changes } = load(`${at}effects/table/events`), { YAKU } = load(`${at}yaku`), sound = load(`${at}mahjong-sound`), { doraOf } = load(`${at}mahjong-art`), { placed } = load(`${at}mahjong-ranking`), { greatHands } = load(`${at}timeline`);
const seat = (more = {}) => ({ discards: [], melds: [], riichi: false, count: 13, ...more });
const cue = (more = {}) => ({ round: "g/1", over: false, turn: 0, acts: true, wind: 0, dealer: 0, honba: 0, left: 60, indicators: [5], last: null, seats: [seat(), seat(), seat(), seat()], own: null, end: null, words: {}, ...more });
const withSeat = (index, more, rest = {}) => cue({ ...rest, seats: [0, 1, 2, 3].map((i) => seat(i === index ? more : {})) });
const told = (before, now) => changes(before, now).map(({ type, call }) => call ?? type);

test("the same state tells of nothing, so that coming back repeats no show", () => assert.deepEqual(told(cue(), cue()), []));
test("a hand is dealt once, and one that is joined later is not", () => {
  assert.deepEqual(told(cue({ round: "" }), cue()), ["round"]);
  assert.deepEqual(told(cue({ round: "" }), withSeat(1, { discards: [{ tile: 3, drawn: false }] })), []);
});
test("riichi is shown with the tile, and its stick only once nobody has won with that tile", () => {
  const tile = { tile: 40, drawn: false, riichi: true }, declared = withSeat(2, { discards: [tile] }), taken = withSeat(2, { discards: [tile], riichi: true });
  assert.deepEqual(changes(cue(), declared).filter(({ type }) => type === "riichi"), [{ type: "riichi", seat: 2, tile: 40, double: true }]);
  assert.ok(!told(cue(), declared).includes("stick"));
  assert.deepEqual(told(declared, taken), ["stick"]);
});
test("a tile that is added to a triplet is not celebrated while it can still be robbed", () => {
  const pon = { type: "pon", tiles: [0, 1, 2], from: 1, called: 2 }, kan = { ...pon, type: "kakan", tiles: [0, 1, 2, 3] };
  const before = withSeat(0, { melds: [pon] }), asked = withSeat(0, { melds: [kan] }, { last: { seat: 0, tile: 3 } }), settled = withSeat(0, { melds: [kan] }, { last: { seat: 0, tile: 3 }, indicators: [5, 9] });
  assert.deepEqual(told(before, asked), []);
  assert.deepEqual(told(asked, settled), ["kakan", "dora"]);
});
test("readiness is only ever told of the player's own hand", () => {
  assert.deepEqual(told(cue(), cue({ own: { waits: 2, furiten: false, drawn: null } })), ["tenpai"]);
  assert.deepEqual(told(cue({ own: { waits: 2, furiten: false, drawn: null } }), cue({ own: { waits: 2, furiten: true, drawn: null } })), ["furiten"]);
  assert.deepEqual(Object.keys(seat()).sort(), ["count", "discards", "melds", "riichi"]);
});
test("every yaku and every great hand has a picture and a sound of its own", () => {
  const great = Object.keys(load(`${at}cinematic/scenes`).FILMS), names = new Set(sound.scoreNames);
  for (const name of great) assert.ok(names.has(name), `sound of ${name}`);
  const shows = Object.keys(load(`${at}effects/wins/yaku-shows`).SHOWS);
  for (const name of Object.keys(YAKU).filter((one) => !great.includes(one))) {
    assert.ok(shows.includes(name), `picture of ${name}`);
    assert.ok(names.has(sound.scoreOfYaku(name)) || ["dora", "ura", "red"].includes(name), `sound of ${name}`);
  }
  assert.ok(greatHands);
});
test("an indicator makes the next tile of its row a dora", () => assert.deepEqual([0, 8, 17, 26, 27, 30, 31, 33].map(doraOf), [1, 0, 9, 18, 28, 27, 32, 31]));
test("the ranking follows the winner and the points of the server", () => {
  const rows = [100, 300, 300, 200].map((score, i) => ({ id: `p${i}`, seat: i, name: "", score }));
  assert.deepEqual(placed(rows, ["p1"]).map(({ id }) => id), ["p1", "p2", "p3", "p0"]);
});
test("the wall on the table follows only the number of tiles that everybody sees", () => {
  const { diceOf, wallOrder, wallLeft, wallHead, wallSpot } = load(`${at}table/wall`);
  for (const round of ["g/1", "g/2", "abc/17"]) {
    const dice = diceOf(round), order = wallOrder({ round, dealer: 2 });
    assert.ok(dice.every((eyes) => eyes >= 1 && eyes <= 6)); assert.deepEqual(dice, diceOf(round));
    assert.equal(new Set(order.map(({ seat, at, upper }) => `${seat}/${at}/${upper}`)).size, 136);
  }
  const { from, to, gone } = wallLeft({ left: 69, indicators: 1 }); assert.equal(to - from - 14, 69); assert.deepEqual([...gone], [130]);
  const late = wallLeft({ left: 0, indicators: 5 }); assert.equal(late.to - late.from, 14); assert.equal(late.to, 132);
  for (const left of [70, 35, 0]) for (const rinshan of [false, true]) assert.ok(Object.values(wallSpot(wallHead({ round: "g/1", dealer: 0, left, indicators: 2 }, rinshan))).every(Number.isFinite));
});
