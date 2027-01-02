import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/perabel/games/mahjong/timeline.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports });
const { greatHands, lengthOf, limitName, stepAfter, winSteps } = exports;
const win = (names, score = {}) => ({ seat: 0, from: 1, tile: 0, tiles: [], melds: [], points: 0, score: { yaku: names.map(name => ({ name, han: 1 })), han: names.length, fu: 30, yakuman: 0, base: 1000, ...score } });
const result = (wins, tenpai = [], wait = 100) => ({ type: wins.length ? 'win' : 'draw', wins, gains: [0, 0, 0, 0], ura: [], tenpai, wait });
const order = steps => Array.from(steps, ({ at }) => at).join(' ');
const many = count => Array.from({ length: count }, (_, i) => `yaku${i}`);

test('a win shows its yaku one by one and then the points', () => {
  assert.equal(order(winSteps(result([win(['riichi', 'tsumo'])]))), 'call hand yaku yaku total gains');
});
test('all great hands of a winner share one picture before the tiles', () => {
  const great = win(['daisangen', 'tsuuiisou'], { yakuman: 2, han: 26, base: 16000 });
  assert.equal(order(winSteps(result([great]))), 'call yakuman hand yaku yaku total gains');
  assert.deepEqual(Array.from(greatHands(great)), ['daisangen', 'tsuuiisou']);
  assert.deepEqual(Array.from(greatHands(win(['riichi'], { han: 13 }))), ['counted']);
  assert.deepEqual(Array.from(greatHands(win(['riichi'], { han: 12 }))), []);
});
test('a draw shows the ready hands', () => {
  assert.equal(order(winSteps(result([], [{ seat: 0, tiles: [], waits: [1] }, { seat: 2, tiles: [], waits: [2] }]))), 'call tenpai tenpai gains');
});
test('the times are those by which the mahjong server waits', () => {
  // The same numbers are checked there.
  const time = (...wins) => lengthOf(winSteps(result(wins)));
  assert.equal(time(win(many(2))), 13500);
  assert.equal(time(win(many(5), { base: 2000 })), 18050);
  assert.equal(time(win(many(1), { han: 13, yakuman: 1, base: 8000 })), 22300);
  assert.equal(time(win(many(3), { han: 39, yakuman: 3, base: 24000 })), 31000);
  assert.equal(lengthOf(winSteps(result([], [{}, {}]))), 9700);
});
test('the longest show is over before the server deals again', () => {
  const great = win(many(4), { yakuman: 4, han: 52, base: 32000 }), long = win(many(12), { han: 13, base: 8000 });
  for (const wins of [[great], [long, long, long], [great, great, great]]) for (const wait of [undefined, 40, 100]) for (const pace of ['normal', 'fast', 'brief']) {
    const steps = winSteps({ ...result(wins), wait }, pace);
    assert.ok(lengthOf(steps) < (wait ?? 30) * 1000);
    assert.ok(steps.every(({ ms }) => ms > 0));
  }
});
test('a great hand runs faster, or only its height is shown, if the player wants that', () => {
  const wins = [win(['kokushi'], { yakuman: 1, han: 13, base: 8000 })], of = pace => winSteps(result(wins), pace).find(({ at }) => at === 'yakuman');
  for (const pace of ['normal', 'fast', 'brief']) { const { ms, rate, late } = of(pace); assert.ok(Math.abs(late + ms * rate - 10000) < 2, pace); }
  assert.ok(of('fast').ms < 7000 && of('brief').ms < 5000);
});
test('whoever comes late sees only what is still to come', () => {
  const steps = winSteps(result([win(['riichi', 'tsumo'])]));
  assert.equal(stepAfter(steps, 0), 0);
  assert.equal(steps[stepAfter(steps, 2300)].at, 'yaku');
  assert.equal(stepAfter(steps, 60000), steps.length);
});
test('limits have their names', () => {
  assert.deepEqual([[4, 1920], [4, 2000], [6, 3000], [8, 4000], [11, 6000], [13, 8000]].map(([han, base]) => limitName(win([], { han, base }))), ['', '만관', '하네만', '배만', '삼배만', '헤아림 역만']);
});
