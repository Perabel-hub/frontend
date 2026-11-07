import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";
const exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/games/poker/gold-transfers.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports });
const { goldTransfers } = exports;
const round = (overrides = {}) => ({ id: "round-1", players: ["a", "b"], gold: { a: 970, b: 970 }, contributed: { a: 30, b: 30 }, ...overrides });
const changes = (previous, next) => JSON.parse(JSON.stringify(goldTransfers(previous, next)));
test("bets use contributions across street resets, and checks produce no transfers", () => {
  assert.deepEqual(changes(round(), round({ gold: { a: 930, b: 970 }, contributed: { a: 70, b: 30 } })), [{ playerId: "a", amount: 40, kind: "bet" }]);
  assert.deepEqual(changes(round(), round({ street: 2, bets: {} })), []);
});
test("a final all-in bet and a split-pot payout in one broadcast retain the actual amounts", () => {
  assert.deepEqual(changes(round(), round({ gold: { a: 1010, b: 990 }, contributed: { a: 50, b: 30 } })), [
    { playerId: "a", amount: 20, kind: "bet" }, { playerId: "a", amount: 60, kind: "payout" }, { playerId: "b", amount: 20, kind: "payout" },
  ]);
});
test("a new round animates only its antes, and repeated settlement cannot pay twice", () => {
  assert.deepEqual(changes(round(), round({ id: "round-2", gold: { a: 960, b: 960 }, contributed: { a: 10, b: 10 } })), [
    { playerId: "a", amount: 10, kind: "bet" }, { playerId: "b", amount: 10, kind: "bet" },
  ]);
  const settled = round({ phase: "reveal", gold: { a: 1030, b: 970 } });
  assert.deepEqual(changes(settled, { ...settled, phase: "finished" }), []);
});
