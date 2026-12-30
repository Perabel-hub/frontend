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
const button = (id, more = {}) => ({ id, label: id, icon: "undo", press() {}, ...more });
const all = [button("undo"), button("draw"), button("resign")];
const main = button("place", { tone: "main" });
const edges = spot => ({ left: spot.x - spot.w / 2, right: spot.x + spot.w / 2, far: spot.z - spot.d / 2, near: spot.z + spot.d / 2 });
const apart = (a, b) => a.right <= b.left + 1e-6 || b.right <= a.left + 1e-6 || a.near <= b.far + 1e-6 || b.near <= a.far + 1e-6;

for (const [name, aspect, buttons] of [["a computer", 1.6, all], ["a phone held upright", 0.6, all], ["a phone on its side", 2.1, all]]) {
  test(`on ${name} nothing on the table covers the board or anything else`, () => {
    for (const size of [10]) {
      const places = deskPlaces(size, size, aspect, buttons, main), board = edges({ x: 0, z: 0, w: size, d: size });
      assert.deepEqual([...places.buttons.keys()], [...buttons.map(each => each.id), "place"]);
      const { card, clock, counter, note } = places, spots = [...places.buttons.values(), card, clock, counter, note].map(edges);
      // The bowls stand in front of the board on the right and behind it on the left.
      const bowls = [1, -1].map(s => edges({ x: s * 3.4, z: s * (size / 2 + 1.55), w: 2.4, d: 2.4 }));
      for (const spot of spots) for (const other of [board, ...bowls]) assert.ok(apart(spot, other), `${name} ${size}`);
      spots.forEach((spot, i) => { for (const other of spots.slice(i + 1)) assert.ok(apart(spot, other), `${name} ${size}`); });
    }
  });
}

test("a wide table has the card on the right and the buttons on the left, a narrow one behind and in front", () => {
  const wide = deskPlaces(16, 16, 1.6, all, null), narrow = deskPlaces(16, 16, 0.6, all, main);
  assert.ok(wide.card.x > 8 && wide.card.tall);
  for (const spot of wide.buttons.values()) assert.ok(spot.x < -8);
  assert.ok(narrow.card.z < -8 && !narrow.card.tall);
  for (const spot of narrow.buttons.values()) assert.ok(spot.z > 8);
});

test("the table is told only about changes that can be seen, but always presses the latest button", () => {
  const desk = createDesk(), pressed = [];
  let told = 0;
  const stop = desk.subscribe(() => told++);
  desk.put({ buttons: [button("undo", { press: () => pressed.push("old") })] });
  desk.put({ buttons: [button("undo", { press: () => pressed.push("new") })] });
  assert.equal(told, 1);
  desk.press("undo");
  assert.deepEqual(pressed, ["new"]);
  desk.put({ title: "room" });
  assert.equal(told, 2);
  stop();
  desk.put({ title: "other" });
  assert.equal(told, 2);
});

test("disabled and unknown buttons do nothing, and the wide button works like the others", () => {
  const desk = createDesk(), pressed = [];
  desk.put({ buttons: [button("undo", { disabled: true, press: () => pressed.push("undo") })], main: button("place", { press: () => pressed.push("place") }) });
  desk.press("undo"); desk.press("nothing"); desk.press("place");
  assert.deepEqual(pressed, ["place"]);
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

test("a game that usually starts in 3D does so only until the player chooses", () => {
  const useView3D = view();
  assert.equal(useView3D(true).enabled, true);
  assert.equal(useView3D().enabled, false);
  useView3D(true).toggle(false);
  assert.equal(useView3D(true).enabled, false);
  assert.equal(view({ "perabel:view-3d": "false" })(true).enabled, false);
  // Turned off while every game still started flat
  assert.equal(view({ "perabel:3d": "false", "perabel:go-3d": "false" })(true).enabled, true);
  assert.equal(view({ "perabel:3d": "true" })().enabled, true);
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
  }, globals).createDeskScene({ scene, ground: 0, across: 10, deep: 10, anisotropy: 1, reducedMotion: true, invalidate() {}, ...options });
  const cap = id => { let found; scene.traverse(each => { if (each.name === id && each.parent.type === "Group" && each.parent.children.length === 2) found = each.parent; }); return found.position.y; };
  const state = { title: "", players: [], buttons: all, main: null, clock: { label: "", text: "00:00", seconds: 0 }, moves: { label: "", count: 0 }, last: { label: "", text: "", stone: "", at: null, size: 15 } };
  return { desk, cap, painted, state };
}

test("a button goes down when it is pressed, and stays where it is when it can no longer be pressed", () => {
  const { desk, cap, state } = table(), now = performance.now();
  desk.update(state);
  desk.step(now);
  const rest = cap("undo");
  desk.press("undo");
  desk.step(now);
  assert.ok(cap("undo") < rest);
  desk.step(now + 5000);
  assert.equal(cap("undo"), rest);
  desk.update({ ...state, buttons: all.map(each => ({ ...each, disabled: true })) });
  desk.step(now + 5000);
  assert.equal(cap("undo"), rest);
});

test("the clock, the counter and the notebook are painted again only when they change", () => {
  const { desk, painted, state } = table();
  desk.update(state);
  painted.length = 0;
  desk.update({ ...state });
  assert.deepEqual(painted, []);
  desk.update({ ...state, clock: { label: "", text: "00:01", seconds: 1 } });
  assert.deepEqual(painted.map(([name]) => name), ["paintDial"]);
  painted.length = 0;
  desk.update({ ...state, clock: { label: "", text: "00:01", seconds: 1 }, moves: { label: "", count: 12 } });
  assert.deepEqual(painted.filter((_, i) => i % 2 === 0).map(([, digit]) => digit), [" ", "1", "2"]);
});
