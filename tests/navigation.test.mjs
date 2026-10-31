import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as icons from "lucide-react";

function load(path, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(
    readFileSync(new URL(path, import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  ).outputText, {
    exports,
    require: name => {
      if (name in dependencies) return dependencies[name];
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return exports;
}
const gamesModule = load("../config/games.ts");
const { isActiveRoute, navigationItems } = load("../config/navigation.ts", { "./games": gamesModule, "lucide-react": icons });

test("active navigation respects segment boundaries", () => {
  assert.equal(isActiveRoute("/", "/"), true);
  assert.equal(isActiveRoute("/perabel", "/"), false);
  assert.equal(isActiveRoute("/perabel", "/perabel"), true);
  assert.equal(isActiveRoute("/perabel/scores", "/perabel"), true);
  assert.equal(isActiveRoute("/perabel-other", "/perabel"), false);
});

test("registered games have unique identities, working route files, and one menu entry", () => {
  const { games } = gamesModule;
  assert.equal(new Set(games.map(game => game.id)).size, games.length);
  assert.equal(new Set(games.map(game => game.href)).size, games.length);
  for (const game of games) {
    assert.ok(existsSync(new URL(`../app/(main)${game.href}/page.tsx`, import.meta.url)), `Missing route for ${game.id}`);
    assert.equal(navigationItems.filter(item => item.href === game.href).length, 1);
  }
});

 test("snake is removed from the game catalog", () => { assert.equal(gamesModule.games.some(game => game.id === "snake"), false); });
