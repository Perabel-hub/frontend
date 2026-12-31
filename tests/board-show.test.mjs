import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const loaded = {};
function load(name) {
  if (name === 'react') return {};
  if (loaded[name]) return loaded[name];
  const exports = loaded[name] = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`../${name.slice(2)}.ts`, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: load });
  return exports;
}
const base = '@/features/perabel/games/';
const { findThreat } = load(`${base}board/threats`), { nextCall } = load(`${base}board/use-board-call`), { tallyGo } = load(`${base}go/go-count`);
const { janggiReach } = load(`${base}janggi/janggi-moves`), { chessReach } = load(`${base}chess/chess-moves`), { callWaits } = load(`${base}board/show-timing`);
const plain = value => JSON.parse(JSON.stringify(value));
const on = (size, pieces) => Array.from({ length: size }, (_, i) => pieces[i] ?? '');
const match = (type, board, more = {}) => ({ id: 'm', type, phase: 'playing', board, players: ['a', 'b'], turnId: 'b', winnerId: null, legalMoves: [], moves: [{}], ...more });
const sorted = list => [...list].sort((a, b) => a - b);

test('Janggi pieces reach what the rules allow', () => {
  // A cannon needs one piece to jump over, which is never another cannon, and never takes one.
  assert.deepEqual(sorted(janggiReach(on(90, { 0: 'C', 2: 'p', 5: 'r' }), 0)), [3, 4, 5]);
  assert.deepEqual(plain(janggiReach(on(90, { 0: 'C', 2: 'c', 5: 'r' }), 0)), []);
  assert.deepEqual(sorted(janggiReach(on(90, { 0: 'C', 2: 'p', 5: 'c' }), 0)), [3, 4]);
  // A horse and an elephant are blocked by what stands on their way.
  assert.deepEqual(sorted(janggiReach(on(90, { 40: 'N' }), 40)), [21, 23, 29, 33, 47, 51, 57, 59]);
  assert.deepEqual(sorted(janggiReach(on(90, { 40: 'N', 31: 'P' }), 40)), [29, 33, 47, 51, 57, 59]);
  assert.deepEqual(sorted(janggiReach(on(90, { 40: 'E' }), 40)), [11, 15, 19, 25, 55, 61, 65, 69]);
  assert.ok(!janggiReach(on(90, { 40: 'E', 21: 'p' }), 40).includes(11));
  // The palace has diagonals, for the king as well as for a chariot inside it.
  assert.deepEqual(sorted(janggiReach(on(90, { 3: 'k' }), 3)), [4, 12, 13]);
  assert.ok(janggiReach(on(90, { 3: 'R', 23: 'k' }), 3).includes(23));
});

test('a chess pawn attacks sideways and sliding pieces stop at the first one in the way', () => {
  assert.deepEqual(sorted(chessReach(on(64, { 36: 'P' }), 36)), [27, 29]);
  assert.deepEqual(sorted(chessReach(on(64, { 0: 'r', 2: 'P', 16: 'p' }), 0)), [1, 2, 8]);
});

test('an attack that can be answered is a check, and the mate shows every closed way out', () => {
  const check = findThreat(match('janggi', on(90, { 4: 'k', 8: 'R', 76: 'K' })));
  assert.deepEqual(plain(check), { side: 1, king: 4, attackers: [8], mate: false, escapes: [] });
  const board = on(90, { 4: 'k', 0: 'R', 9: 'R', 76: 'K' });
  const mate = findThreat(match('janggi', board, { phase: 'finished', turnId: '', winnerId: 'a' }));
  assert.equal(mate.mate, true);
  assert.deepEqual(sorted(mate.escapes.map(({ at }) => at)), [3, 5, 13]);
  assert.ok(mate.escapes.every(({ by }) => by.length));
  // Resigning while attacked is not a mate.
  assert.equal(findThreat(match('janggi', on(90, { 4: 'k', 8: 'R', 76: 'K' }), { phase: 'finished', turnId: '', winnerId: 'a' })), null);
});

test('chess knows a mate although the match goes on until the king is taken', () => {
  const board = on(64, { 4: 'k', 3: 'q', 5: 'b', 11: 'p', 13: 'Q', 34: 'B', 60: 'K' }), legalMoves = [{ from: 4, to: 13 }, { from: 4, to: 12 }];
  const mate = findThreat(match('chess', board, { legalMoves }));
  assert.equal(mate.mate, true);
  assert.deepEqual(plain(mate.escapes.map(({ at }) => at).sort((a, b) => a - b)), [12, 13]);
  // Without the bishop the king simply takes the queen.
  assert.equal(findThreat(match('chess', on(64, { 4: 'k', 13: 'Q', 60: 'K' }), { legalMoves })).mate, false);
  // Taking the other king first wins, so that is no mate either.
  assert.equal(findThreat(match('chess', on(64, { 4: 'k', 3: 'q', 5: 'b', 11: 'p', 13: 'Q', 34: 'B', 60: 'K', 52: 'r' }), { legalMoves: [...legalMoves, { from: 52, to: 60 }] })).mate, false);
});

test('only a move that was just played is called out', () => {
  const quiet = { id: 'm', moves: 0, threat: null }, threat = { side: 1, king: 4, attackers: [8], mate: false, escapes: [] };
  const g = match('janggi', on(90, { 4: 'k', 76: 'K' }));
  assert.equal(nextCall(g, quiet, threat).kind, 'check');
  assert.equal(nextCall(g, { ...quiet, moves: 1 }, threat), null);
  assert.equal(nextCall(g, { ...quiet, id: 'other' }, threat), null);
  assert.equal(nextCall(g, { ...quiet, moves: 3 }, threat), null);
  assert.equal(nextCall(g, quiet, { ...threat, mate: true }).kind, 'mate');
  // The king was saved: with a quiet move, or by attacking back.
  assert.equal(nextCall(g, { ...quiet, threat: { ...threat, side: 0 } }, null).kind, 'answer');
  assert.deepEqual([nextCall(g, { ...quiet, threat: { ...threat, side: 0 } }, threat)].map(({ kind, answered }) => [kind, answered]), [['check', true]]);
  assert.equal(nextCall({ ...g, type: 'chess' }, { ...quiet, threat: { ...threat, side: 0 } }, null), null);
  assert.equal(nextCall(match('chess', on(64, { 60: 'K' }), { phase: 'finished', winnerId: 'a' }), quiet, null).kind, 'capture');
  assert.equal(nextCall(match('chess', on(64, { 60: 'K', 4: 'k' }), { phase: 'finished', winnerId: 'a' }), quiet, null), null);
  assert.equal(callWaits('mate', { escapes: [1, 2] })[2] - callWaits('mate', { escapes: [] })[2], 600);
});

test('counting Go leaves out dead stones and shared points and adds the komi', () => {
  const board = on(81, {});
  for (let y = 0; y < 9; y++) { board[y * 9 + 3] = 'b'; board[y * 9 + 5] = 'w'; }
  board[0] = 'w';
  const { land, stones, total, board: cleared } = tallyGo({ board, deadStones: [0], width: 9, komi: 6.5 });
  assert.equal(cleared[0], '');
  assert.deepEqual([land[0].length, land[1].length], [27, 27]);
  assert.deepEqual(plain(stones), [9, 9]);
  assert.deepEqual(plain(total), [36, 42.5]);
});
