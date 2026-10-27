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
const { createGame, gameReducer: reduce, placeFood, BOARD_SIZE } = exports;
const start = () => reduce(createGame(), { type: "start" });
const tick = state => reduce(state, { type: "tick", random: 0.5 });

test("moving preserves length; eating grows and increases the score", () => {
  let state = tick(start());
  assert.equal(state.snake[0].x, 9);
  assert.equal(state.snake.length, 3);
  for (let i = 0; i < 4; i++) state = tick(state);
  assert.equal(state.score, 10);
  assert.equal(state.best, 10);
  assert.equal(state.snake.length, 4);
  assert.ok(!state.snake.some(p => p.x === state.food.x && p.y === state.food.y));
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

test("pause freezes movement; resume continues; restart resets score and keeps best", () => {
  let state = { ...start(), score: 30, best: 50 };
  state = reduce(state, { type: "pause" });
  assert.equal(tick(state), state);
  assert.equal(reduce(state, { type: "turn", direction: "up" }), state);
  assert.equal(tick(reduce(state, { type: "resume" })).snake[0].x, 9);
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
  const won = tick({ ...start(), snake, direction: "left", food: { x: 0, y: 0 } });
  assert.equal(won.status, "won");
  assert.equal(won.snake.length, BOARD_SIZE ** 2);
  assert.equal(won.food, null);
  assert.equal(tick(won), won);
});
