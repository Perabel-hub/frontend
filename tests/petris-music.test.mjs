import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { afterEach, beforeEach, test } from "node:test";
import ts from "typescript";

const exports = {};
new Function("exports", ts.transpileModule(readFileSync(new URL("../features/perabel/solo/blocks/block-music.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(exports);
const { createMusic, localPreviewEnabled, songs } = exports;

let asked, missing, nodes, contexts;
const settle = () => new Promise(resolve => setTimeout(resolve, 5));
const playing = () => nodes.filter(node => node.playing);
const originals = {};
beforeEach(() => {
  asked = []; missing = new Set(); nodes = []; contexts = [];
  const fakes = {
    document: { hidden: false },
    fetch: async url => { asked.push(url); return { ok: ![...missing].some(part => url.includes(part)), arrayBuffer: async () => url }; },
    AudioContext: class {
      currentTime = 0; state = "running"; destination = {};
      constructor() { contexts.push(this); }
      createGain() { return this.gain = { gain: { value: 0, setTargetAtTime(value) { this.value = value; } }, connect() {} }; }
      createBufferSource() { const node = { connect() {}, disconnect() {}, start(_, at) { node.playing = true; node.from = at; }, stop() { node.playing = false; } }; nodes.push(node); return node; }
      async decodeAudioData(data) { return data; }
      async resume() { this.state = "running"; } async suspend() { this.state = "suspended"; } async close() { this.state = "closed"; }
    },
  };
  for (const [name, value] of Object.entries(fakes)) { originals[name] = Object.getOwnPropertyDescriptor(globalThis, name); Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); }
});
afterEach(() => { for (const [name, old] of Object.entries(originals)) { if (old) Object.defineProperty(globalThis, name, old); else delete globalThis[name]; } });

test("every place has a song that goes round inside its file", async () => {
  for (const [theme, long] of Object.entries(songs)) {
    const file = new URL(`../public/audio/petris/${theme}.mp3`, import.meta.url);
    assert.ok(existsSync(file), theme);
    // 160 kbit in a second, with a quarter of a second more on both sides
    assert.ok(Math.abs(statSync(file).size / 20_000 - long - .5) < .25, `${theme} is as long as it says`);
    const music = createMusic(false);
    music.play(theme, 50); await settle();
    const [node] = playing();
    assert.equal(asked.at(-1), `/audio/petris/${theme}.mp3`);
    assert.ok(node.loop && node.from === node.loopStart && Math.abs(node.loopEnd - node.loopStart - long) < 1e-9);
    music.dispose(); nodes.length = 0;
  }
});
test("a pause keeps the place in the song, a new game begins it again", async () => {
  const music = createMusic(false);
  music.play("sea", 40); await settle();
  music.pause(); await new Promise(resolve => setTimeout(resolve, 180));
  assert.equal(contexts[0].state, "suspended");
  music.play("sea", 40);
  assert.equal(contexts[0].state, "running"); assert.equal(nodes.length, 1); assert.equal(contexts[0].gain.gain.value, .4);
  music.play("sea", 40, true);
  assert.equal(nodes.length, 2); assert.equal(playing().length, 1); assert.equal(asked.length, 1);
  music.dispose(); assert.equal(contexts[0].state, "closed");
});
test("a quick change of place plays only the last one", async () => {
  const music = createMusic(false);
  music.play("sea", 40); music.play("deep", 40); await settle();
  assert.equal(playing().length, 1); assert.equal(playing()[0].buffer, "/audio/petris/deep.mp3");
  music.dispose();
});
test("a missing song gives way to the older track, and silence asks for nothing", async () => {
  missing.add("lodge");
  const music = createMusic(false);
  music.play("lodge", 0); await settle(); assert.equal(asked.length, 0);
  music.play("lodge", 45); await settle();
  assert.equal(playing()[0].buffer, "/audio/petris/prism-drift.mp3"); assert.equal(playing()[0].loopEnd, undefined);
  music.dispose();
});
test("private preview tracks are only asked for when they are switched on", async () => {
  assert.equal(localPreviewEnabled(), false);
  const open = createMusic(false); open.play("cafe", 50); await settle(); open.dispose();
  assert.ok(!asked.some(url => url.includes("local-preview")));
  const own = createMusic(true); own.play("cafe", 50); await settle(); own.dispose();
  assert.equal(asked.at(-1), "/audio/petris/local-preview/cafe-combo.mp3");
});
test("a dig never shows a board before the one that is played", () => {
  const page = readFileSync(new URL("../features/perabel/solo/blocks/block-game.tsx", import.meta.url), "utf8");
  assert.match(page, /dealing \? EMPTY : board/);
});
