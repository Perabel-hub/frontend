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
// What the games keep beside themselves: a bowl, a bowl and its lid, captured pieces, nothing. Only the last ones have no counter.
const asides = { gomoku: { reach: 2.75, clear: -2.2 }, go: { reach: 2.75, clear: 0.28 }, chess: { reach: 2.25 }, cards: { reach: 0 } };
const edges = spot => ({ left: spot.x - spot.w / 2, right: spot.x + spot.w / 2, far: spot.z - spot.d / 2, near: spot.z + spot.d / 2 });
const apart = (a, b) => a.right <= b.left + 1e-6 || b.right <= a.left + 1e-6 || a.near <= b.far + 1e-6 || b.near <= a.far + 1e-6;
const things = places => Object.values(places).filter(Boolean);

for (const [name, aspect] of [["a computer", 1.6], ["a phone held upright", 0.6], ["a phone on its side", 2.1]]) {
  test(`on ${name} nothing on the table covers the board or anything else`, () => {
    for (const [game, aside] of Object.entries(asides)) for (const deep of [10, 11]) {
      const places = deskPlaces(10, deep, aspect, aside, game !== "cards"), board = edges({ x: 0, z: 0, w: 10, d: deep });
      assert.equal(things(places).length, game === "cards" ? 5 : 6);
      const spots = things(places).map(edges), taken = [board];
      if (aside.clear !== undefined) taken.push({ left: -4.6, right: aside.clear, far: -deep / 2 - aside.reach, near: -deep / 2 });
      else if (aside.reach && aspect < 1) taken.push({ left: -5, right: 5, far: -deep / 2 - aside.reach, near: -deep / 2 });
      for (const spot of spots) for (const other of taken) assert.ok(apart(spot, other), `${name} ${game}`);
      spots.forEach((spot, i) => { for (const other of spots.slice(i + 1)) assert.ok(apart(spot, other), `${name} ${game}`); });
    }
  });
}

test("a wide table has the players and the timer on the right and the clock on the left, a narrow one everything behind", () => {
  for (const [game, aside] of Object.entries(asides)) {
    const wide = deskPlaces(10, 10, 1.6, aside, game !== "cards"), narrow = deskPlaces(10, 10, 0.6, aside, game !== "cards");
    assert.ok(wide.card.x > 5 && wide.card.tall && wide.timer.x > 5 && wide.clock.x < -5 && wide.sign.x < -5);
    assert.ok(!narrow.card.tall);
    for (const spot of things(narrow)) assert.ok(spot.z < -5 && Math.abs(spot.x) + spot.w / 2 <= 5.01, game);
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
  const turn = { text: "", who: "", time: "1:00", left: 1, mine: false, urgent: false };
  const state = { title: "", players: [], turn, clock: { label: "", text: "00:00" }, counter: { label: "", text: "0" }, note: { label: "", text: "", board: null, lines: [] } };
  return { desk, painted, state };
}

test("everything on the table is painted again only when it changes", () => {
  const { desk, painted, state } = table(), names = () => painted.splice(0).map(([name]) => name);
  desk.update(state);
  names();
  desk.update({ ...state });
  assert.deepEqual(names(), []);
  desk.update({ ...state, clock: { label: "", text: "00:01" } });
  assert.deepEqual(names(), ["paintDigits"]);
  const now = { ...state, clock: { label: "", text: "00:01" } };
  desk.update({ ...now, turn: { ...state.turn, time: "0:59", left: 0.98 } });
  assert.deepEqual(names(), ["paintTimer", "paintTurn"]);
  desk.update({ ...now, turn: { ...state.turn, time: "0:59", left: 0.98 }, title: "room" });
  assert.deepEqual(names(), ["paintBoard"]);
  desk.update({ ...now, turn: { ...state.turn, time: "0:59", left: 0.98 }, title: "room", counter: { label: "", text: "12" } });
  assert.deepEqual(painted.filter((_, i) => i % 2 === 0).map(([, digit]) => digit), [" ", "1", "2"]);
});

test("a game without moves to count gets no counter", () => {
  const { desk, painted, state } = table();
  desk.update({ ...state, counter: null });
  assert.ok(!painted.some(([name]) => name === "paintDigit"));
});

test("a long room name is cut at the space nearest to its middle", () => {
  const { halves } = load("games/table/stage/desk-paint.ts", { "@/features/perabel/games/table/stage/textures": {} });
  assert.deepEqual([...halves("주말 저녁 오목 한 판")], ["주말 저녁", "오목 한 판"]);
  assert.deepEqual([...halves("가나다라마바사아")], ["가나다라", "마바사아"]);
});
