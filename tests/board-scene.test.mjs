import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/perabel/games/board/scene/scene-state.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports });
const { boardChange, nearestPoint, lidSpots, takenPieces, keepOrder } = exports;
const plain = value => JSON.parse(JSON.stringify(value));
const board = stones => Array.from({ length: 81 }, (_, i) => stones[i] ?? '');

test('a new stone reports what it captured; undo, pass and reconnects do not animate', () => {
  const before = { board: board({ 0: 'w', 1: 'b' }), moves: 2, last: 0 };
  const after = { board: board({ 1: 'b', 9: 'b' }), moves: 3, last: 9 };
  assert.deepEqual(plain(boardChange(before, after)), { to: 9, slides: [], captured: [0], flipped: [] });
  assert.equal(boardChange(after, before), null);
  assert.equal(boardChange(before, { ...before, moves: 3, last: undefined }), null);
  assert.equal(boardChange(before, { ...after, moves: 8 }), null);
});

test('table positions map to the nearest intersection and ignore the margin', () => {
  for (const size of [9, 13, 19]) {
    const edge = (size - 1) / 2;
    assert.equal(nearestPoint(0, 0, size), (size * size - 1) / 2);
    assert.equal(nearestPoint(-edge, -edge, size), 0);
    assert.equal(nearestPoint(edge + .4, edge - .4, size), size * size - 1);
    assert.equal(nearestPoint(edge + .6, 0, size), null);
  }
});

test('captured stones stay inside the lid for every board size', () => {
  for (const size of [9, 13, 19]) {
    const radius = 10 / (size + 1) * .475, spots = lidSpots(.92, radius, radius * .42);
    assert.ok(spots.length >= 5);
    assert.ok(spots.every(([x, , z]) => Math.hypot(x, z) + radius <= .92 + 1e-9));
  }
});

test('chess and Janggi moves slide, castle, capture in passing and turn discs over', () => {
  const chess = pieces => Array.from({ length: 64 }, (_, i) => pieces[i] ?? '');
  const move = (before, after, from, to) => plain(boardChange({ board: chess(before), moves: 4 }, { board: chess(after), moves: 5, from, last: to }));
  assert.deepEqual(move({ 52: 'P', 43: 'n' }, { 43: 'P' }, 52, 43), { to: 43, slides: [{ from: 52, to: 43, code: 'P' }], captured: [43], flipped: [] });
  assert.deepEqual(move({ 60: 'K', 63: 'R' }, { 62: 'K', 61: 'R' }, 60, 62).slides, [{ from: 60, to: 62, code: 'K' }, { from: 63, to: 61, code: 'R' }]);
  assert.deepEqual(move({ 28: 'P', 27: 'p' }, { 19: 'P' }, 28, 19).captured, [27]);
  assert.deepEqual(move({ 8: 'P' }, { 0: 'Q' }, 8, 0).slides, [{ from: 8, to: 0, code: 'P' }]);
  assert.deepEqual(plain(boardChange({ board: chess({ 27: 'w', 28: 'b' }), moves: 0 }, { board: chess({ 26: 'b', 27: 'b', 28: 'b' }), moves: 1, last: 26 })), { to: 26, slides: [], captured: [], flipped: [27] });
});

test('pieces beside the board match what was taken, also after a promotion', () => {
  const start = [...'rnbqkbnrpppppppp', ...Array(32).fill(''), ...'PPPPPPPPRNBQKBNR'];
  assert.deepEqual(plain(takenPieces(start, 'chess')), [[], []]);
  const promoted = [...start]; promoted[48] = 'Q'; promoted[1] = '';
  assert.deepEqual(plain(takenPieces(promoted, 'chess')), [['n'], []]);
  assert.deepEqual(plain(takenPieces([...'rneakaenrccpppp', ...'RNEAKAENRCCPPPPP'], 'janggi')), [['p'], []]);
  assert.deepEqual(plain(keepOrder(['p', 'n'], ['q', 'n', 'p', 'p'])), ['p', 'n', 'q', 'p']);
  assert.deepEqual(plain(keepOrder(['p', 'n'], ['n'])), ['n']);
});
