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
const all = [button("undo"), button("draw"), button("resign"), button("numbers", { half: true }), button("watch", { half: true }), button("leave")];
const main = button("place", { tone: "main" });
const edges = spot => ({ left: spot.x - spot.w / 2, right: spot.x + spot.w / 2, far: spot.z - spot.d / 2, near: spot.z + spot.d / 2 });
const apart = (a, b) => a.right <= b.left + 1e-6 || b.right <= a.left + 1e-6 || a.near <= b.far + 1e-6 || b.near <= a.far + 1e-6;

for (const [name, aspect, buttons] of [["a computer", 1.6, all], ["a phone held upright", 0.6, all.slice(0, 3)], ["a phone on its side", 2.1, all.slice(0, 3)]]) {
  test(`on ${name} nothing on the table covers the board or anything else`, () => {
    for (const size of [9.6, 16]) {
      const places = deskPlaces(size, size, aspect, buttons, main), board = edges({ x: 0, z: 0, w: size, d: size });
      assert.deepEqual([...places.buttons.keys()], [...buttons.map(each => each.id), "place"]);
      const spots = [...places.buttons.values()].map(edges);
      // A raised card takes less of the table than its own height.
      const card = edges({ ...places.card, d: places.card.d * Math.cos(places.card.lean) });
      for (const spot of [...spots, card]) assert.ok(apart(spot, board), `${name} ${size}`);
      spots.forEach((spot, i) => { for (const other of [...spots.slice(i + 1), card]) assert.ok(apart(spot, other), `${name} ${size}`); });
    }
  });
}

test("a wide table has the card on the right and the buttons on the left, a narrow one behind and in front", () => {
  const wide = deskPlaces(16, 16, 1.6, all, null), narrow = deskPlaces(16, 16, 0.6, all.slice(0, 3), main);
  assert.ok(wide.card.x > 8 && wide.card.tall);
  for (const spot of wide.buttons.values()) assert.ok(spot.x < -8);
  assert.equal(wide.buttons.get("numbers").z, wide.buttons.get("watch").z);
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
  assert.equal(view({ "perabel:3d": "false" })(true).enabled, false);
  assert.equal(view({ "perabel:go-3d": "false" })(true).enabled, false);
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

test("buttons left out on a narrow screen come back when it widens, without news from the page", () => {
  const screen = { matches: true }, scene = new THREE.Scene();
  const desk = load("games/table/stage/desk-scene.ts", {
    three: THREE, "three/addons/geometries/RoundedBoxGeometry.js": { RoundedBoxGeometry },
    "@/features/perabel/games/table/stage/desk-places": { deskPlaces },
    "@/features/perabel/games/table/stage/desk-paint": { paintButton() {}, paintCard() {} },
    "@/features/perabel/games/table/stage/effects/materials": { madeOf: material => material },
    "@/features/perabel/games/table/stage/shapes": {
      leaf: () => new THREE.BufferGeometry(),
      put(parent, geometry, material) { const mesh = new THREE.Mesh(geometry, material); parent.add(mesh); return mesh; },
    },
    "@/features/perabel/games/table/stage/textures": {
      grain: () => new THREE.Texture(), sheet: () => ({ context: { canvas: {}, clearRect() {} }, texture: new THREE.Texture() }),
    },
  }, { matchMedia: () => screen, performance }).createDeskScene({ scene, ground: 0, across: 16, deep: 16, anisotropy: 1, reducedMotion: true, invalidate() {} });
  const shown = () => { const names = new Set(); scene.traverse(each => { if (each.name) names.add(each.name); }); return [...names]; };
  const buttons = all.map((each, i) => i < 3 ? each : { ...each, minor: true });
  desk.update({ title: "", players: [], facts: [], buttons, main: null });
  desk.arrange(0.6);
  assert.deepEqual(shown(), ["undo", "draw", "resign"]);
  screen.matches = false;
  desk.arrange(1.6);
  assert.deepEqual(shown(), all.map(each => each.id));
  screen.matches = true;
  desk.arrange(0.6);
  assert.deepEqual(shown(), ["undo", "draw", "resign"]);
});
