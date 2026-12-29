import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/perabel/games/go/scene/go-scene-state.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports });
const { landedMove, nearestPoint, lidSpots } = exports;
const plain = value => JSON.parse(JSON.stringify(value));
const board = stones => Array.from({ length: 81 }, (_, i) => stones[i] ?? '');

test('a new stone reports what it captured; undo, pass and reconnects do not animate', () => {
  const before = { board: board({ 0: 'w', 1: 'b' }), moves: 2, last: 0 };
  const after = { board: board({ 1: 'b', 9: 'b' }), moves: 3, last: 9 };
  assert.deepEqual(plain(landedMove(before, after)), { to: 9, captured: [0] });
  assert.equal(landedMove(after, before), null);
  assert.equal(landedMove(before, { ...before, moves: 3, last: undefined }), null);
  assert.equal(landedMove(before, { ...after, moves: 8 }), null);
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
