import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import * as THREE from 'three';
import ts from 'typescript';

const require = createRequire(import.meta.url), games = new URL('../features/perabel/games/', import.meta.url);
let now = 0;
const loaded = {};
function load(name) {
  if (!name.startsWith('@/')) return name === 'three' ? THREE : require(name);
  if (loaded[name]) return loaded[name];
  const exports = loaded[name] = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(name.replace('@/features/perabel/games/', '') + '.ts', games), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: load, performance: { now: () => now }, Float32Array, Set, Map });
  return exports;
}
const { createMotion } = load('@/features/perabel/games/table/stage/motion');
const { createPiles, faded } = load('@/features/perabel/games/table/stage/models');
const near = (a, b) => assert.ok(a.distanceTo(b) < 1e-6, `${a.toArray()} is not ${b.toArray()}`);

test('the shared table knows nothing about any one game', () => {
  const files = readdirSync(new URL('table/', games), { recursive: true, withFileTypes: true }).filter(file => file.isFile() && /\.tsx?$/.test(file.name));
  assert.ok(files.length > 10);
  for (const { name, parentPath } of files) {
    const imports = [...readFileSync(`${parentPath}/${name}`, 'utf8').matchAll(/features\/perabel\/games\/(\w+)/g)].map(([, folder]) => folder);
    assert.deepEqual(imports.filter(folder => folder !== 'table'), [], name);
  }
});

test('a card is dealt to its place, turned over on the way, and lands once', () => {
  now = 1000;
  const scene = new THREE.Scene(), motion = createMotion(scene), card = new THREE.Group();
  const down = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
  let landed = 0;
  motion.fly(card, { from: { at: new THREE.Vector3(0, 0, 0), turn: down }, to: { at: new THREE.Vector3(4, 0, 2), scale: 0.5 }, duration: 200, delay: 100, arc: 1, done: () => landed++ });
  assert.equal(motion.busy, true);
  assert.equal(motion.step(1050), false); near(card.position, new THREE.Vector3(0, 0, 0)); assert.ok(card.quaternion.angleTo(down) < 1e-6);
  assert.equal(motion.step(1200), false); near(card.position, new THREE.Vector3(2, 1, 1));
  assert.equal(motion.step(1300), true); motion.step(1310);
  near(card.position, new THREE.Vector3(4, 0, 2)); assert.ok(card.quaternion.angleTo(new THREE.Quaternion()) < 1e-6);
  assert.equal(card.scale.x, 0.5); assert.equal(landed, 1);
  motion.clear();
  assert.equal(motion.busy, false); assert.equal(card.parent, null); assert.equal(motion.step(1400), false);
});

test('a tumbling die ends exactly on the face it was given', () => {
  now = 0;
  const motion = createMotion(new THREE.Scene()), die = new THREE.Group();
  const face = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), at = new THREE.Vector3();
  motion.fly(die, { from: { at, turn: face }, to: { at, turn: face }, duration: 100, arc: 1, spin: { axis: new THREE.Vector3(0, 1, 0), angle: 7 } });
  motion.step(50); assert.ok(die.quaternion.angleTo(face) > 0.1);
  motion.step(100); assert.ok(die.quaternion.angleTo(face) < 1e-6);
});

test('piles take things of several kinds from one list and never overflow', () => {
  const scene = new THREE.Scene(), part = { geometry: new THREE.BoxGeometry(), material: [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()] };
  const piles = createPiles(scene, ['front', 'back'], () => [part], 2);
  piles.lay(['back', 'front', 'back', 'back'].map((code, i) => ({ code, pose: { at: new THREE.Vector3(i, 0, 0) } })));
  assert.deepEqual(piles.meshes.map(mesh => mesh.count), [1, 2]);
  const matrix = new THREE.Matrix4();
  piles.meshes[1].getMatrixAt(1, matrix);
  near(new THREE.Vector3().setFromMatrixPosition(matrix), new THREE.Vector3(2, 0, 0));
  piles.lay([]);
  assert.deepEqual(piles.meshes.map(mesh => mesh.count), [0, 0]);
  const [ghost] = faded([part], 0.5);
  assert.equal(ghost.material.length, 2); assert.equal(ghost.material[0].opacity, 0.5); assert.equal(part.material[0].opacity, 1);
});

test('the effects still find their places in the shaders of three.js', () => {
  // A replacement that finds nothing would quietly switch an effect off after an update.
  const source = readFileSync(new URL('table/stage/effects/surfaces.ts', games), 'utf8');
  const { physical, basic } = THREE.ShaderLib, shaders = [physical.vertexShader, physical.fragmentShader, basic.fragmentShader, THREE.ShaderChunk.lights_fragment_begin].join('\n');
  const wanted = [...source.matchAll(/\.replace\("([^"]+)"/g)].map(([, text]) => text);
  assert.ok(wanted.length >= 9);
  for (const text of wanted) assert.ok(shaders.includes(text), text);
  const gather = readFileSync(new URL('table/stage/effects/gather.ts', games), 'utf8').split('export const gathered')[1];
  const parts = Object.values(THREE.ShaderChunk).join('\n'), changed = [...gather.matchAll(/\.replace\("([^"]+)"/g)].map(([, text]) => text);
  assert.equal(changed.length, 4);
  for (const text of changed) assert.ok(parts.includes(text), text);
});

test('cloth hangs from where it is held, keeps its size and lies on what is under it', () => {
  const { createCloth } = load('@/features/perabel/games/table/stage/cloth');
  const options = { w: 2, h: 3, across: 6, down: 9, weight: 20, air: 0.95 };
  const hung = createCloth({ ...options, at: (u, v, to) => to.set(u * 2, 0, v * 3), held: (_, v) => v === 0 }).rest(900).getAttribute('position');
  assert.ok(Math.abs(hung.getY(0)) < 1e-6);
  const foot = hung.getY(hung.count - 4);
  assert.ok(foot < -2.7 && foot > -3.3, String(foot));
  const laid = createCloth({ ...options, at: (u, v, to) => to.set(u * 2, 1, v * 3), push(p) { if (p.y > 0) return 0; p.y = 0; return 0.5; } }).rest(300).getAttribute('position');
  for (let i = 0; i < laid.count; i++) assert.ok(Math.abs(laid.getY(i)) < 0.05);
});

test('what a finish is made of stays with its see-through copy', () => {
  const { madeOf, surfaceOf } = load('@/features/perabel/games/table/stage/effects/materials');
  const [ghost] = faded([{ geometry: new THREE.BoxGeometry(), material: madeOf(new THREE.MeshStandardMaterial(), 'shell', { scatter: 0xff9c6a }) }], 0.4);
  assert.deepEqual({ ...surfaceOf(ghost.material) }, { kind: 'shell', scatter: 0xff9c6a });
});
