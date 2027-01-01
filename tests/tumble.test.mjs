import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import * as THREE from 'three';
import ts from 'typescript';

const require = createRequire(import.meta.url), exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/perabel/games/table-game/scene/tumble.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports, require: name => name === 'three' ? THREE : require(name), Float32Array, performance });
const { poseAt, shakenBy, tumble } = exports;
const turned = (axis, angle) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...axis), angle);
const SIDES = [turned([1, 0, 0], 0), turned([1, 0, 0], -Math.PI / 2), turned([0, 0, 1], Math.PI / 2), turned([0, 0, 1], -Math.PI / 2), turned([1, 0, 0], Math.PI / 2), turned([1, 0, 0], Math.PI)];
const tray = { x: 2.62, z: -1.72, w: 4, d: 6.5, rim: true }, die = (side, i) => ({ half: [0.42, 0.42, 0.42], from: { x: 1.4 + i * 0.6, z: -3 + i * 0.7 }, side: SIDES[side] });
const top = (side, turn) => new THREE.Vector3(0, 1, 0).applyQuaternion(side.clone().invert()).applyQuaternion(turn).y;

test('dice fall on the wanted sides, inside the tray and beside each other', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const things = Array.from({ length: 1 + seed % 5 }, (_, i) => die((seed + i * 2) % 6, i)), made = tumble(things, tray, seed);
    assert.ok(made, `throw ${seed}`);
    made.end.forEach(({ at, turn }, i) => {
      assert.ok(top(things[i].side, turn) > 0.9999, `side of ${i} in ${seed}`);
      assert.ok(Math.abs(at.x - tray.x) < tray.w / 2 && Math.abs(at.z - tray.z) < tray.d / 2 && Math.abs(at.y - 0.42) < 1e-6);
      for (const other of made.end.slice(i + 1)) assert.ok(at.distanceTo(other.at) > 0.8);
      const place = new THREE.Vector3(), way = new THREE.Quaternion();
      poseAt(made, i, made.length, place, way);
      assert.ok(place.distanceTo(at) < 1e-3 && way.angleTo(turn) < 1e-2);
    });
    assert.ok(made.length <= 2700 && made.knocks.length > 0);
  }
});

test('everybody sees the same throw', () => {
  const things = [0, 3, 5].map(die);
  assert.deepEqual(Array.from(tumble(things, tray, 42).frames), Array.from(tumble(things, tray, 42).frames));
});

test('where dice lay before makes no difference to the throw', () => {
  const things = [0, 3, 5, 2, 1].map(die), moved = things.map((thing, i) => ({ ...thing, from: { x: 4 - i * 0.5, z: -1 } }));
  for (let seed = 1; seed <= 5; seed++) assert.deepEqual(Array.from(tumble(things, tray, seed).frames), Array.from(tumble(moved, tray, seed).frames));
});

test('hurled dice end all over the tray', () => {
  const wide = { x: 0, z: -1.72, w: 9, d: 6.3, rim: true }, ends = [];
  for (let seed = 1; seed <= 20; seed++) ends.push(...tumble([0, 1, 2, 3, 4].map((side) => ({ half: [0.53, 0.53, 0.53], side: SIDES[side] })), wide, seed).end.map(({ at }) => [at.x > 0, at.z > wide.z]));
  for (const right of [true, false]) for (const near of [true, false]) assert.ok(ends.filter(([x, z]) => x === right && z === near).length > 12);
});

test('sticks show the side that was thrown', () => {
  const mat = { x: 0, z: 3.9, w: 9.2, d: 2.9 };
  for (let seed = 1; seed <= 40; seed++) {
    const things = Array.from({ length: 4 }, (_, i) => ({ half: [0.21, 0.105, 0.725], from: { x: -2.9 + i * 0.72, z: 4.48 }, side: turned([0, 0, 1], (seed >> i) % 2 ? Math.PI : 0), wide: true, above: 0.105 }));
    const made = tumble(things, mat, seed);
    assert.ok(made, `throw ${seed}`);
    made.end.forEach(({ turn }, i) => assert.ok(top(things[i].side, turn) > 0.7));
  }
});

test('sticks thrown onto a board full of pieces stay on it and show their side', () => {
  const board = { x: 0, z: -0.6, w: 7.4, d: 7.4 }, bumps = Array.from({ length: 16 }, (_, i) => ({ x: (i % 4 - 1.5) * 2.2, z: -0.6 + (Math.floor(i / 4) - 1.5) * 2.2, r: 0.36, high: 0.31 + i % 3 * 0.28 }));
  for (let seed = 1; seed <= 25; seed++) {
    const things = Array.from({ length: 4 }, (_, i) => ({ half: [0.21, 0.105, 0.65], from: { x: (i - 1.5) * 0.52, z: 1.7 }, side: turned([0, 0, 1], (seed >> i) % 2 ? Math.PI : 0), wide: true, above: 0.105 }));
    const made = tumble(things, board, seed, bumps);
    assert.ok(made, `throw ${seed}`);
    made.end.forEach(({ at, turn }, i) => {
      assert.ok(top(things[i].side, turn) > 0.7);
      assert.ok(Math.abs(at.x) < 3.9 && Math.abs(at.z + 0.6) < 3.9 && at.y > -0.05);
    });
  }
});

test('the tray stands still before and after it is shaken', () => {
  assert.equal(shakenBy(0), 0);
  assert.equal(shakenBy(0.5), 0);
  assert.ok(Math.abs(shakenBy(0.15)) > 0.05);
});
