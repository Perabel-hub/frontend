import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";

const exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/games/gomoku/gomoku-clock.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports });
const { gomokuElapsedMs, gomokuRemainingSeconds, gomokuReconnectDeadline, formatGomokuElapsed, gomokuClockOffset } = exports;

test("play time corrects a device clock ahead or behind the server", () => {
  const game = { startedAt: 1000, serverNow: 91000 };
  for (const deviceNow of [991000, 21000]) {
    const offset = gomokuClockOffset(game, deviceNow);
    assert.equal(gomokuElapsedMs(game, deviceNow + offset), 90000);
    assert.equal(gomokuElapsedMs(game, deviceNow + 5000 + offset), 95000);
  }
});

test("the paused turn clock uses the server timestamp independently of reconnect grace", () => {
  const game = { endsAt: 61000, pausedAt: 11000 };
  assert.equal(gomokuRemainingSeconds(game, 60, 500000), 50);
  assert.equal(gomokuReconnectDeadline({ a: 31000, b: 45000 }), 31000);
  assert.equal(gomokuRemainingSeconds({ ...game, pausedAt: 0 }, 60, 500000), 60);
  assert.equal(gomokuReconnectDeadline({}), null);
});

test("play time excludes pauses, survives takebacks, and stops at the end of a game", () => {
  const game = { id: "before-undo", startedAt: 1000, pausedDurationMs: 10000 };
  assert.equal(gomokuElapsedMs(game, 31000), 20000);
  assert.equal(gomokuElapsedMs({ ...game, pausedAt: 21000 }, 60000), 10000);
  assert.equal(gomokuElapsedMs({ ...game, id: "after-undo" }, 31000), 20000);
  assert.equal(gomokuElapsedMs({ ...game, finishedAt: 31000 }, 90000), 20000);
  assert.equal(gomokuElapsedMs({ ...game, pausedAt: 21000, finishedAt: 81000 }, 90000), 10000);
  assert.equal(gomokuElapsedMs({}, 90000), null);
  assert.equal(formatGomokuElapsed(90000), "01:30");
  assert.equal(formatGomokuElapsed(3661000), "1:01:01");
});
