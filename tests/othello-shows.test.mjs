import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const root = new URL('../', import.meta.url), cache = new Map();
/** Loads a module of the app with the plain modules that it imports from the app. */
function load(name) {
  if (!name.startsWith('@/')) return {};
  if (cache.has(name)) return cache.get(name);
  const exports = {}, file = new URL(`${name.slice(2)}.ts`, root);
  cache.set(name, exports);
  if (!existsSync(file)) return exports;
  new Function('exports', 'require', ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(exports, load);
  return exports;
}
const base = '@/features/perabel/games/othello/';
const { flipsOf, movesOf, countOf } = load(`${base}othello-rules`), { othelloMove, passedOver } = load(`${base}othello-events`), timing = load(`${base}othello-timing`), { effects } = load(`${base}othello-effects`), disc = load(`${base}sound/othello-disc`);
const shots = name => effects.find(effect => effect.name === name).shots({ id: 'show-1', now: 1, players: ['me', 'you'] }).map(({ game }) => game);
const picture = (game, more = {}) => ({ run: 'one', link: 0, board: game.board, moves: game.moves.length, last: game.moves.at(-1)?.to, ...more });
const moveOf = (name, at = 1) => { const all = shots(name); return othelloMove(picture(all[at - 1]), picture(all[at])); };

test('only the discs that really changed are turned, each the way it lies from the new one', () => {
  const one = moveOf('한 줄 뒤집기');
  assert.deepEqual(one, { to: 19, side: 0, flips: [{ at: 27, ring: 1, way: [0, 1] }] });
  const many = moveOf('여러 방향 뒤집기');
  assert.equal(many.flips.length, 10);
  assert.equal(many.flips.filter(({ ring }) => ring === 1).length, 8, 'every direction begins at once');
  assert.deepEqual(many.flips.filter(({ ring }) => ring === 2).map(({ at }) => at), [29, 43]);
  const long = moveOf('코너와 가장 긴 줄');
  assert.deepEqual([long.to, long.flips.length, long.flips.at(-1).ring], [0, 18, 6]);
});

test('nothing is played for a first picture of a match, a repeated, missed or taken back move, or after a lost connection', () => {
  const [before, after] = shots('한 줄 뒤집기').map(game => picture(game));
  assert.ok(othelloMove(before, after));
  assert.equal(othelloMove(after, after), null);
  assert.equal(othelloMove(after, before), null);
  assert.equal(othelloMove(before, { ...after, moves: 2 }), null);
  assert.equal(othelloMove(before, { ...after, link: 1 }), null);
  assert.equal(othelloMove(before, { ...after, run: 'two' }), null);
  // A disc that came from nowhere or left the board is not part of a move.
  assert.equal(othelloMove(before, { ...after, board: after.board.with(0, 'b') }), null);
  assert.equal(othelloMove(before, { ...after, board: after.board.with(28, '') }), null);
});

test('a move begins at the new disc, goes on evenly and is over after about 450 ms', () => {
  const { flipTiming, placeTiming, flipAt, moveLength } = timing;
  assert.ok(flipTiming.one >= 140 && flipTiming.one <= 180);
  assert.ok(flipTiming.step >= 25 && flipTiming.step <= 40);
  assert.ok(flipAt(1) >= placeTiming.fall, 'the new disc has touched the board first');
  assert.equal(flipAt(3) - flipAt(2), flipTiming.step);
  assert.ok(moveLength(6) <= 470, `${moveLength(6)}`);
});

test('however many discs come down, they are heard as at most three strokes below the new disc', () => {
  for (const counts of [[1], [8, 2], [3, 3, 3, 3, 3, 3], [1, 1, 1, 1, 1, 1], [8, 7, 5]]) {
    const heard = timing.strokes(counts), loud = timing.strokeLoudness(heard);
    assert.ok(heard.length <= 3);
    assert.equal(heard.reduce((sum, { count }) => sum + count, 0), counts.reduce((a, b) => a + b));
    assert.equal(heard[0].at, timing.downAt(1));
    assert.ok(Math.hypot(...loud) < 0.7, `${loud}`);
  }
});

test('the sounds of the discs are short, dry and never clip', () => {
  const rate = 48000, all = [...Array.from({ length: disc.PLACED }, (_, n) => disc.placedDisc(rate, n)), ...[false, true].flatMap(many => Array.from({ length: disc.TURNED }, (_, n) => disc.turnedDiscs(rate, n, many)))];
  for (const samples of all) {
    let peak = 0, at = 0;
    samples.forEach((value, i) => { assert.ok(Number.isFinite(value)); if (Math.abs(value) > peak) { peak = Math.abs(value); at = i; } });
    assert.ok(peak > 0.15 && peak < 0.96, `${peak}`);
    assert.ok(at / rate < 0.02);
    assert.ok(Math.abs(samples.at(-1)) < 0.001);
    assert.ok(samples.slice(Math.round(rate * 0.08)).every(value => Math.abs(value) < peak * 0.05), 'nothing rings on');
  }
});

test('the shows follow the rules and end in what they are named after', () => {
  for (const effect of effects) for (const [k, game] of shots(effect.name).entries()) if (k) {
    const before = shots(effect.name)[k - 1], side = before.players.indexOf(before.turnId), to = game.moves.at(-1).to;
    assert.ok(before.legalMoves.some(move => move.to === to), effect.name);
    assert.deepEqual(othelloMove(picture(before), picture(game)).flips.map(({ at }) => at).sort((a, b) => a - b), flipsOf(before.board, to, side).sort((a, b) => a - b), effect.name);
  }
  const passed = shots('자동 패스');
  assert.equal(passedOver(passed[0]), null);
  assert.equal(passedOver(passed[1]), 1);
  assert.equal(passed[1].turnId, 'me');
  assert.equal(passedOver(shots('한 줄 뒤집기')[1]), null);
  for (const [name, empty, winner] of [['마지막 돌과 결과', 0], ['빈칸을 남긴 종료', null, 'me'], ['무승부', 0, null]]) {
    const end = shots(name).at(-1);
    assert.equal(end.phase, 'finished', name);
    assert.deepEqual(end.score, countOf(end.board));
    assert.deepEqual([movesOf(end.board, 0), movesOf(end.board, 1)], [[], []]);
    if (winner !== undefined) assert.equal(end.winnerId, winner, name);
    assert.equal(end.board.some(code => !code), empty === null, name);
    assert.equal(passedOver(end), null);
  }
});
