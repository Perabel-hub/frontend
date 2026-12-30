import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function load(path, dependencies = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`../features/perabel/${path}`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: name => dependencies[name], ...globals });
  return exports;
}
const { createDesk } = load("games/table/desk.ts");
const { deskPlaces } = load("games/table/stage/desk-places.ts");
// What the games keep beside themselves: a bowl, a bowl and its lid, captured pieces, nothing
const asides = { gomoku: { reach: 2.75, clear: -2.2 }, go: { reach: 2.75, clear: 0.28 }, chess: { reach: 2.25 }, cards: { reach: 0 } };
const edges = spot => ({ left: spot.x - spot.w / 2, right: spot.x + spot.w / 2, far: spot.z - spot.d / 2, near: spot.z + spot.d / 2 });
const apart = (a, b) => a.right <= b.left + 1e-6 || b.right <= a.left + 1e-6 || a.near <= b.far + 1e-6 || b.near <= a.far + 1e-6;

for (const [name, aspect] of [["a computer", 1.6], ["a phone held upright", 0.6], ["a phone on its side", 2.1]]) {
  test(`on ${name} nothing on the table covers the board or anything else`, () => {
    for (const [game, aside] of Object.entries(asides)) for (const deep of [10, 11]) {
      const { card, clock, counter, note } = deskPlaces(10, deep, aspect, aside), board = edges({ x: 0, z: 0, w: 10, d: deep });
      const spots = [card, clock, counter, note].map(edges), taken = [board];
      if (aside.clear !== undefined) taken.push({ left: -4.6, right: aside.clear, far: -deep / 2 - aside.reach, near: -deep / 2 });
      else if (aside.reach && aspect < 1) taken.push({ left: -5, right: 5, far: -deep / 2 - aside.reach, near: -deep / 2 });
      for (const spot of spots) for (const other of taken) assert.ok(apart(spot, other), `${name} ${game}`);
      spots.forEach((spot, i) => { for (const other of spots.slice(i + 1)) assert.ok(apart(spot, other), `${name} ${game}`); });
    }
  });
}

test("a wide table has the card on the right and the clock on the left, a narrow one everything behind", () => {
  for (const aside of Object.values(asides)) {
    const wide = deskPlaces(10, 10, 1.6, aside), narrow = deskPlaces(10, 10, 0.6, aside);
    assert.ok(wide.card.x > 5 && wide.card.tall && wide.clock.x < -5);
    assert.ok(!narrow.card.tall);
    for (const spot of [narrow.card, narrow.clock, narrow.counter, narrow.note]) assert.ok(spot.z < -5 && Math.abs(spot.x) + spot.w / 2 <= 5.01);
  }
});

test("the table is told only about changes that can be seen", () => {
  const desk = createDesk();
  let told = 0;
  const stop = desk.subscribe(() => told++);
  desk.put({ title: "room", players: [] });
  desk.put({ title: "room", players: [] });
  assert.equal(told, 1);
  stop();
  desk.put({ title: "other", players: [] });
  assert.equal(told, 1);
});

test("the view returns to the player's place only while the 3D table is there", () => {
  const desk = createDesk();
  let resets = 0;
  desk.resetView();
  desk.seat(() => resets++);
  desk.resetView();
  desk.seat(null);
  desk.resetView();
  assert.equal(resets, 1);
});

function view(saved = {}) {
  const react = { useState: value => [value, () => {}], useSyncExternalStore: (_, get) => get() };
  const localStorage = { getItem: name => saved[name] ?? null, setItem: (name, value) => { saved[name] = value; } };
  return load("shared/use-view-3d.ts", {
    react, "@/features/perabel/games/table/places": load("games/table/places.ts"), "@/features/perabel/games/table/graphics": load("games/table/graphics.ts"),
  }, { localStorage, matchMedia: () => ({ matches: false }), Event: class {}, window: { dispatchEvent() {} } }).useView3D;
}

test("every game starts in 3D until the player chooses", () => {
  const useView3D = view();
  assert.equal(useView3D().enabled, true);
  useView3D().toggle(false);
  assert.equal(useView3D().enabled, false);
  assert.equal(view({ "perabel:view-3d": "false" })().enabled, false);
  // Turned off while every game still started flat
  assert.equal(view({ "perabel:3d": "false", "perabel:go-3d": "false" })().enabled, true);
});

test("messages stay unread on a computer while its chat is closed", () => {
  const readings = [];
  const { useRoomChatUnread } = load("room/use-room-chat-unread.ts", {
    react: { useState: make => [make()], useEffect: run => run(), useSyncExternalStore: (_, get) => get() },
    "@/features/perabel/room/room-chat-unread": { createRoomChatUnread: () => ({ update: (...args) => readings.push(args[3]), subscribe() {}, getSnapshot: () => 0 }) },
  }, { window: { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) }, document: { visibilityState: "visible", addEventListener() {}, removeEventListener() {} } });
  const client = { getSnapshot: () => ({ room: null, viewerId: "a" }), subscribe: () => () => {} };
  useRoomChatUnread(client, false);
  useRoomChatUnread(client, false, true);
  useRoomChatUnread(client, true, true);
  assert.deepEqual(readings, [true, false, true]);
});

/** The real things on the table, with stand-ins for what needs a browser. */
function table(options = {}) {
  const scene = new THREE.Scene(), painted = [], globals = { matchMedia: () => ({ matches: false }), performance };
  const paint = new Proxy({}, { get: (_, name) => (c, what) => painted.push([name, what]) });
  const shapes = load("games/table/stage/shapes.ts", { three: THREE, "@/features/perabel/games/table/stage/effects/materials": { madeOf: material => material } });
  const three = { three: THREE, "three/addons/geometries/RoundedBoxGeometry.js": { RoundedBoxGeometry }, "@/features/perabel/games/table/stage/shapes": shapes, "@/features/perabel/games/table/stage/desk-paint": paint };
  const desk = load("games/table/stage/desk-scene.ts", {
    ...three, "@/features/perabel/games/table/stage/desk-objects": load("games/table/stage/desk-objects.ts", three, globals),
    "@/features/perabel/games/table/stage/desk-places": { deskPlaces },
    "@/features/perabel/games/table/stage/effects/materials": { madeOf: material => material },
    "@/features/perabel/games/table/stage/textures": {
      grain: () => new THREE.Texture(), sheet: () => ({ context: { canvas: {}, clearRect() {} }, texture: new THREE.Texture() }),
    },
  }, globals).createDeskScene({ scene, ground: 0, across: 10, deep: 10, aside: { reach: 0 }, anisotropy: 1, reducedMotion: true, invalidate() {}, ...options });
  const state = { title: "", players: [], clock: { label: "", text: "00:00", seconds: 0 }, counter: { label: "", text: "0", flips: true }, note: { label: "", text: "", board: null, lines: [] } };
  return { desk, painted, state };
}

test("the clock, the counter and the notebook are painted again only when they change", () => {
  const { desk, painted, state } = table();
  desk.update(state);
  painted.length = 0;
  desk.update({ ...state });
  assert.deepEqual(painted, []);
  desk.update({ ...state, clock: { label: "", text: "00:01", seconds: 1 } });
  assert.deepEqual(painted.map(([name]) => name), ["paintDial"]);
  painted.length = 0;
  desk.update({ ...state, clock: { label: "", text: "00:01", seconds: 1 }, counter: { label: "", text: "12", flips: true } });
  assert.deepEqual(painted.filter((_, i) => i % 2 === 0).map(([, digit]) => digit), [" ", "1", "2"]);
});
