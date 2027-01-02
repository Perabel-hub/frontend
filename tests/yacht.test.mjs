import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

/** One module of yacht, without what it imports. */
function load(name) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(`../features/perabel/games/yacht/${name}.tsx`, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } });
  const exports = {};
  new Function("exports", "require", outputText)(exports, () => ({}));
  return exports;
}
const { finest } = load("yacht-show"), { places } = load("yacht-places");

test("the finest combination is the one that is celebrated", () => {
  assert.equal(finest([6, 6, 6, 6, 6]), "yacht");
  assert.equal(finest([6, 2, 4, 3, 5]), "largeStraight");
  assert.equal(finest([5, 4, 3, 2, 1]), "largeStraight");
  assert.equal(finest([3, 1, 3, 3, 3]), "fourKind");
  assert.equal(finest([2, 5, 2, 5, 5]), "fullHouse");
  assert.equal(finest([4, 4, 1, 3, 2]), "smallStraight");
  assert.equal(finest([6, 5, 1, 4, 3]), "smallStraight");
  for (const dice of [[1, 2, 3, 5, 6], [2, 2, 2, 5, 6], [1, 1, 3, 3, 6]]) assert.equal(finest(dice), null);
});

test("everybody is listed by points, and the same points share a place", () => {
  assert.deepEqual(places([120, 200, 120, 90]).map(({ seat, place }) => [seat, place]), [[1, 1], [0, 2], [2, 2], [3, 4]]);
  assert.deepEqual(places([57]), [{ seat: 0, score: 57, place: 1 }]);
});
