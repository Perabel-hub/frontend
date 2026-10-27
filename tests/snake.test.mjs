import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

const exports = {};
vm.runInNewContext(ts.transpileModule(
  readFileSync(new URL("../features/snake/snake-engine.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText, { exports });
const { createGame, gameReducer: reduce, placeFood, BOARD_SIZE, getGameSnapshot, serializeGameState } = exports;
const start = () => reduce(createGame(), { type: "start" });
const tick = state => reduce(state, { type: "tick", random: 0.5 });

test("moving preserves length; eating grows and increases the score", () => {
  let state = tick({ ...start(), foods: [{ x: 13, y: 10 }] });
  assert.equal(state.snake[0].x, 9);
  assert.equal(state.snake.length, 3);
  for (let i = 0; i < 4; i++) state = tick(state);
  assert.equal(state.score, 10);
  assert.equal(state.best, 10);
  assert.equal(state.snake.length, 4);
  assert.ok(!state.snake.some(p => p.x === state.foods[0].x && p.y === state.foods[0].y));
});

test("reverse and rapid multiple turns cannot send the snake into itself", () => {
  const state = start();
  assert.equal(reduce(state, { type: "turn", direction: "left" }), state);
  const turned = reduce(state, { type: "turn", direction: "up" });
  assert.equal(reduce(turned, { type: "turn", direction: "left" }), turned);
  const next = tick(turned);
  assert.equal(next.direction, "up");
  assert.equal(next.snake[0].y, 9);
  assert.equal(next.queuedDirection, null);
});

test("walls and occupied body cells end the game", () => {
  for (const [x, y, direction] of [[0, 5, "left"], [19, 5, "right"], [5, 0, "up"], [5, 19, "down"]]) {
    assert.equal(tick({ ...start(), snake: [{ x, y }], direction }).status, "over");
  }
  const state = { ...start(), snake: [{ x: 2, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 2 }, { x: 4, y: 2 }] };
  assert.equal(tick(state).status, "over");
});

test("the vacating tail cell is safe to enter", () => {
  const state = { ...start(), snake: [{ x: 2, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 2 }] };
  const next = tick(state);
  assert.equal(next.status, "running");
  assert.equal(next.snake.length, 4);
  assert.equal(next.snake[0].x, 3);
});

test("restart resets score and keeps best", () => {
  const state = { ...start(), score: 30, best: 50 };
  const restarted = reduce(state, { type: "start" });
  assert.equal(restarted.status, "running");
  assert.equal(restarted.score, 0);
  assert.equal(restarted.best, 50);
  assert.equal(restarted.snake.length, 3);
});

test("food uses the last free cell and filling the board wins", () => {
  const snake = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      if (x !== 0 || y !== 0) snake.push({ x, y });
    }
  }
  for (const random of [0, 0.5, 0.999]) {
    assert.equal(placeFood(snake, random).x, 0);
    assert.equal(placeFood(snake, random).y, 0);
  }
  const won = tick({ ...start(), snake, direction: "left", foods: [{ x: 0, y: 0 }] });
  assert.equal(won.status, "won");
  assert.equal(won.snake.length, BOARD_SIZE ** 2);
  assert.equal(won.foods.length, 0);
  assert.equal(tick(won), won);
});


test("settings control board bounds, speed, and distinct food placement", () => {
  let state = reduce(createGame(), { type: "configure", settings: { boardSize: 8, tickMs: 50, foodCount: 20 } });
  assert.equal(state.status, "ready");
  assert.equal(state.foods.length, 20);
  const occupied = [...state.snake, ...state.foods];
  assert.equal(new Set(occupied.map(p => `${p.x},${p.y}`)).size, occupied.length);
  assert.ok(occupied.every(p => p.x >= 0 && p.x < 8 && p.y >= 0 && p.y < 8));
  state = reduce(state, { type: "start" });
  assert.equal(tick(state).elapsedMs, 50);
  assert.equal(tick({ ...state, snake: [{ x: 7, y: 0 }], direction: "right" }).status, "over");
});

test("eating replenishes only the eaten food and preserves the configured count", () => {
  const state = { ...start(), foods: [{ x: 9, y: 10 }, { x: 1, y: 1 }], settings: { boardSize: 20, tickMs: 180, foodCount: 2 } };
  const next = tick(state);
  assert.equal(next.score, 10);
  assert.equal(next.foods.length, 2);
  assert.ok(next.foods.some(p => p.x === 1 && p.y === 1));
  assert.ok(next.foods.every(food => !next.snake.some(p => p.x === food.x && p.y === food.y)));
});

test("elapsed time freezes at game end and resets on restart or configuration", () => {
  const ended = tick({ ...start(), snake: [{ x: 19, y: 0 }] });
  assert.equal(ended.elapsedMs, 180);
  assert.equal(ended.ticks, 1);
  assert.equal(tick(ended), ended);
  assert.equal(reduce(ended, { type: "start" }).elapsedMs, 0);
  assert.equal(reduce(ended, { type: "configure", settings: ended.settings }).ticks, 0);
  assert.equal(reduce(start(), { type: "tick", random: 0, elapsedMs: 250 }).elapsedMs, 250);
});

test("JSON snapshots contain the complete state and cannot mutate the game", () => {
  const state = tick(start());
  const snapshot = getGameSnapshot(state);
  assert.equal(snapshot.schemaVersion, 1);
  assert.equal(JSON.stringify(snapshot), serializeGameState(state));
  for (const key of Object.keys(state)) assert.ok(key in snapshot);
  snapshot.snake[0].x = -100;
  snapshot.settings.boardSize = 1;
  assert.equal(state.snake[0].x, 9);
  assert.equal(state.settings.boardSize, 20);
});

test("invalid configuration is clamped to supported limits", () => {
  const state = createGame(0, { boardSize: -1, tickMs: Infinity, foodCount: 999 });
  assert.equal(state.settings.boardSize, 8);
  assert.equal(state.settings.tickMs, 180);
  assert.equal(state.settings.foodCount, 20);
});


test("starting and restarting sample food from free cells using the supplied random value", () => {
  const initial = createGame(0, { boardSize: 8, tickMs: 180, foodCount: 20 });
  const first = reduce(initial, { type: "start", random: 0 });
  const last = reduce(first, { type: "start", random: 0.999 });
  assert.notEqual(JSON.stringify(first.foods), JSON.stringify(last.foods));
  assert.equal(JSON.stringify(first), JSON.stringify(reduce(initial, { type: "start", random: 0 })));
  for (const state of [first, last]) {
    assert.equal(state.foods.length, 20);
    assert.equal(new Set(state.foods.map(p => `${p.x},${p.y}`)).size, 20);
    assert.ok(state.foods.every(p => p.x >= 0 && p.x < 8 && p.y >= 0 && p.y < 8));
    assert.ok(state.foods.every(food => !state.snake.some(p => p.x === food.x && p.y === food.y)));
  }
});


test("multiple foods are sampled separately across the board, including configuration", () => {
  const settings = { boardSize: 20, tickMs: 180, foodCount: 20 };
  for (const random of [0, 0.25, 0.5, 0.999]) {
    const state = reduce(createGame(), { type: "configure", settings, random });
    assert.equal(state.foods.length, 20);
    assert.ok(new Set(state.foods.map(p => p.y)).size > 5, "food must not form a row from one reused random sample");
    assert.ok(new Set(state.foods.map(p => p.x)).size > 5);
    assert.equal(new Set(state.foods.map(p => `${p.x},${p.y}`)).size, 20);
    assert.ok(state.foods.every(food => !state.snake.some(p => p.x === food.x && p.y === food.y)));
    assert.equal(JSON.stringify(state), JSON.stringify(reduce(createGame(), { type: "configure", settings, random })));
  }
});
