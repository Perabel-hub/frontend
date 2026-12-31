import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/perabel/games/mahjong/win-steps.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports });
const { greatHands, limitName, LONGEST, winSteps } = exports;
const win = (names, score = {}) => ({ seat: 0, from: 1, tile: 0, tiles: [], melds: [], points: 0, score: { yaku: names.map(name => ({ name, han: 1 })), han: names.length, fu: 30, yakuman: 0, base: 0, ...score } });
const result = (wins, tenpai = []) => ({ type: wins.length ? 'win' : 'draw', wins, gains: [0, 0, 0, 0], ura: [], tenpai });
const order = steps => Array.from(steps, ({ at }) => at).join(' ');

test('a win shows its yaku one by one and then the points', () => {
  assert.equal(order(winSteps(result([win(['riichi', 'tsumo'])]))), 'call hand yaku yaku total gains');
});
test('every yakuman gets its own show before the tiles', () => {
  const great = win(['daisangen', 'tsuuiisou'], { yakuman: 2, han: 26, base: 16000 });
  assert.equal(order(winSteps(result([great]))), 'call yakuman yakuman hand yaku yaku total gains');
  assert.deepEqual(Array.from(greatHands(win(['riichi'], { han: 13 }))), ['counted']);
  assert.deepEqual(Array.from(greatHands(win(['riichi'], { han: 12 }))), []);
});
test('a draw shows the ready hands', () => {
  assert.equal(order(winSteps(result([], [{ seat: 0, tiles: [], waits: [1] }, { seat: 2, tiles: [], waits: [2] }]))), 'call tenpai tenpai gains');
});
test('the longest show is over before the server deals again', () => {
  const great = win(['suuankou', 'tsuuiisou', 'daisuushii', 'suukantsu'], { yakuman: 4, han: 52, base: 32000 }), many = win(Array.from({ length: 12 }, (_, i) => `yaku${i}`), { han: 13, base: 8000 });
  for (const wins of [[great], [many, many, many], [great, great, great]]) {
    const steps = winSteps(result(wins));
    assert.ok(steps.reduce((sum, { ms }) => sum + ms, 0) <= LONGEST);
    assert.ok(steps.every(({ ms }) => ms > 0));
  }
});
test('limits have their names', () => {
  assert.deepEqual([[4, 1920], [4, 2000], [6, 3000], [8, 4000], [11, 6000], [13, 8000]].map(([han, base]) => limitName(win([], { han, base }))), ['', '만관', '하네만', '배만', '삼배만', '헤아림 역만']);
});
