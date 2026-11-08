import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";
const exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/games/poker/betting.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports });
const { bettingOptions, tableOpponents } = exports;
const game = { gold: { a: 990 }, currentBet: 100, bets: { a: 20 }, street: 0, minRaise: 100, canRaise: true };
test("percentage raises include the outstanding call and respect the minimum", () => {
  assert.equal(bettingOptions(game, "a", 25).amount, 247);
  assert.equal(bettingOptions(game, "a", 0).amount, 180);
  assert.equal(bettingOptions(game, "a", 100).amount, 990);
});
test("short all-ins and call-only turns never suggest spending more than the stack", () => {
  assert.equal(bettingOptions({ ...game, gold: { a: 120 } }, "a", 25).amount, 120);
  assert.equal(bettingOptions({ ...game, gold: { a: 50 } }, "a", 100).canRaise, false);
  assert.equal(bettingOptions({ ...game, canRaise: false }, "a", 100).canRaise, false);
});
test("the viewer sits alone at the near edge and other players keep their clockwise order", () => {
  assert.deepEqual(Array.from(tableOpponents(["a", "b"], "b")), ["a"]);
  assert.deepEqual(Array.from(tableOpponents(["a", "b", "c", "d"], "c")), ["d", "a", "b"]);
  assert.deepEqual(Array.from(tableOpponents(["a", "b"], "watcher")), ["a", "b"]);
});
