import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";
const output = ts.transpileModule(readFileSync(new URL("../features/perabel/solo/blocks/block-music.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { createMusic } = await import("data:text/javascript;base64," + Buffer.from(output).toString("base64"));
const instances = [];
globalThis.document = { hidden: false };
globalThis.Audio = class {
  constructor(src) { this.src = src; this.currentTime = 0; this.paused = true; instances.push(this); }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
  removeAttribute() { this.src = ""; }
  load() {}
};
test("preview loops theme tracks, switches player, preserves position on volume change", () => {
  const music = createMusic(true);
  music.play("sea", 35);
  const first = instances.at(-1);
  assert.match(first.src, /coastal-circuit.mp3$/);
  assert.equal(first.loop, true);
  assert.equal(first.volume, .35);
  first.currentTime = 12;
  music.play("sea", 50);
  assert.equal(first.currentTime, 12);
  music.play("dojo", 50);
  const second = instances.at(-1);
  assert.equal(first.paused, true);
  assert.equal(first.src, "");
  assert.match(second.src, /bamboo-rhythm.mp3$/);
  assert.equal(second.paused, false);
  music.pause();
  assert.equal(second.paused, true);
  music.dispose();
  assert.equal(second.src, "");
});
test("missing preview falls back and never restarts after pause", () => {
  const music = createMusic(true);
  music.play("lodge", 45);
  const failed = instances.at(-1);
  music.pause();
  failed.onerror();
  const fallback = instances.at(-1);
  assert.match(fallback.src, /prism-drift.mp3$/);
  assert.equal(fallback.paused, true);
  music.play("lodge", 45);
  assert.equal(instances.at(-1), fallback);
  assert.equal(fallback.paused, false);
  music.play("lodge", 0);
  assert.equal(fallback.paused, true);
  music.dispose();
});
test("production never requests private preview audio", () => {
  const music = createMusic(false);
  music.play("deep", 100);
  assert.match(instances.at(-1).src, /prism-drift.mp3$/);
  music.dispose();
});
