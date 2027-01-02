import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

const root = new URL("../", import.meta.url), cache = new Map();
const empty = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : empty), apply: () => empty, construct: () => empty });
function load(name) {
  if (!name.startsWith("@/")) return empty;
  if (cache.has(name)) return cache.get(name);
  const exports = {}, file = [".ts", ".tsx"].map((end) => new URL(name.slice(2) + end, root)).find((url) => existsSync(url));
  cache.set(name, exports);
  if (!file) return exports;
  new Function("exports", "require", ts.transpileModule(readFileSync(file, "utf8"), { fileName: file.pathname, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText)(exports, load);
  return exports;
}
const saved = new Map();
globalThis.localStorage ??= { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => void saved.set(key, value) };
globalThis.window ??= { dispatchEvent() {}, addEventListener() {}, removeEventListener() {} };
const skull = "@/features/perabel/games/skullking/", { clock } = load("@/features/perabel/shared/effects/clock");
const { createSkullSound, scoreNames } = load(`${skull}skull-sound`), { BUSES, soundOf } = load(`${skull}sound/scores`), { TRIMS } = load(`${skull}sound/levels`), { createDesk } = load(`${skull}sound/studio`), { FOLEY } = load(`${skull}sound/foley-map`);
const { settingsFrom, strengths, DEFAULTS } = load(`${skull}sound/settings`), { createVoice, lineOf } = load(`${skull}skull-voice`), { scenarios, heardOf } = load(`${skull}sound/scenarios`);
/** Lets everything that was promised happen. */
const settle = () => new Promise((done) => setTimeout(done, 0));
/** A desk that only remembers what it was asked to play. */
function rig(listening = true) {
  const played = [], ducked = [], live = new Set();
  const mixer = { ready: () => listening, unlock() {}, calm() {}, dispose() {}, duck: (...how) => ducked.push(how), emit(buffer, how) { const one = { buffer, ...how }; played.push(one); live.add(one); return (ms) => { one.faded = ms; live.delete(one); }; } };
  const foley = { load: async () => {}, drop() {} }, sound = createSkullSound(mixer, foley, async (layers) => ({ layers }));
  return { played, ducked, live, mixer, sound };
}
const written = (name, take, more) => soundOf(name).parts.flatMap(([, write]) => { const desk = createDesk(take, more); write(desk); return desk.layers; });

test("every sound is made of warm layers that begin without a click", () => {
  for (const name of scoreNames) {
    const { bus, takes, steps = 1 } = soundOf(name);
    assert.ok(BUSES.includes(bus) && Number.isFinite(TRIMS[name]), name);
    for (let take = 0; take < takes; take++) for (let step = 0; step < steps; step++) for (const calm of [false, true]) {
      const layers = written(name, take, { step, calm });
      if (!soundOf(name).spare) assert.ok(layers.length, `${name} ${take} ${calm}`);
    }
  }
  for (const [piece, [from, length]] of Object.entries(FOLEY)) assert.ok(from >= 0 && length > 0.02, piece);
});
test("what is heard all the time has many takes, and never the same one twice in a row", async () => {
  for (const name of ["red", "blue", "yellow", "black", "pick", "dealt", "press", "bidPick"]) assert.ok(soundOf(name).takes >= 4, name);
  clock.pace(0);
  const { played, sound } = rig(), heard = [];
  for (let i = 0; i < 40; i++) { const before = played.length; sound.play("pick"); clock.step(200); await settle(); heard.push(played.slice(before).map(({ buffer }) => JSON.stringify(buffer.layers)).join()); sound.stop(); }
  assert.ok(heard.every(Boolean));
  for (let i = 1; i < heard.length; i++) assert.notEqual(heard[i], heard[i - 1]);
  assert.ok(new Set(heard).size >= 4);
  clock.pace(1);
});
test("sounds never pile up, what matters less makes room, and it fades instead of breaking off", async () => {
  clock.pace(0);
  const { live, played, sound } = rig();
  for (let i = 0; i < 30; i++) sound.play("won");
  clock.step(3000); await settle();
  assert.ok(sound.count <= 2, "two rewards at most"); assert.ok(live.size <= 2 * soundOf("won").parts.length);
  assert.ok(played.filter((one) => one.faded !== undefined).every(({ faded }) => faded >= 50));
  assert.ok(played.every(({ pan }) => Math.abs(pan) <= 0.25));
  sound.stop(); assert.equal(live.size, 0);
  clock.pace(1);
});
test("nothing is heard after leaving, and nothing is made up for while nobody listens", async () => {
  clock.pace(0);
  const { played, sound } = rig();
  sound.play("king"); clock.step(20); await settle();
  const early = played.length;
  assert.ok(early > 0);
  sound.stop(); clock.step(8000); await settle();
  assert.equal(played.length, early);
  const away = rig(false);
  away.sound.play("king"); clock.step(8000); await settle();
  assert.equal(away.played.length, 0);
  clock.pace(1);
});
test("a mouse that runs over the hand does not rattle", async () => {
  clock.pace(0);
  const { played, sound } = rig();
  for (let i = 0; i < 50; i++) { sound.play("hover"); clock.step(10); await settle(); }
  assert.ok(played.length > 2 && played.length <= 9, `${played.length}`);
  clock.pace(1);
});
test("what was saved stays as it was, and somebody who muted the game still hears nothing", () => {
  assert.deepEqual(settingsFrom(null), DEFAULTS); assert.equal(DEFAULTS.lines, "special");
  assert.deepEqual(settingsFrom({ master: 40, voice: 10, alert: 0, lines: "all", calm: true }), { master: 40, voice: 10, alert: 0, lines: "all", calm: true });
  assert.deepEqual(settingsFrom({ master: 400, voice: "x", lines: "some", calm: 1 }), DEFAULTS);
  assert.deepEqual(strengths(DEFAULTS, 0), { effects: 0, voice: 0, alert: 0 });
  assert.deepEqual(strengths({ ...DEFAULTS, voice: 30 }, 60), { effects: 1, voice: 0.5, alert: 1 });
  assert.deepEqual(strengths({ ...DEFAULTS, master: 0, voice: 30 }, 60), { effects: 0, voice: 0, alert: 0 });
});
test("the announcer calls out now or not at all, and a number never talks over a name", () => {
  clock.pace(0);
  const said = [], aside = [], voice = createVoice({ ready: () => true, yield: (seconds) => aside.push(seconds), mixer: { emit(_, how) { const one = { ...how }; said.push(one); return (ms) => { one.faded = ms; }; } } });
  assert.equal(voice.say({ card: 69 }, "all"), false, "without a recording");
  voice.use({ sampleRate: 1000, getChannelData: () => new Float32Array(60_000).fill(0.2) });
  assert.equal(voice.say({ card: 3 }, "special"), false); assert.equal(voice.say({ card: 69 }, "none"), false);
  assert.equal(voice.say({ card: 69 }, "special"), true); clock.step(200);
  assert.equal(said.length, 1); assert.equal(said[0].from, lineOf({ card: 69 })[0]); assert.deepEqual(aside, [lineOf({ card: 69 })[1]]);
  assert.equal(voice.say({ card: 3 }, "all"), false, "a number waits for nobody and interrupts nobody");
  assert.equal(voice.say({ card: 72 }, "all"), true); assert.ok(said[0].faded >= 50, "another name takes over softly");
  clock.step(3000); assert.equal(said.length, 2, "nothing was kept for later");
  let count = 0;
  for (let i = 0; i < 10; i++) { count += Number(voice.say({ card: i }, "all")); clock.step(200); }
  assert.ok(count >= 3 && count <= 5, `${count} of ten quick numbers`);
  clock.pace(1);
});
test("the situations on the bench only name sounds that exist, and the source of every recording is told", () => {
  assert.equal(scenarios.length, 15);
  for (const { name, moments } of scenarios) for (const moment of moments) { const score = heardOf(moment); if (score) assert.ok(scoreNames.includes(score), `${name}: ${score}`); }
  const credits = readFileSync(new URL("public/audio/skullking/CREDITS.md", root), "utf8");
  for (const word of ["foley.mp3", "CC0", "Kenney", "rubberduck", "transitking"]) assert.match(credits, new RegExp(word));
});
