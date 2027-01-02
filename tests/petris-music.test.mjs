import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { afterEach, beforeEach, test } from "node:test";
import ts from "typescript";

const base = new URL("../features/perabel/solo/blocks/", import.meta.url), loaded = {};
function load(name) {
  const path = name.replace("@/features/perabel/solo/blocks/", "");
  if (path.endsWith(".json")) return { default: JSON.parse(readFileSync(new URL(path, base), "utf8")) };
  if (loaded[path]) return loaded[path];
  const exports = loaded[path] = {};
  new Function("exports", "require", ts.transpileModule(readFileSync(new URL(`${path}.ts`, base), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(exports, load);
  return exports;
}
const { createMusic, localPreviewEnabled } = load("block-music"), { scores, noteCut, pulseCut, climb, fullness } = load("sound/score"), { createBand } = load("sound/band");

let asked, missing, nodes, contexts;
const settle = () => new Promise(resolve => setTimeout(resolve, 8));
const songs = () => nodes.filter(node => node.loop), sounding = () => songs().filter(node => node.playing && !node.ends);
const originals = {};
const param = () => ({ value: 0, setTargetAtTime(value) { this.value = value; }, setValueCurveAtTime(curve) { this.value = curve.at(-1); }, cancelScheduledValues() {} });
class Node { gain = param(); threshold = param(); knee = param(); ratio = param(); attack = param(); release = param(); constructor(_, options = {}) { this.options = options; } connect(next) { return next; } disconnect() {} start(at, from, long) { Object.assign(this, { playing: true, at, from, long }); } stop(at) { this.ends = at; } }
class Source extends Node { constructor(context, options) { super(context, options); nodes.push(this); } }
beforeEach(() => {
  asked = []; missing = new Set(); nodes = []; contexts = [];
  const fakes = {
    document: { hidden: false }, window: {}, GainNode: Node, AudioBufferSourceNode: Source,
    fetch: async url => { asked.push(url = url.split("?")[0]); return { ok: ![...missing].some(part => url.includes(part)), arrayBuffer: async () => url }; },
    AudioContext: class {
      currentTime = 0; state = "running"; destination = {}; gains = [];
      constructor() { contexts.push(this); }
      createGain() { const gain = new Node(); this.gains.push(gain); return gain; }
      createDynamicsCompressor() { return new Node(); }
      createBufferSource() { return new Source(); }
      async decodeAudioData(data) { return data; }
      async resume() { this.state = "running"; } async suspend() { this.state = "suspended"; } async close() { this.state = "closed"; }
    },
  };
  for (const [name, value] of Object.entries(fakes)) { originals[name] = Object.getOwnPropertyDescriptor(globalThis, name); Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); }
});
afterEach(() => { for (const [name, old] of Object.entries(originals)) { if (old) Object.defineProperty(globalThis, name, old); else delete globalThis[name]; } });

test("every place has a long song that goes round inside its file, and sounds to join in", async () => {
  for (const [theme, { seconds, bars, bpm, starts, order, chords, groove, answer, pulse }] of Object.entries(scores)) {
    for (const [name, long] of [[theme, seconds], [`${theme}-kit`, groove.length * 2 + 3 + 14 + 1]]) {
      const file = new URL(`../public/audio/petris/${name}.mp3`, import.meta.url);
      assert.ok(existsSync(file), name);
      // Frames of 417 bytes, each 1152 samples long, with a quarter of a second more on both sides
      assert.ok(Math.abs(statSync(file).size / 417 * 1152 / 44100 - long - .5) < .1, `${name} is as long as it says`);
    }
    assert.ok(seconds > 180 && seconds < 300 && Math.abs(bars * 240 / bpm - seconds) < .001, theme);
    assert.equal(order.length, bars); assert.ok([...order].every(c => chords[Number.parseInt(c, 36)]));
    assert.ok(starts.length > 3 && starts.every(bar => bar < bars)); assert.ok([...groove.map(([line]) => line), answer, pulse].every(line => line.length === 16));
    const music = createMusic(false);
    music.play(theme, 50); await settle();
    const [node] = sounding();
    assert.deepEqual(asked.slice(-2), [`/audio/petris/${theme}.mp3`, `/audio/petris/${theme}-kit.mp3`]);
    assert.ok(Math.abs(node.loopEnd - node.loopStart - seconds) < 1e-9);
    assert.ok(starts.some(bar => Math.abs(node.from - node.loopStart - bar * seconds / bars) < 1e-9), "a game comes in at the beginning of a part");
    music.dispose(); nodes.length = 0;
  }
});
test("a pause keeps the place in the song, and the next game goes on with it", async () => {
  const music = createMusic(false);
  music.play("sea", 40); await settle();
  music.pause(); await new Promise(resolve => setTimeout(resolve, 180));
  assert.equal(contexts[0].state, "suspended");
  music.play("sea", 40);
  assert.equal(contexts[0].state, "running"); assert.equal(songs().length, 1);
  music.dispose(); assert.equal(contexts[0].state, "closed");
});
test("a quick change of place plays only the last one, a later one gives way slowly", async () => {
  const music = createMusic(false);
  music.play("sea", 40); music.play("deep", 40); await settle();
  assert.equal(sounding().length, 1); assert.equal(sounding()[0].buffer, "/audio/petris/deep.mp3");
  music.play("cafe", 40); await settle();
  assert.equal(songs().length, 2); assert.ok(songs()[0].ends > 1); assert.equal(sounding()[0].buffer, "/audio/petris/cafe.mp3");
  music.dispose();
});
test("a missing song gives way to the older track, and silence asks for nothing", async () => {
  missing.add("lodge");
  const music = createMusic(false);
  music.play("lodge", 0); await settle(); assert.equal(asked.length, 0);
  music.play("lodge", 45); await settle();
  assert.equal(sounding()[0].buffer, "/audio/petris/prism-drift.mp3"); assert.equal(sounding()[0].loopEnd, undefined);
  music.feel({ combo: 12, danger: true, near: true }); music.cheer(true); music.finish(true);
  music.dispose();
});
test("private preview tracks are only asked for when they are switched on", async () => {
  assert.equal(localPreviewEnabled(), false);
  const open = createMusic(false); open.play("cafe", 50); await settle(); open.dispose();
  assert.ok(!asked.some(url => url.includes("local-preview")));
  const own = createMusic(true); own.play("cafe", 50); await settle(); own.dispose();
  assert.equal(asked.at(-1), "/audio/petris/local-preview/cafe-combo.mp3");
});
test("notes of the song are cut from the right place and stay in tune", () => {
  for (const [theme, score] of Object.entries(scores)) {
    const first = score.groove.length * 2;
    for (let root = 0; root < 12; root++) { const { at, rate } = pulseCut(score, root), key = [36, 40, 44][at - first] + 12 * Math.log2(rate); assert.ok(Math.abs(((key - root) % 12 + 12) % 12) < 1e-9 || Math.abs(((key - root) % 12 + 12) % 12 - 12) < 1e-9, theme); assert.ok(Math.abs(Math.log2(rate)) < .35); }
    for (const chord of score.chords) for (const key of climb(chord, score.low, 8)) { const { at, rate } = noteCut(score, key); assert.ok(Math.abs(score.low + (at - first - 3) / 2 * 3 + 12 * Math.log2(rate) - key) < 1e-9); assert.ok(chord.includes(key % 12)); }
  }
});
test("more players join with a series of clears, and leave one after the other", () => {
  assert.deepEqual([0, 2, 3, 5, 7, 10, 30].map(fullness), [0, 0, 1, 2, 3, 4, 4]);
  const score = scores.arcade, context = { currentTime: 0, createGain: () => new Node() }, bar = score.seconds / score.bars, band = createBand(context, {}, {}, score, () => 0);
  const during = bars => { const from = nodes.length; for (let i = 0; i < bars * 20; i++) { context.currentTime += bar / 20; band.tick(); } return nodes.length - from; };
  assert.equal(during(4), 0);
  band.feel({ combo: 3, danger: false, near: false }); const some = during(4);
  band.feel({ combo: 11, danger: false, near: false }); const many = during(4);
  assert.ok(some > 20 && many > some * 1.5);
  // All of them are played at their time, never late.
  assert.ok(nodes.every(({ at }, i) => !i || at >= nodes[i - 1].at - .2));
  band.feel({ combo: 0, danger: false, near: false }); assert.ok(during(3) > 0, "not all at once"); during(9); assert.equal(during(4), 0);
  band.feel({ combo: 0, danger: true, near: false }); assert.ok(during(4) > 8, "a low pulse when it gets tight");
  band.feel({ combo: 0, danger: false, near: false }); during(3); assert.equal(during(3), 0);
  // After a long rest nothing is made up for.
  band.feel({ combo: 3, danger: false, near: false }); during(2); const from = nodes.length; context.currentTime += 30; band.tick(); assert.ok(nodes.length - from < 12);
});
test("a dig never shows a board before the one that is played", () => {
  const page = readFileSync(new URL("../features/perabel/solo/blocks/block-game.tsx", import.meta.url), "utf8");
  assert.match(page, /dealing \? EMPTY : board/);
});
