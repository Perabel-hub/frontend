import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
// A real module instead of a vm context, where the long simulations would run many times slower.
const load = file => import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64'));
const blocks = await load('../features/perabel/solo/blocks/block-engine.ts');
const controls = await load('../features/perabel/solo/blocks/block-controls.ts');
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
  assert.deepEqual(next.cleared, [ROWS - 2, ROWS - 1]);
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

test('blocks: five previews stay in order across bag boundaries and holds', () => {
  let game = blocks.newGame(42);
  for (let i = 0; i < 40; i++) {
    const preview = game.queue.slice(0, 5);
    assert.equal(preview.length, 5);
    if (i % 3 === 0) {
      const empty = game.held === null;
      game = blocks.play(game, 'hold');
      if (!empty) assert.deepEqual(game.queue.slice(0, 5), preview);
      else assert.equal(game.piece.kind, preview[0]);
    }
    const expected = game.queue.slice(0, 5);
    game = { ...blocks.play(game, 'drop'), board: Array(COLUMNS * ROWS).fill(0) };
    assert.deepEqual([game.piece.kind, ...game.queue.slice(0, 4)], expected);
  }
});

test('blocks: inverse and half turns work for all shapes, including at the floor', () => {
  for (let kind = 1; kind <= 7; kind++) {
    const game = at([], { kind, turn: 0, x: 3, y: 5 });
    const left = blocks.play(game, 'counter');
    assert.equal(left.piece.turn, 3);
    assert.deepEqual(blocks.play(left, 'turn').piece, game.piece);
    assert.equal(blocks.play(game, 'flip').piece.turn, 2);
    assert.deepEqual(blocks.play(blocks.play(game, 'flip'), 'flip').piece, game.piece);
    const grounded = { ...game, piece: blocks.landing(game) };
    for (const action of ['turn', 'counter', 'flip']) {
      const next = blocks.play(grounded, action);
      assert.notEqual(next, grounded);
      assert.ok(blocks.pieceCells(next.piece).every(([, y]) => y < ROWS));
    }
  }
});

test('blocks: bindings swap without losing an action and restart can be remapped', () => {
  const keys = controls.bind(controls.defaults.keys, 'drop', 'KeyC');
  assert.equal(keys.hold, 'Space');
  assert.equal(keys.drop, 'KeyC');
  assert.equal(new Set(Object.values(keys)).size, 9);
  assert.equal(controls.bind(keys, 'restart', 'KeyC').drop, 'KeyR');
  for (const code of [ 'Escape', 'Tab', 'ControlLeft']) assert.equal(controls.bindable(code), false);
  for (const code of [...Object.values(keys), 'ShiftLeft', 'KeyX']) assert.equal(controls.bindable(code), true);
});

test('blocks: independent DAS, ARR and soft drop clocks catch up and stop on release', () => {
  const input = controls.createRepeater(), moves = [];
  const config = { ...controls.defaults, das: 100, arr: 20, speed: 20 };
  const move = (action, n) => moves.push([action, n]);
  input.press('key', 'left', 0, config, move);
  input.press('touch', 'down', 0, config, move);
  input.tick(99, config, move);
  assert.deepEqual(moves.splice(0), [['left', 1], ['down', 1], ['down', 1]]);
  input.tick(100, config, move);
  input.tick(149, config, move);
  assert.deepEqual(moves.splice(0), [['left', 1], ['down', 1], ['left', 2]]);
  input.release('touch', 149, config, move);
  input.press('other', 'right', 150, config, move);
  input.tick(249, config, move);
  input.release('other', 250, config, move);
  input.tick(350, { ...config, arr: 0 }, move);
  input.reset();
  input.tick(500, config, move);
  assert.deepEqual(moves, [['right', 1], ['left', 1], ['left', Infinity]]);
});

function seeded(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
const settings = (more = {}) => ({ each: 40, rule: 'convert', movement: 'chase', shape: 'full', ...more });
const unit = (kind, x, y, heading = 0) => ({ kind, x, y, heading, pace: 1, changed: -Infinity });
/** How far a unit reaches past the edge of its map. */
function outside(field, { x, y }) {
  if (field.shape === 'circle') { const circle = rps.circleOf(field.width, field.height); return Math.hypot(x - circle.x, y - circle.y) - circle.r; }
  return Math.max(-x, -y, x - field.width, y - field.height);
}
test('rps: rock beats scissors, scissors beat paper and paper beats rock', () => {
  const [rock, paper, scissors] = [0, 1, 2];
  for (const [winner, loser] of [[rock, scissors], [scissors, paper], [paper, rock]]) {
    assert.equal(rps.beats(winner, loser), true); assert.equal(rps.beats(loser, winner), false); assert.equal(rps.beats(winner, winner), false);
    for (const rule of ['convert', 'remove']) {
      const field = rps.createField(400, 500, settings({ each: 1, rule }), seeded(1));
      field.units = [unit(loser, 200, 200), unit(winner, 202, 200)];
      rps.step(field, seeded(1));
      assert.equal(rps.survivor(field), winner);
      assert.equal(field.units.length, rule === 'convert' ? 2 : 1);
      assert.deepEqual([field.meetings.length, field.meetings[0].winner, field.meetings[0].loser], [1, winner, loser]);
    }
  }
});
test('rps: every movement, map and rule stays inside and ends with one kind', () => {
  for (const movement of ['chase', 'bounce', 'wander', 'flock']) for (const shape of ['full', 'circle']) for (const rule of ['convert', 'remove']) {
    for (const [width, height, each] of [[1440, 900, 40], [390, 780, 40], [1920, 1080, 5]]) for (let seed = 1; seed <= 2; seed++) {
      const random = seeded(seed), field = rps.createField(width, height, settings({ each, rule, movement, shape }), random);
      const name = `${movement} ${shape} ${rule} ${width}x${height} ${each} seed ${seed}`;
      assert.deepEqual(plain(rps.tally(field)), [each, each, each]);
      while (rps.survivor(field) === null && field.steps < 60 * 300) {
        rps.step(field, random);
        field.meetings.length = 0;
        if (field.steps % 60 === 0) assert.ok(field.units.every(one => outside(field, one) < field.radius), name);
      }
      assert.notEqual(rps.survivor(field), null, name);
      if (rule === 'convert') assert.equal(field.units.length, each * 3);
      if (process.env.RPS_LOG) console.log(name, 'winner', rps.survivor(field), 'seconds', Math.round(field.steps / 60));
    }
  }
});
test('rps: bouncing units fly straight and turn back at the edge of both maps', () => {
  for (const shape of ['full', 'circle']) {
    const field = rps.createField(900, 900, settings({ each: 1, movement: 'bounce', shape }), seeded(1));
    const y = rps.circleOf(900, 900).y;
    field.units = [unit(0, 450, y)];
    rps.step(field); assert.equal(field.units[0].heading, 0); assert.equal(field.units[0].y, y);
    while (field.units[0].heading === 0 && field.steps < 1000) rps.step(field);
    assert.ok(Math.cos(field.units[0].heading) < -.999, shape);
  }
});
test('rps: a change of map or window brings everyone back inside', () => {
  const random = seeded(4), field = rps.createField(1440, 900, settings({ movement: 'wander' }), random);
  field.shape = 'circle';
  for (let i = 0; i < 300; i++) rps.step(field, random);
  assert.ok(field.units.every(one => outside(field, one) < field.radius));
  rps.resizeField(field, 390, 780);
  assert.ok(field.units.every(one => outside(field, one) < field.radius));
});

test('blocks: races continue beyond old limits and freeze on completion', () => {
  for (const [mode, target] of [['sprint', 40], ['marathon', 100]]) {
    const start = at(['###....###'], { kind: 1, turn: 0, x: 3, y: -1 }, { lines: target - 1, mode });
    const win = blocks.play(blocks.advanceClock(start, 900.25), 'drop');
    assert.equal(win.over, true);
    assert.equal(win.lines, target);
    assert.equal(win.elapsed, 900.25);
    assert.equal(blocks.advanceClock(win, 950), win);
  }
});

test('blocks: rising starts with seven rows and elapsed time alone never adds rows', () => {
  const start = blocks.newGame(15, 'rising');
  assert.equal(start.board.slice(0, -7 * COLUMNS).some(Boolean), false);
  for (let i = ROWS - 7; i < ROWS; i++) {
    assert.equal(start.board.slice(i * COLUMNS, (i + 1) * COLUMNS).filter(Boolean).length, 6);
  }
  assert.deepEqual(blocks.advanceClock(start, 1000), { ...start, elapsed: 1000 });
  assert.equal(blocks.play(start, 'drop').board.filter(Boolean).length, 46);
});

test('blocks: rising replaces exactly the cleared rows and stops the clock at 100', () => {
  for (const count of [1, 2, 3, 4]) {
    const start = at(Array(count).fill('####.#####'), { kind: 1, turn: 1, x: 2, y: 0 },
      { mode: 'rising', lines: 96, elapsed: 73 });
    const next = blocks.play(start, 'drop');
    assert.equal(next.lines, 96 + count);
    assert.equal(next.board.length, COLUMNS * ROWS);
    assert.equal(next.board.filter(Boolean).length, count * 6 + 4 - count);
    for (let i = ROWS - count; i < ROWS; i++) {
      assert.equal(next.board.slice(i * COLUMNS, (i + 1) * COLUMNS).filter(x => x === 8).length, 6);
    }
    assert.equal(next.over, count === 4);
    if (next.over) assert.equal(blocks.advanceClock(next, 90).elapsed, 73);
  }
});

test('blocks: rising supports a full 100-line run with a four-cell well', () => {
  let game = blocks.newGame(17, 'rising');
  for (let i = 1; i <= 100; i++) {
    game = blocks.play({ ...game, piece: { kind: 1, turn: 0, x: 3, y: -1 } }, 'drop');
    assert.equal(game.lines, i);
    assert.equal(game.over, i === 100);
  }
});
