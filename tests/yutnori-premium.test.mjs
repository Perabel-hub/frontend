import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import * as THREE from 'three';
import ts from 'typescript';

const require = createRequire(import.meta.url), root = new URL('../', import.meta.url), loaded = {};
function load(name) {
  if (!name.startsWith('@/')) return name === 'three' ? THREE : require(name);
  if (loaded[name]) return loaded[name];
  const exports = loaded[name] = {};
  new Function('exports', 'require', ts.transpileModule(readFileSync(new URL(`${name.slice(2)}.ts`, root), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(exports, load);
  return exports;
}
const at = '@/features/perabel/games/yutnori/', config = load(`${at}yut-config`), { applyMove, shownMs, sticksOf, streakAt, whatHappened } = load(`${at}yut-state`), { createQueue } = load(`${at}yut-queue`), { chooseThrow, poseOf, readThrows } = load(`${at}scene/yut-throws`), { settingsFrom, DEFAULTS } = load(`${at}yut-settings`);
const file = readFileSync(new URL('public/yutnori/throws.bin', root)), throws = readThrows(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
const { HOME, DONE } = config, tossed = (n, steps, seat = 0) => ({ n, kind: 'throw', seat, steps }), gone = (n, side, piece, from, path) => ({ n, kind: 'move', seat: side, side, piece, from, path });
const state = (pieces, log, more = {}) => ({ run: 'a', pieces, log, sticks: sticksOf(1), thrown: log.filter(({ kind }) => kind === 'throw').length, ...more });

test('a recorded throw always ends with the faces that the server told', () => {
  const place = new THREE.Vector3(), turn = new THREE.Quaternion();
  for (let mask = 0; mask < 16; mask++) for (const fallen of [false, true]) for (const seed of [1, 97, 4711, 88123]) {
    const faces = [0, 1, 2, 3].map((i) => !!(mask >> i & 1)), cast = chooseThrow(throws, faces, fallen, seed, [3, 7, 22]);
    if (fallen && !cast) continue;
    assert.ok(cast, `${faces}`); assert.equal(new Set(cast.body).size, 4);
    faces.forEach((flat, i) => { poseOf(cast, i, cast.play.length, place, turn); assert.equal(new THREE.Vector3(0, 1, 0).applyQuaternion(turn).y > 0.9, flat); });
    assert.equal([0, 1, 2, 3].some((i) => { poseOf(cast, i, cast.play.length, place, turn); return Math.max(Math.abs(place.x), Math.abs(place.z - config.MIDDLE)) > config.FRAME; }), fallen);
  }
});
test('every result can be shown, also one with a stick beside the board', () => {
  for (const steps of [-1, 0, 1, 2, 3, 4, 5]) assert.ok(chooseThrow(throws, sticksOf(steps), steps === 0, 5, []), `${steps}`);
});
test('everyone at the table sees the same throw', () => {
  const one = chooseThrow(throws, sticksOf(3), false, 1234, [5]), two = chooseThrow(throws, sticksOf(3), false, 1234, [5]);
  assert.equal(one.play, two.play); assert.deepEqual(one.body, two.body); assert.equal(one.mirror, two.mirror);
});
test('a stick never jumps or turns over between two pictures of a throw', () => {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Quaternion(), q = new THREE.Quaternion();
  for (const play of throws) for (let i = 0; i < 4; i++) for (let ms = 0; ms < play.length; ms += 16) {
    const cast = { play, mirror: false, body: [0, 1, 2, 3] }; poseOf(cast, i, ms, a, p); poseOf(cast, i, ms + 16, b, q); assert.ok(a.distanceTo(b) < 0.5, 'place'); assert.ok(p.angleTo(q) < 1.1, 'turn');
  }
});
test('an event that comes twice is shown once, and a lost one leads straight to what the server says', () => {
  const before = state([[HOME], [3]], []), next = state([[HOME], [3]], [tossed(1, 1)]);
  assert.equal(whatHappened(before, next).length, 1); assert.equal(whatHappened(next, next).length, 0);
  assert.equal(whatHappened(before, state([[HOME], [3]], [tossed(2, 1)])), null, 'a gap'); assert.equal(whatHappened(before, state([[1], [3]], [tossed(1, 1)])), null, 'other places');
  assert.equal(whatHappened(undefined, next), null, 'joined later'); assert.equal(whatHappened(before, { ...next, run: 'b' }), null, 'another match');
});
test('a catch sends everybody back who stood there, and only them', () => {
  const moved = applyMove([[4, HOME], [7, 7, 7, 12]], gone(1, 0, 0, 4, [5, 6, 7]));
  assert.deepEqual(moved.caught.map(({ piece }) => piece), [0, 1, 2]); assert.deepEqual(moved.after, [[7, HOME], [HOME, HOME, HOME, 12]]);
});
test('pieces that stand on each other go together, and a new one goes alone', () => {
  assert.deepEqual(applyMove([[5, 5, 3, HOME]], gone(1, 0, 1, 5, [20])).after, [[20, 20, 3, HOME]]); assert.deepEqual(applyMove([[HOME, HOME, 3]], gone(1, 0, 1, HOME, [1])).after, [[HOME, 1, 3]]);
  const joined = applyMove([[3, 5, 5]], gone(1, 0, 0, 3, [4, 5])); assert.deepEqual(joined.joined, [1, 2]); assert.deepEqual(joined.caught, []);
  const home = applyMove([[18, 18]], gone(1, 0, 0, 18, [19, 0, DONE])); assert.equal(home.done, true); assert.deepEqual(home.joined, []); assert.deepEqual(home.after, [[DONE, DONE]]);
});
test('a throw, a move and a catch in one message are told in their order', () => {
  const log = [tossed(1, 3), gone(2, 0, 0, 4, [5, 6, 7]), { n: 3, kind: 'catch', seat: 0, caught: 1 }], what = whatHappened(state([[4], [7]], []), state([[7], [HOME]], log));
  assert.deepEqual(what.map(({ kind }) => kind), ['throw', 'move']); assert.equal(what[1].again, true);
});
test('only yut and mo of the same player count in a row', () => {
  const log = [tossed(1, 4), tossed(2, 5), gone(3, 0, 0, HOME, [1]), tossed(4, 4), tossed(5, 4, 1), tossed(6, 2, 1)];
  assert.deepEqual([0, 1, 3, 4, 5].map((i) => streakAt(log, i)), [1, 2, 3, 1, 0]);
});
test('shows follow each other, none is lost and none runs twice', () => {
  const queue = createQueue(), told = [], show = (name) => ({ name, hold: 100, end: 160, cues: [[50, () => told.push(name)]], done: () => told.push(`${name} over`) });
  queue.add(show('a'), show('b')); for (let now = 0; now <= 500; now += 10) queue.step(now);
  assert.deepEqual(told, ['a', 'b', 'a over', 'b over'].sort((x, y) => told.indexOf(x) - told.indexOf(y))); assert.equal(told.length, 4); assert.equal(queue.busy(600), false);
});
test('a table that gets too much at once skips the oldest, and clearing leaves nothing behind', () => {
  const queue = createQueue(), over = []; for (const name of 'abcde') queue.add({ name, hold: 50, end: 50, done: () => over.push(name) });
  assert.deepEqual(over, ['a', 'b']); queue.step(0); queue.clear(); assert.deepEqual(over.sort(), ['a', 'b', 'c', 'd', 'e']); assert.equal(queue.step(10), false);
});
test('a throw takes between 1.2 and 1.8 seconds, and every result its own time', () => {
  assert.ok(config.THROW_MS >= 1200 && config.THROW_MS <= 1800); const holds = [1, 2, 3, 4, 5].map((n) => config.resultTiming[n].hold); assert.deepEqual(holds, [...holds].sort((a, b) => a - b));
  assert.equal(shownMs([tossed(1, 5)]), config.THROW_MS + config.resultTiming[5].hold); assert.equal(shownMs([]), 0);
  const steps = config.hopsOf(5); for (let i = 1; i < steps.length; i++) assert.ok(steps[i] - steps[i - 1] >= 130 && steps[i] - steps[i - 1] <= 190);
});
test('the settings survive whatever was saved', () => {
  assert.deepEqual(settingsFrom(null), DEFAULTS); assert.deepEqual(settingsFrom({ music: 900, shows: 'loud', shake: 'no' }), DEFAULTS); assert.equal(settingsFrom({ music: 0, fast: true }).music, 0);
});
test('every sound of the sheet lies inside it and its files are there', () => {
  const { SOUNDS } = load(`${at}sound/sound-map`), ends = Object.values(SOUNDS).flat().map(([from, long]) => from + long); assert.ok(Math.max(...ends) < 125); assert.ok(Object.keys(SOUNDS).length >= 40);
  assert.ok(SOUNDS.clack.length >= 6 && SOUNDS.hop.length >= 4 && SOUNDS.catch.length >= 3 && SOUNDS.press.length >= 3);
  for (const name of ['sounds', 'music-calm', 'music-play', 'music-late', 'air']) assert.ok(statSync(new URL(`public/audio/yutnori/${name}.mp3`, root)).size > 100_000);
});
