import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

test("room tab titles use the normalized room code for both waiting and game routes", async () => {
  const exports = {};
  const code = ts.transpileModule(readFileSync(new URL("../app/(main)/rooms/[roomCode]/layout.tsx", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(code, { exports, require: () => ({}) });
  assert.equal((await exports.generateMetadata({ params: Promise.resolve({ roomCode: "abc123" }) })).title, "Perabel | ABC123");
  assert.equal((await exports.generateMetadata({ params: Promise.resolve({ roomCode: "253000000000000001" }) })).title, "Perabel | 253000000000000001");
  assert.equal((await exports.generateMetadata({ params: Promise.resolve({ roomCode: "invalid" }) })).title, "Perabel | 방목록");
});
