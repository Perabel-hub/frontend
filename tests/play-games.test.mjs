import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
// A real module instead of a vm context, where the long simulations would run many times slower.
const source = file => ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const address = code => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
const load = file => import(address(source(file)));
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
  assert.equal(next.score, 300 * 2 + (ROWS - 2) * 2);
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
  for (const [mode, target] of [['sprint20', 20], ['sprint40', 40], ['sprint100', 100]]) {
    const start = at(['###....###'], { kind: 1, turn: 0, x: 3, y: -1 }, { lines: target - 1, mode });
    const win = blocks.play(blocks.advanceClock(start, 900.25), 'drop');
    assert.equal(win.over, true);
    assert.equal(win.lines, target);
    assert.equal(win.elapsed, 900.25);
    assert.equal(blocks.advanceClock(win, 950), win);
  }
});

const lines = board => Array.from({ length: ROWS }, (_, y) => board.slice(y * COLUMNS, (y + 1) * COLUMNS));

test('blocks: every rising row has exactly one empty cell, in a random column', () => {
  const gaps = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const rows = lines(blocks.newGame(seed, 'dig').board);
    assert.equal(rows.slice(0, -blocks.RISING_ROWS).flat().some(Boolean), false);
    for (const row of rows.slice(-blocks.RISING_ROWS)) {
      assert.equal(row.filter(cell => cell === blocks.RISING).length, COLUMNS - 1);
      gaps.add(row.indexOf(0));
    }
  }
  assert.equal(gaps.size, COLUMNS, 'the empty cell can be in any column');
  const start = blocks.newGame(15, 'dig');
  assert.deepEqual(blocks.advanceClock(start, 1000), { ...start, elapsed: 1000 }, 'time alone adds no rows');
});

test('blocks: each cleared rising row is replaced by a new one, rows of the player are not', () => {
  const own = '####.#####', rising = '8888.88888';
  for (const [rows, risen] of [[[own], 0], [[rising], 1], [[own, rising], 1], [[rising, rising, rising, rising], 4]]) {
    const board = rows.join('').split('').map(cell => cell === '.' ? 0 : cell === '8' ? 8 : 1);
    const start = at([], { kind: 1, turn: 1, x: 2, y: 0 }, { mode: 'dig', board: [...Array(COLUMNS * ROWS - board.length).fill(0), ...board], lines: 10 });
    const next = blocks.play(start, 'drop');
    assert.equal(next.lines, 10 + risen, 'only rows from below count towards the 100');
    assert.equal(next.risen, risen);
    assert.equal(next.board.length, COLUMNS * ROWS);
    const after = lines(next.board).filter(row => row.includes(8));
    assert.equal(after.length, risen);
    for (const row of after) assert.equal(row.filter(cell => cell === 0).length, 1);
  }
});

/** Drops every block where it leaves the fewest holes. It does not look ahead. */
function bestDrop(game) {
  let best, least = Infinity;
  for (let turn = 0; turn < 4; turn++) for (let x = -2; x < COLUMNS; x++) {
    const piece = { ...game.piece, turn, x };
    if (!blocks.pieceCells(piece).every(([cx, cy]) => cx >= 0 && cx < COLUMNS && (cy < 0 || !game.board[cy * COLUMNS + cx]))) continue;
    const next = blocks.play({ ...game, piece }, 'drop'), rows = lines(next.board);
    let cost = next.over && next.lines < 100 ? 1e6 : -3 * next.cleared.length - 8 * next.risen, before = 0;
    for (let cx = 0; cx < COLUMNS; cx++) {
      const top = rows.findIndex(row => row[cx]), high = top < 0 ? 0 : ROWS - top;
      cost += high * .5 + (cx ? Math.abs(high - before) * .35 : 0);
      before = high;
      for (let y = top; top >= 0 && y < ROWS; y++) if (!rows[y][cx]) cost += rows[y].includes(8) ? .6 : 4;
    }
    if (cost < least) [best, least] = [next, cost];
  }
  return best ?? blocks.play(game, 'drop');
}
// This player hardly digs, so half of the way already lies behind them.
test('blocks: a careful player can finish the last 50 of the 100 rising lines, and the clock then stops', () => {
  let won = 0;
  for (let seed = 1; seed <= 6 && !won; seed++) {
    let game = { ...blocks.newGame(seed, 'dig'), lines: 50 };
    for (let i = 0; i < 2400 && !game.over; i++) game = bestDrop(game);
    if (game.lines < 100) continue;
    won++;
    assert.equal(game.over, true);
    assert.equal(blocks.advanceClock(game, 90), game);
  }
  assert.ok(won, 'the mode can be won');
});

const layouts = await import(address(source('../features/perabel/solo/blocks/arcade/layout.ts')
  .replace('@/features/perabel/solo/blocks/block-engine', address(source('../features/perabel/solo/blocks/block-engine.ts')))));
test('blocks: the windows of the 3D cabinet lie inside its front and never overlap', () => {
  assert.equal(layouts.layoutFor(1000, 700), layouts.wide);
  assert.equal(layouts.layoutFor(390, 560), layouts.tall);
  for (const layout of [layouts.wide, layouts.tall]) {
    const panes = [layout.board, layout.hold, layout.next, layout.score];
    assert.deepEqual([layout.board.w, layout.board.h].map(Math.round), [COLUMNS, ROWS]);
    panes.forEach((a, i) => {
      assert.ok(Math.abs(a.x) + a.w / 2 < layout.w / 2 && Math.abs(a.y) + a.h / 2 < layout.h / 2);
      for (const b of panes.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) > (a.w + b.w) / 2 || Math.abs(a.y - b.y) > (a.h + b.h) / 2);
    });
  }
});
test('blocks: rows on the cabinet travel from where they were', () => {
  const falls = layouts.rowTravel([ROWS - 1], 0), rises = layouts.rowTravel([ROWS - 2], 1);
  assert.deepEqual([...falls.slice(0, 2), falls[ROWS - 1]], [0, -1, -1]);
  assert.deepEqual([...rises.slice(-4)], [0, 0, 1, 1], 'the row under the gap moves up and a new one follows');
});

/** A piece that turns into place with `action`, wherever the kicks let it start from. */
function turnedInto(board, target, action) {
  const from = (target.turn + (action === 'turn' ? 3 : action === 'counter' ? 1 : 2)) % 4;
  for (let dy = -3; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const piece = { ...target, turn: from, x: target.x + dx, y: target.y + dy }, start = at([], piece, { board });
    if (!blocks.pieceCells(piece).every(([x, y]) => x >= 0 && x < COLUMNS && y >= 0 && y < ROWS && !board[y * COLUMNS + x])) continue;
    const next = blocks.play(start, action);
    if (next !== start && JSON.stringify(next.piece) === JSON.stringify(target)) return next;
  }
}
/** Full rows at the bottom with room for one piece. */
function moldOf(target, rows, more = []) {
  const board = Array(COLUMNS * (ROWS - rows)).fill(0).concat(Array(COLUMNS * rows).fill(1));
  for (const [x, y] of blocks.pieceCells(target)) board[y * COLUMNS + x] = 0;
  for (const [x, y] of more) board[y * COLUMNS + x] = 1;
  return board;
}
test('petris: a T turned under an overhang scores a T-spin double, and one dropped into place does not', () => {
  const target = { kind: 3, turn: 2, x: 3, y: ROWS - 3 }, board = moldOf(target, 2, [[3, ROWS - 3]]);
  const spun = turnedInto(board, target, 'turn');
  assert.deepEqual(blocks.spinOf(spun), { kind: 3, mini: false });
  const next = blocks.play(spun, 'drop');
  assert.deepEqual([next.lines, next.score, next.spin, next.chained], [2, 1200, { kind: 3, mini: false }, false]);
  const again = blocks.play({ ...spun, strong: next.strong, lines: 0 }, 'drop');
  assert.deepEqual([again.score, again.chained], [1800, true]);
  const fallen = blocks.play({ ...spun, twist: 0 }, 'drop');
  assert.deepEqual([fallen.score, fallen.spin], [300, null]);
});
test('petris: S, Z, J, L and I count as spins when they are turned into a place they cannot leave', () => {
  const targets = [{ kind: 7, turn: 2, x: 3, y: ROWS - 3 }, { kind: 6, turn: 2, x: 3, y: ROWS - 3 }];
  for (const target of targets) {
    const spun = ['turn', 'counter'].map(action => turnedInto(moldOf(target, 2), target, action)).find(Boolean);
    assert.ok(spun, `piece ${target.kind} can be turned in`);
    const next = blocks.play(spun, 'drop');
    assert.deepEqual([next.spin, next.lines, next.score], [{ kind: target.kind, mini: false }, 2, 1200]);
  }
  for (const kind of [1, 4, 5]) {
    const piece = blocks.landing({ board: Array(COLUMNS * ROWS).fill(0), piece: { kind, turn: 0, x: 3, y: 2 } });
    const roof = blocks.pieceCells(piece).map(([x, y]) => [x, y - 1]).filter(([x, y]) => !blocks.pieceCells(piece).some(([a, b]) => a === x && b === y));
    const stuck = at([], piece, { board: moldOf(piece, 2, roof), twist: 1 });
    assert.equal(blocks.spinOf(stuck)?.kind, kind);
    assert.equal(blocks.spinOf({ ...stuck, board: Array(COLUMNS * ROWS).fill(0) }), null, 'a loose piece is no spin');
  }
});
test('petris: a move after the turn ends the spin, and a square never spins', () => {
  const state = at([], { kind: 3, turn: 0, x: 3, y: 5 });
  const turned = blocks.play(state, 'turn');
  assert.deepEqual([turned.twist, turned.turns], [1, 0], 'a turn in the air must not hold the block up');
  for (const action of ['left', 'right', 'down']) assert.equal(blocks.play(turned, action).twist, 0);
  assert.equal(blocks.fall(turned).twist, 0);
  assert.equal(blocks.play(turned, 'drop').spin, null);
  assert.equal(blocks.play(turned, 'drop').turns, 0);
  let low = { ...state, piece: blocks.landing(state) };
  for (let i = 0; i < 60; i++) low = blocks.play(low, 'turn');
  assert.ok(low.turns >= blocks.MOST_TURNS);
  for (let i = 0; i < 8; i++) {
    const next = blocks.play(low, 'turn');
    assert.ok(next.piece.y >= low.piece.y, 'a block that used up its turns is not lifted again');
    low = next;
  }
  const square = { kind: 2, turn: 0, x: 4, y: ROWS - 2 };
  assert.equal(blocks.spinOf(at([], square, { board: moldOf(square, 2, [[4, ROWS - 3], [5, ROWS - 3]]), twist: 1 })), null);
});
const calls = await import(address(source('../features/perabel/solo/blocks/block-calls.ts')
  .replace('@/features/perabel/solo/blocks/block-engine', address(source('../features/perabel/solo/blocks/block-engine.ts')))));
test('petris: techniques are called by name', () => {
  const call = (spin, count, chained = false, combo = 1, perfect = false) => calls.callOf({ spin, cleared: Array(count).fill(0), chained, combo, perfect }, text => text);
  assert.equal(call(null, 3), null);
  assert.deepEqual(call(null, 4), { name: '페트리스!', extra: '', grand: false });
  assert.deepEqual(call({ kind: 3, mini: false }, 2, true), { name: 'T스핀 더블', extra: '연속 기술', grand: false });
  assert.equal(call({ kind: 3, mini: true }, 1).name, 'T스핀 미니 싱글');
  assert.equal(call({ kind: 7, mini: false }, 0), null, 'a spin that clears nothing is not called out');
  assert.equal(call(null, 1, false, 4).name, '4 콤보');
  assert.deepEqual(call(null, 4, false, 2, true), { name: '퍼펙트 클리어!', extra: '페트리스! · 2 콤보', grand: true });
});
const { createWobble } = await import(address(source('../features/perabel/solo/blocks/arcade/wobble.ts')));
test('petris: a blow makes jelly tremble through its neighbours, and then it lies still', () => {
  const wobble = createWobble(4, 4, { fixed: true });
  wobble.fill((column, row) => row > 1 && column < 3);
  assert.equal(wobble.step(1 / 60), false);
  wobble.push((column, row) => row === 2 && column < 2 ? [0, -10] : [0, 0]);
  let far = 0, steps = 0;
  while (wobble.step(1 / 60) && steps < 600) {
    steps++;
    far = Math.max(far, Math.abs(wobble.corners(2, 2, [])[1]));
    const low = wobble.corners(0, 3, []), empty = wobble.corners(3, 0, []);
    assert.deepEqual([low[5], low[7], low[4], ...empty].map(Math.abs), Array(11).fill(0), 'the floor, the wall and empty cells stay');
  }
  assert.ok(steps > 10 && steps < 300, `${steps} steps`);
  assert.ok(far > .01);
});
const { createFluid } = await import(address(source('../features/perabel/solo/blocks/arcade/fluid.ts')));
test('petris: water falls, spreads over the ground without passing through it, and drains away', () => {
  const fluid = createFluid(300, [0, -34, 0], (spot, at) => {
    if (spot[at + 1] > 0) return false;
    spot[at + 1] = 0;
    return true;
  });
  fluid.pour(Array.from({ length: 400 }, (_, i) => ({ x: i % 10 * .3, y: 6 + Math.floor(i / 100) * .3, z: Math.floor(i / 10) % 10 * .3, vx: 0, vy: 0, vz: 0, color: [1, 1, 1], wait: 0 })));
  assert.equal(fluid.count, 300, 'never more than there is room for');
  let steps = 0, wide = 0;
  while (fluid.step(1 / 60) && steps < 400) {
    steps++;
    const spots = fluid.spot.subarray(0, fluid.count * 3);
    assert.ok(spots.every(Number.isFinite));
    for (let i = 0; i < spots.length; i += 3) { assert.ok(spots[i + 1] >= -1); wide = Math.max(wide, Math.abs(spots[i] - 1.35)); }
  }
  assert.ok(steps > 40 && steps < 260, `${steps} steps`);
  assert.ok(wide > 2.5 && wide < 40, `${wide} wide`);
  fluid.pour([{ x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, color: [1, 1, 1], wait: 0 }]);
  fluid.dry();
  assert.equal(fluid.step(1 / 60), false);
});

const kata = await import(address(source('../features/perabel/solo/blocks/arcade/kata.ts')));
test('petris: water is heavy and hardly rises, even when many drops are pressed together', () => {
  const fluid = createFluid(200, [0, -36, 0], (spot, at) => {
    if (spot[at + 1] > 0) return false;
    spot[at + 1] = 0;
    return true;
  });
  fluid.pour(Array.from({ length: 200 }, (_, i) => ({ x: i % 5 * .1, y: 4 + Math.floor(i / 25) * .1, z: Math.floor(i / 5) % 5 * .1, vx: 0, vy: -1, vz: 0, color: [1, 1, 1], wait: 0 })));
  let top = 0;
  while (fluid.step(1 / 60)) for (let i = 1; i < fluid.count * 3; i += 3) top = Math.max(top, fluid.spot[i]);
  assert.ok(top < 5.6, `${top} high`);
});
test('petris: the samurai meets every full row with his blade and ends with the sword in its sheath', () => {
  const heights = [14, 10, 7, 5], end = kata.whole(heights.length);
  heights.forEach((height, cut) => {
    assert.deepEqual(kata.cutting(heights.length, kata.meets(cut)), { cut, t: .5 });
    // Half way through the cut the blade points at the board and reaches the height of the row there.
    const { grip, blade } = kata.sweep(cut, height, 1 - .5 ** (1 / 2.2));
    assert.ok(Math.abs(blade[0]) < 1e-9 && blade[2] > .9);
    assert.ok(Math.abs(grip[1] + blade[1] / blade[2] * 9 - height) < .01);
  });
  assert.ok(kata.clearAfter(4) > kata.meets(3) && kata.clearAfter(4) < 480, 'nobody waits for him');
  assert.equal(kata.cutting(4, kata.clearAfter(4)), null);
  let before = kata.pose(heights, 0);
  assert.deepEqual(before.grip.map(part => +part.toFixed(6)), kata.rest.grip.map(part => +part.toFixed(6)));
  for (let now = 4; now <= end + 8; now += 4) {
    const next = kata.pose(heights, now), far = Math.hypot(...next.grip.map((part, axis) => part - before.grip[axis]));
    assert.ok([...next.grip, ...next.blade, next.sink, next.lean, next.turn].every(Number.isFinite));
    assert.ok(far < 4, `his hand jumps ${far} at ${now}`);
    before = next;
  }
  assert.equal(before, kata.rest);
});
const { createHalves } = await import(address(source('../features/perabel/solo/blocks/arcade/halves.ts')
  .replace('"three"', JSON.stringify(import.meta.resolve('three')))
  .replace('"@/features/perabel/solo/blocks/block-engine"', JSON.stringify(address(source('../features/perabel/solo/blocks/block-engine.ts'))))
  .replace('"@/features/perabel/solo/blocks/arcade/kata"', JSON.stringify(address(source('../features/perabel/solo/blocks/arcade/kata.ts'))))));
test('petris: rows cut while the last ones still fall never need more blocks than there is room for', () => {
  const meshes = [], halves = createHalves({ add: mesh => meshes.push(mesh) }, false);
  const rows = [0, 1, 2, 3].map(y => ({ y, cells: Array(COLUMNS).fill(1) }));
  let most = 0;
  for (let clear = 0; clear < 6; clear++) {
    halves.cut(rows, 0, 0);
    for (let now = 0; now < 200; now += 16) {
      halves.step(16);
      for (const mesh of meshes) if (mesh.isInstancedMesh) {
        most = Math.max(most, mesh.count);
        assert.ok(mesh.count <= mesh.instanceMatrix.count, `${mesh.count} blocks, room for ${mesh.instanceMatrix.count}`);
      }
    }
  }
  assert.ok(most > 40, `${most} at once`);
});
test('petris: a spin that clears no row is worth nothing', () => {
  const target = { kind: 3, turn: 2, x: 3, y: ROWS - 3 }, board = moldOf(target, 2, [[3, ROWS - 3]]);
  for (const up of [1, 2, 3]) board[(ROWS - up) * COLUMNS + 9] = 0;
  const spun = turnedInto(board, target, 'turn');
  assert.ok(blocks.spinOf(spun));
  const next = blocks.play(spun, 'drop');
  assert.deepEqual([next.lines, next.score, next.spin], [0, 0, null]);
});
test('petris: clears in a row are counted, and an empty board is a perfect clear', () => {
  const long = { kind: 1, turn: 0, x: 3, y: -1 };
  let state = blocks.play(at(['###....###', '###.##..##'], long), 'drop');
  assert.deepEqual([state.combo, state.perfect], [1, false]);
  state = blocks.play({ ...state, ...at(['###....###'], long), combo: state.combo }, 'drop');
  assert.deepEqual([state.combo, state.perfect], [2, true]);
  state = blocks.play({ ...state, piece: long }, 'drop');
  assert.deepEqual([state.combo, state.perfect], [0, false]);
});

test('petris: the best of a race is the shortest time, that of every other mode the most points', () => {
  const { isBetter } = blocks;
  assert.equal(isBetter('sprint40', 60), true); assert.equal(isBetter('sprint40', 59, 60), true); assert.equal(isBetter('sprint40', 61, 60), false);
  for (const mode of ['marathon', 'blitz2']) { assert.equal(isBetter(mode, 61, 60), true); assert.equal(isBetter(mode, 59, 60), false); }
  assert.equal(isBetter('dig', 0), false, 'a race that was not finished does not count');
});

test('petris: a game ends only when a new block has no room, however high the others lie', () => {
  const { OPEN, HIDDEN, FIELD } = blocks;
  assert.deepEqual([FIELD, ROWS, ROWS + HIDDEN], [20, 22, 40]);
  // Every new block enters in the open rows over the field.
  for (let kind = 1; kind <= 7; kind++) {
    const { piece, over } = blocks.play({ ...blocks.newGame(1), held: kind }, 'hold');
    assert.equal(over, false);
    assert.ok(blocks.pieceCells(piece).every(([x, y]) => x >= 3 && x < 7 && y >= 0 && y < OPEN));
  }
  // Blocks that reach over the field, or the full field itself, are no end while the next one has room.
  const sides = Array.from({ length: FIELD }, () => '###....##.');
  for (const rows of [sides.slice(1), sides]) {
    const next = blocks.play(at(rows, { kind: 2, turn: 0, x: 0, y: 0 }), 'drop');
    assert.equal(next.over, false, 'it may lie over the field, in full or in part');
    assert.equal(next.landed, 1);
  }
  // Even through the top of what is seen, as long as the middle is free.
  const tower = blocks.play(at([...sides, '..........', '..........'].map(() => '###....##.'), { kind: 1, turn: 1, x: -2, y: -4 }), 'drop');
  assert.deepEqual([tower.over, tower.above.filter(Boolean).length], [false, 4]);
  // Block out: the next block overlaps what lies in its place.
  const high = Array.from({ length: FIELD + 1 }, (_, y) => (y ? '..........' : '...#......'));
  const next = kind => blocks.play({ ...at(high, { kind: 2, turn: 0, x: 8, y: 5 }), queue: [kind, 1, 2, 3, 4, 5, 6, 7] }, 'drop').over;
  assert.deepEqual([next(1), next(3), next(6)], [true, true, true]);
  assert.equal(next(2), false, 'the square enters beside it');
  // So does a held one.
  assert.equal(blocks.play({ ...at(high, { kind: 2, turn: 0, x: 8, y: 5 }), held: 1 }, 'hold').over, true);
});
test('petris: the endless mode grows faster with rows and with time, the others only with rows', () => {
  const { levelOf, fallDelay, newGame } = blocks;
  assert.deepEqual(['marathon', 'blitz1'].map(mode => levelOf({ ...newGame(1, mode), lines: 25 })), [3, 3]);
  assert.deepEqual(['marathon', 'sprint100', 'dig'].map(mode => levelOf({ ...newGame(1, mode), lines: 10, elapsed: 130 })), [4, 2, 2]);
  for (let level = 1; level < 20; level++) assert.ok(fallDelay(level + 1) < fallDelay(level));
});
test('petris: a game against the clock ends on time and not before', () => {
  for (const [mode, seconds] of [['blitz1', 60], ['blitz2', 120], ['blitz5', 300]]) {
    const start = blocks.newGame(1, mode), late = blocks.advanceClock(start, seconds - .01), end = blocks.advanceClock(late, seconds + 7);
    assert.deepEqual([late.over, blocks.isWon(late)], [false, false]);
    assert.deepEqual([end.over, blocks.isWon(end), end.elapsed], [true, true, seconds]);
    assert.equal(blocks.play(end, 'drop'), end);
  }
  const endless = blocks.advanceClock(blocks.newGame(1, 'marathon'), 1e5);
  assert.deepEqual([endless.over, blocks.isWon({ ...endless, lines: 500 })], [false, false]);
});
const page = await import(address(source('../features/perabel/solo/blocks/arcade/menu-page.ts').replace('@/features/perabel/solo/blocks/block-engine', address(source('../features/perabel/solo/blocks/block-engine.ts')))));
test('petris: every plate of the menu lies on the board beside the others, however many there are', () => {
  const row = (count, of, tall) => Array.from({ length: count }, () => ({ of, tall })), none = { label: '', praise: '', stats: [] };
  const full = { label: 'a', praise: 'b', stats: [['a', '1'], ['b', '2']] };
  for (const menu of [{ ...full, items: [...row(2, 2, 2.3), ...row(4, 1, 2.6), ...row(1, 1, 1.8)] }, { ...none, items: [...row(9, 3, 1.9), ...row(3, 1, 2.3), ...row(2, 2, 2)] }, { ...none, items: [...row(8, 2, 3.8), ...row(1, 1, 1.7)] }, { ...full, items: row(3, 1, 3) },
    { ...none, logo: true, items: [...row(3, 1, 3.1), ...row(2, 2, 2.9)] }, { ...none, result: ['a', '1'], stats: [['b', '2']], items: row(2, 1, 3) }, { ...none, items: [...row(8, 1, 2), ...row(1, 1, 1.7)] }, { ...none, items: [...row(11, 1, 1.55), ...row(1, 1, 1.9), ...row(1, 1, 1.7)] }]) {
    const { head, plates } = page.arrange(menu);
    assert.equal(plates.length, menu.items.length);
    assert.ok(head.y + head.h / 2 < ROWS / 2);
    plates.forEach((a, i) => {
      assert.ok(a.h > 1.1 && Math.abs(a.x) + a.w / 2 < COLUMNS / 2 && Math.abs(a.y) + a.h / 2 < ROWS / 2 && a.y + a.h / 2 <= head.y - head.h / 2 + 1e-9);
      for (const b of plates.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) > (a.w + b.w) / 2 || Math.abs(a.y - b.y) > (a.h + b.h) / 2);
    });
  }
  const keys = [...row(9, 3, 1.9), ...row(3, 1, 2.3), ...row(2, 2, 2)], go = (at, dx, dy) => page.neighbour(keys, at, dx, dy);
  assert.deepEqual([go(-1, 0, 1), go(1, 0, 1), go(7, 0, 1), go(11, 0, 1), go(13, 0, 1), go(0, -1, 0), go(0, 0, -1)], [0, 4, 9, 13, 2, 13, 12]);
  const slide = { value: 30, min: 0, max: 300, step: 5 };
  assert.deepEqual([page.shareOf(slide), page.valueAt(slide, .101), page.valueAt(slide, -3), page.valueAt(slide, 4)], [.1, 30, 0, 300]);
});
test('petris: rows pushed up over the top are kept and come down again, and a clear saves a full board', () => {
  const { HIDDEN } = blocks, above = Array(HIDDEN * COLUMNS).fill(0);
  above[above.length - COLUMNS] = 5;
  const rows = [...Array.from({ length: ROWS - 1 }, () => '#..#......'), '#########.'];
  const start = at(rows, { kind: 1, turn: 1, x: 7, y: ROWS - 4 }, { above, queue: [1, 2, 3, 4, 5, 6, 7] }), state = blocks.play(start, 'drop');
  assert.deepEqual(plain(state.cleared), [ROWS - 1]);
  assert.equal(state.board[0], 5, 'the hidden row has come down');
  assert.equal(state.over, false, 'right after a clear the next block enters above what is in its way');
  assert.ok(blocks.pieceCells(state.piece).every(([, y]) => y < 1));
  assert.equal(blocks.play({ ...start, piece: { kind: 2, turn: 0, x: 8, y: 9 } }, 'drop').over, true, 'without a clear it is the end');
});
test('petris: at the end of its slider the soft drop reaches the ground at once, and the block stays loose', () => {
  const input = controls.createRepeater(), moves = [], config = { ...controls.defaults, speed: controls.INSTANT }, move = (action, count) => moves.push([action, count]);
  input.press('key', 'down', 0, config, move);
  input.tick(1, config, move);
  assert.deepEqual(moves, [['down', Infinity], ['down', Infinity]]);
  let state = blocks.newGame(5);
  for (let next; (next = blocks.play(state, 'down')) !== state;) state = next;
  assert.deepEqual([state.landed, blocks.isGrounded(state)], [0, true]);
  assert.notEqual(blocks.play(state, 'left'), state);
});
const sparks = await import(address(source('../features/perabel/shared/effects/sparks.ts')));
const shows = await import(address(source('../features/perabel/solo/blocks/block-shows.ts')
  .replace('"@/features/perabel/solo/blocks/block-engine"', JSON.stringify(address(source('../features/perabel/solo/blocks/block-engine.ts'))))
  .replace('"@/features/perabel/solo/blocks/arcade/kata"', JSON.stringify(address(source('../features/perabel/solo/blocks/arcade/kata.ts'))))));
const places = ['arcade', 'sea', 'dojo', 'space', 'retro', 'cafe', 'deep', 'lodge'];
test('petris: every place clears rows in its own way, stronger with every row, and is done quickly', () => {
  const full = count => Array.from({ length: count }, (_, i) => ({ row: 17 - i, cells: Array(COLUMNS).fill(1 + i) }));
  const thrown = (place, show, share = 1) => { const all = []; shows.play(place, show, share, spark => all.push(spark)); return all; };
  const signs = new Set(), own = ['space', 'retro', 'deep'];
  for (const place of places) {
    // These three break their rows with the particles of `arcade/fx/themes`, which petris-shows.test.mjs looks at.
    if (own.includes(place)) { assert.equal(thrown(place, { kind: 'clear', rows: full(4) }).length, 0, place); continue; }
    const [one, four] = [1, 4].map(count => thrown(place, { kind: 'clear', rows: full(count) }));
    assert.ok(four.length > one.length, place);
    assert.ok(four.length <= 900, `${place}: ${four.length}`);
    assert.ok(thrown(place, { kind: 'clear', rows: full(4) }, .35).length < four.length, `${place} spares a slow device`);
    for (const spark of [...four, ...thrown(place, { kind: 'combo', combo: 9 }), ...thrown(place, { kind: 'start' }), ...thrown(place, { kind: 'grand' })]) {
      assert.ok(sparks.sparkLooks.includes(spark.look), place);
      assert.ok((spark.wait ?? 0) + spark.life < 3.5, `${place}: ${spark.look} stays ${spark.life}`);
      assert.ok([spark.x, spark.y, spark.vx, spark.vy, spark.size].every(Number.isFinite), place);
    }
    signs.add([...new Set(four.map(({ look, color }) => look + color))].sort().join());
  }
  assert.equal(signs.size, places.length - own.length);
  assert.equal(shows.warmth(1), 0);
  assert.ok(shows.warmth(3) < shows.warmth(6));
});
test('effects: a spark falls, and the air slows it down', () => {
  const thrown = { x: 0, y: 0, vx: 4, vy: 0 };
  assert.ok(Math.abs(sparks.sparkAt({ ...thrown, fall: 10 }, 1, 0).y + 5) < 1e-9);
  assert.ok(sparks.sparkAt({ ...thrown, drag: 2 }, 1, 0).x < sparks.sparkAt(thrown, 1, 0).x);
});
test('effects: a spring swings over its goal and comes to rest, however slow the pictures are', async () => {
  const { createSpring } = await import(address(source('../features/perabel/shared/effects/spring.ts')));
  for (const step of [1 / 240, 1 / 60, 1 / 12]) {
    const spring = createSpring(900, 26);
    spring.goal = 1;
    let most = 0, steps = 0;
    while (spring.step(step) && steps++ < 2000) most = Math.max(most, spring.at);
    assert.ok(most > 1 && most < 2, `${step}: ${most}`);
    assert.equal(spring.at, 1);
  }
});
test('effects: a slow device gives up effects first, then flying things and pixels', async () => {
  const { createPace } = await import(address(source('../features/perabel/shared/effects/quality.ts')));
  let left = 1, sized = 0;
  const pace = createPace({ wanted: 16, slow: 28, most: 1e6, least: 2e5, spare: () => left-- > 0, onPixels: () => { sized++; } });
  const run = gap => { for (let i = 0; i < 40; i++) pace.note(gap, pace.pixels); };
  run(16);
  assert.deepEqual([pace.crowd, pace.pixels, sized], [1, 1e6, 0]);
  run(50);
  assert.ok(pace.crowd < 1);
  assert.equal(pace.pixels, 1e6);
  for (let i = 0; i < 20; i++) run(50);
  assert.deepEqual([pace.crowd, pace.pixels], [.35, 2e5]);
  assert.ok(sized > 0);
});
test('effects: particles that wrap around the pool all reach the device', async () => {
  const { createSparks } = await import(address(source('../features/perabel/shared/effects/spark-system.ts')
    .replace('"three"', JSON.stringify(import.meta.resolve('three')))
    .replace('"@/features/perabel/shared/effects/sparks"', JSON.stringify(address(source('../features/perabel/shared/effects/sparks.ts'))))));
  const meshes = [], system = createSparks({ add: mesh => meshes.push(mesh) }, { most: 40 });
  const spark = { look: 'dot', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 1, life: 9, color: '#fff' }, places = meshes[0].geometry.getAttribute('born').count;
  for (let i = 0; i < places - 2; i++) system.add(spark);
  system.step(.01);
  for (let i = 0; i < 4; i++) system.add(spark);
  system.step(.01);
  const [range] = meshes[0].geometry.getAttribute('born').updateRanges;
  assert.deepEqual([range.start, range.count], [0, places * 4]);
});

test('Petris migrates old controls without enabling audio for muted players', t => {
  const { music, ambience, ...legacy } = controls.defaults;
  const saved = { ...legacy, volume: 0, keys: { ...legacy.keys, left: 'KeyJ' } };
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => JSON.stringify(saved) } });
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  });
  assert.deepEqual(controls.readControls(), { ...saved, ambience: 0, music: 0 });
  saved.volume = ambience;
  assert.deepEqual(controls.readControls(), { ...saved, ambience, music });
});
/** The same player as in `src/petris/replay.spec.ts` of the backend. */
function bestPlace(state) {
  let found = { turns: 0, side: 0, cost: Infinity };
  for (let turns = 0; turns < 4; turns++) {
    let turned = state;
    for (let i = 0; i < turns; i++) turned = blocks.play(turned, "turn");
    for (let side = -6; side <= 6; side++) {
      let moved = turned;
      for (let i = 0; i < Math.abs(side); i++) moved = blocks.play(moved, side < 0 ? "left" : "right");
      const after = blocks.play({ ...moved, piece: blocks.landing(moved) }, "drop");
      let cost = -after.cleared.length * 8;
      const tops = Array.from({ length: 10 }, (_, x) => { let y = 0; while (y < 22 && !after.board[y * 10 + x]) y++; for (let d = y; d < 22; d++) if (!after.board[d * 10 + x]) cost += 9; return 22 - y; });
      tops.forEach((top, x) => { cost += top * .6 + (x ? Math.abs(top - tops[x - 1]) : 0); });
      if (cost < found.cost) found = { turns, side, cost };
    }
  }
  return found;
}
test('petris: the rules are the ones the server plays by', () => {
  // When these numbers change, the rules changed: copy the engine to the backend and raise `RULES` in both places.
  let state = blocks.newGame(7, 'marathon'), at = 0;
  for (; !state.over; state = blocks.play(state, 'drop')) {
    at += 40;
    state = blocks.advanceClock(state, at / 100);
    if (state.over || state.landed >= 60) continue;
    const { turns, side } = bestPlace(state);
    for (let i = 0; i < turns; i++) state = blocks.play(state, 'turn');
    for (let i = 0; i < Math.abs(side); i++) state = blocks.play(state, side < 0 ? 'left' : 'right');
  }
  assert.deepEqual([state.score, state.lines, state.landed], [6376, 22, 70]);
});
test('petris: a game is written down with the time since the move before', async () => {
  const { createRecord } = await load('../features/perabel/solo/blocks/block-record.ts'), record = createRecord();
  assert.equal(record.empty, true);
  record.add('left', 3, .4); record.add('turn', 1, .4); record.add('gravity', 1, 1.4); record.add('drop', 1, 1.5);
  assert.equal(record.end(2), 'L14*3T0G2sXaE1e');
  record.clear();
  assert.equal(record.empty, true);
});
