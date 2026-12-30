import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
// A real module instead of a vm context, where the long simulations would run many times slower.
const load = file => import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64'));
const blocks = await load('../features/perabel/solo/blocks/block-engine.ts');
const rps = await load('../features/perabel/simulation/rps/rps-engine.ts');
const { COLUMNS, ROWS } = blocks;
const plain = value => JSON.parse(JSON.stringify(value));
/** A state with the given bottom rows and piece. '.' is empty. */
function at(rows, piece, more = {}) {
  const board = Array(COLUMNS * ROWS).fill(0);
  rows.forEach((row, i) => [...row].forEach((cell, x) => { if (cell !== '.') board[(ROWS - rows.length + i) * COLUMNS + x] = 1; }));
  return { ...blocks.newGame(1), board, piece, ...more };
}

test('blocks: the same seed deals the same game and every seven blocks are all different', () => {
  let a = blocks.newGame(7);
  assert.deepEqual(plain(a), plain(blocks.newGame(7)));
  const dealt = [a.piece.kind];
  // An endless empty board keeps the deal going.
  while (dealt.length < 21) { a = { ...blocks.play(a, 'drop'), board: Array(COLUMNS * ROWS).fill(0) }; dealt.push(a.piece.kind); }
  for (let i = 0; i < 21; i += 7) assert.deepEqual(dealt.slice(i, i + 7).sort(), [1, 2, 3, 4, 5, 6, 7]);
});
test('blocks: walls stop a block and a turn beside a wall steps aside', () => {
  let state = at([], { kind: 1, turn: 1, x: -2, y: 5 });
  assert.equal(blocks.play(state, 'left'), state);
  state = blocks.play(state, 'turn');
  assert.ok(blocks.pieceCells(state.piece).every(([x]) => x >= 0 && x < COLUMNS));
  assert.equal(state.piece.turn, 2);
  for (let kind = 1; kind <= 7; kind++) {
    let turned = at([], { kind, turn: 0, x: 3, y: 5 });
    for (let i = 0; i < 4; i++) turned = blocks.play(turned, 'turn');
    assert.deepEqual(plain(turned.piece), { kind, turn: 0, x: 3, y: 5 });
  }
});
test('blocks: a drop clears full rows, scores by level and moves the rest down', () => {
  const state = at(['#.........', '########..', '########..'], { kind: 2, turn: 0, x: 8, y: 0 }, { lines: 10 });
  const next = blocks.play(state, 'drop');
  assert.equal(next.lines, 12);
  assert.equal(next.score, 300 * 2 + 16 * 2);
  assert.equal(next.landed, 1);
  assert.deepEqual(plain(next.board.map((cell, i) => cell ? i : -1).filter(i => i >= 0)), [(ROWS - 1) * COLUMNS]);
});
test('blocks: hold works once per block and a full board ends the game', () => {
  const state = blocks.newGame(3), first = state.piece.kind, second = state.queue[0];
  let held = blocks.play(state, 'hold');
  assert.equal(held.held, first); assert.equal(held.piece.kind, second);
  assert.equal(blocks.play(held, 'hold'), held);
  held = blocks.play(blocks.play(held, 'drop'), 'hold');
  assert.equal(held.piece.kind, first);
  let game = state, drops = 0;
  while (!game.over && drops < 100) { game = blocks.play(game, 'drop'); drops++; }
  assert.equal(game.over, true);
  for (const action of ['left', 'turn', 'down', 'drop', 'hold']) assert.equal(blocks.play(game, action), game);
  assert.equal(blocks.fall(game), game);
});

function seeded(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
test('rps: rock beats scissors, scissors beat paper and paper beats rock', () => {
  const [rock, paper, scissors] = [0, 1, 2];
  for (const [winner, loser] of [[rock, scissors], [scissors, paper], [paper, rock]]) {
    assert.equal(rps.beats(winner, loser), true); assert.equal(rps.beats(loser, winner), false); assert.equal(rps.beats(winner, winner), false);
    for (const rule of ['convert', 'remove']) {
      const field = rps.createField(400, 300, 1, rule, seeded(1));
      field.units = [{ kind: loser, x: 100, y: 100, heading: 0, pace: 1 }, { kind: winner, x: 102, y: 100, heading: 0, pace: 1 }];
      rps.step(field, seeded(1));
      assert.equal(rps.survivor(field), winner);
      assert.equal(field.units.length, rule === 'convert' ? 2 : 1);
    }
  }
});
test('rps: every contest stays inside the field and ends with one kind', () => {
  for (const rule of ['convert', 'remove']) {
    for (const [width, height, each] of [[1300, 560, 40], [340, 330, 40], [1300, 560, 5], [340, 330, 100]]) {
      for (let seed = 1; seed <= 3; seed++) {
        const random = seeded(seed), field = rps.createField(width, height, each, rule, random);
        assert.deepEqual(plain(rps.tally(field)), [each, each, each]);
        while (rps.survivor(field) === null && field.steps < 60 * 300) rps.step(field, random);
        assert.notEqual(rps.survivor(field), null, `${rule} ${width}x${height} ${each} seed ${seed}`);
        assert.ok(field.units.every(({ x, y }) => x > -field.radius && y > -field.radius && x < width + field.radius && y < height + field.radius));
        if (rule === 'convert') assert.equal(field.units.length, each * 3);
        if (process.env.RPS_LOG) console.log(rule, width, each, seed, 'winner', rps.survivor(field), 'seconds', Math.round(field.steps / 60));
      }
    }
  }
});
