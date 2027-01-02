import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

const root = new URL("../", import.meta.url), cache = new Map();
function load(name) {
  if (!name.startsWith("@/")) return {};
  if (cache.has(name)) return cache.get(name);
  const exports = {}, file = new URL(`${name.slice(2)}.ts`, root);
  cache.set(name, exports);
  if (!existsSync(file)) return exports;
  new Function("exports", "require", ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(exports, load);
  return exports;
}
const blocks = "@/features/perabel/solo/blocks/", themes = ["arcade", "sea", "dojo", "space", "retro", "cafe", "deep", "lodge"];
const { flyTo, legsOf, createLuck } = load(`${blocks}arcade/fx/flight`), { tapeOf, createBank } = load(`${blocks}sound/bank`);

test("a flight meets the ground where the shaders see it, and never goes through", () => {
  const hits = [], flight = { x: 0, y: 6, z: 1, vx: 3, vy: 8, vz: 2, life: 4, fall: 26, drag: .4, floor: { y: -.5, bounce: .4, slide: .6, most: 2, hit: (x, y, z, fast, at) => hits.push({ y, fast, at }) } };
  const legs = legsOf(flight);
  assert.equal(hits.length, 3);
  assert.ok(hits.every(({ y, fast }, i) => y === -.5 && fast > 0 && (!i || fast < hits[i - 1].fast)), "every blow is weaker than the one before");
  for (const leg of legs) for (let i = 0; i <= 20; i++) assert.ok(flyTo(leg, leg.life * i / 20, leg === legs.at(-1) ? 0 : 26, .4).y >= -.51);
  assert.ok(Math.abs(legs.reduce((sum, { life }) => sum + life, 0) - 4) < .06, "it lives as long as it should");
});

test("luck stays within its bounds and spreads over all of them", () => {
  const luck = createLuck(5), many = Array.from({ length: 4000 }, () => luck.span(2, 6)), mean = many.reduce((a, b) => a + b) / many.length;
  assert.ok(many.every((one) => one >= 2 && one <= 6));
  assert.ok(Math.abs(mean - 4) < .1);
  assert.ok(new Set(many.map((one) => one.toFixed(3))).size > 2500);
});

test("every place has its own sounds, which never crackle and grow with the rows", () => {
  const rate = 16000, power = ({ left, right }) => left.reduce((sum, one, i) => sum + one * one + right[i] ** 2, 0);
  for (const theme of themes) {
    const tapes = ["row1", "row2", "row3", "four", "perfect"].map((show) => tapeOf(theme, show, 0, rate));
    for (const { left, right } of tapes) assert.ok([left, right].every((side) => side.every((one) => Math.abs(one) <= .95) && Math.abs(side.at(-1)) < .01), theme);
    const [one, , three, four, perfect] = tapes.map(power);
    assert.ok(one < three && three < four && four < perfect, `${theme}: ${[one, three, four, perfect].map(Math.round)}`);
  }
  assert.equal(tapeOf("arcade", "over", 0, rate), null);
  assert.ok(tapeOf("sea", "over", 0, rate));
});

test("the same clear does not sound the same twice in a row, and a place forgets the one before", () => {
  const bank = createBank((left) => ({ left }));
  let before = null;
  for (let i = 0; i < 12; i++) { const next = bank.take("cafe", "row1"); assert.notEqual(next, before); before = next; }
  assert.notEqual(bank.take("dojo", "perfect"), bank.take("cafe", "perfect"));
  bank.clear();
});

test("what is heard at every move is short and small, and no two are the same", () => {
  /** Seconds until it has fallen to a hundredth of its greatest power */
  const length = ({ left, right, rate }) => { const size = Math.round(rate * .004), parts = []; left.forEach((one, i) => { const at = Math.floor(i / size); parts[at] = (parts[at] ?? 0) + one * one + right[i] ** 2; }); const top = Math.max(...parts); return (parts.findLastIndex((one) => one > top * .01) + 1) * .004; };
  const peak = ({ left, right }) => left.reduce((most, one, i) => Math.max(most, Math.abs(one), Math.abs(right[i])), 0);
  const within = { move: [.015, .045], turn: [.03, .08], counter: [.03, .08], hold: [.06, .16], far: [.07, .2], row1: [.1, .32], row2: [.14, .42], row3: [.2, .56], four: [.4, 1.15], perfect: [1, 2.3] };
  for (const theme of themes) {
    for (const [name, [least, most]] of Object.entries(within)) { const long = length(tapeOf(theme, name, 0)); assert.ok(long >= least && long <= most, `${theme} ${name}: ${long.toFixed(3)}`); }
    assert.ok(peak(tapeOf(theme, "move", 0)) < peak(tapeOf(theme, "near", 0)) / 2, `${theme}: a move is far smaller than a drop`);
    assert.notDeepEqual(tapeOf(theme, "turn", 0).left, tapeOf(theme, "counter", 0).left);
    assert.notDeepEqual(tapeOf(theme, "move", 0).left, tapeOf(theme, "move", 1).left);
    // What goes round has no seam.
    const { left } = tapeOf(theme, "air", 0), step = left.slice(1, 20000).reduce((most, one, i) => Math.max(most, Math.abs(one - left[i])), 0);
    assert.ok(Math.abs(left[0] - left.at(-1)) <= step * 1.5, `${theme}: the air goes round without a crack`);
  }
});

/** Runs a show without a screen and counts what it throws. */
function thrown(theme, kind, many, share = 1) {
  const all = [], sheets = [], luck = createLuck(3), rows = Array.from({ length: many }, (_, y) => ({ y, cells: Array(10).fill(1 + y) })), strength = [0, .2, .35, .55, .8][many];
  const stage = { luck, share, ground: -2, part: false, mote: (one) => all.push(one), piece: (one) => all.push(one), sheet: (name) => sheets.push(name), flash() {}, shock() {},
    each: (some, count, make) => some.forEach(({ y, cells }, cut) => cells.forEach((_, column) => { for (let i = luck.count(count); i > 0; i--) make(column + luck.any(), y + luck.any(), "#ffffff", column, cut); })) };
  load(`${blocks}arcade/fx/themes/${theme}`)[theme][kind]?.(stage, rows, strength);
  return { all, sheets };
}
test("four rows and an empty board have great shows of their own in every place, gone before they are in the way", () => {
  const names = new Set();
  for (const theme of themes) {
    const four = thrown(theme, "four", 4), perfect = thrown(theme, "perfect", 2);
    for (const { all } of [four, perfect]) {
      assert.ok(all.length > 40, `${theme}: ${all.length}`);
      for (const one of all) {
        assert.ok([one.x, one.y, one.z, one.vx, one.vy, one.vz, one.size, one.life].every(Number.isFinite), theme);
        assert.ok((one.wait ?? 0) + one.life < 4, `${theme}: stays ${(one.wait ?? 0) + one.life}`);
      }
    }
    assert.ok(thrown(theme, "perfect", 2, .4).all.length < perfect.all.length, `${theme} spares a slow device`);
    names.add([...new Set([...four.sheets, "|", ...perfect.sheets])].join());
    assert.notDeepEqual(new Set(four.sheets), new Set(perfect.sheets), `${theme}: both shows look alike`);
  }
  assert.equal(names.size, themes.length);
  for (const theme of ["space", "retro", "deep"]) assert.ok(thrown(theme, "clear", 1).all.length < thrown(theme, "clear", 3).all.length, `${theme} grows with the rows`);
});
