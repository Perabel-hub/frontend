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
  }).outputText, { exports, require: name => dependencies[name], setTimeout, clearTimeout, ...globals });
  return exports;
}
const { createDesk } = load("games/table/desk.ts");
const { deskButtons, deskPlaces } = load("games/table/stage/desk-places.ts");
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
      const taken = [board], front = deep / 2, all = things(places);
      // Two players have between three and six buttons, a card game only one.
      const [count, main] = game === "cards" ? [1, false] : game === "go" ? [6, true] : game === "gomoku" ? [4, true] : [3, false];
      for (const [number, large] of main ? [[count, true], [count - 1, false]] : [[count, false]]) {
        const buttons = deskButtons(10, deep, aspect, aside, number, large);
        assert.equal(buttons.length, number);
        for (const { w, d } of buttons) assert.ok(w >= 1.35 && d >= 1, `${name} ${game}: large enough for a finger`);
        if (large) assert.ok(buttons.slice(1).every(({ w, d }) => w * d < buttons[0].w * buttons[0].d));
        if (aside.clear !== undefined) taken.push({ left: -aside.clear, right: 4.6, far: front, near: front + aside.reach });
        else if (aside.reach && aspect < 1) taken.push({ left: -5, right: 5, far: front, near: front + aside.reach });
        if (large === main) all.push(...buttons);
        else for (const spot of buttons.map(edges)) for (const other of taken) assert.ok(apart(spot, other), `${name} ${game}`);
      }
      const spots = all.map(edges);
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

test("a game that shows its players itself has neither a card nor a notebook beside it", () => {
  for (const aspect of [1.6, 0.6, 2.1]) for (const deep of [10, 11.8]) {
    const places = deskPlaces(10, deep, aspect, { reach: 0 }, false, false), spots = things(places).map(edges);
    assert.deepEqual([places.card, places.counter, places.note], [null, null, null]);
    assert.equal(spots.length, 3);
    // The clock lies right below the name of the room.
    assert.ok(places.clock.x === places.sign.x && edges(places.clock).far >= edges(places.sign).near);
    spots.push({ left: -5, right: 5, far: -deep / 2, near: deep / 2 }, ...deskButtons(10, deep, aspect, { reach: 0 }, 1, false).map(edges));
    spots.forEach((spot, i) => { for (const other of spots.slice(i + 1)) assert.ok(apart(spot, other), `${aspect} ${deep}`); });
  }
  const { desk, painted, state } = table();
  desk.update({ ...state, counter: null, note: null });
  assert.ok(!painted.some(([name]) => name === "paintNote" || name === "paintCard"));
});

test("a game without the card of its players can show its round right below the clock", () => {
  for (const aspect of [1.6, 0.6, 2.1]) for (const deep of [10, 10.6]) {
    const places = deskPlaces(10, deep, aspect, { reach: 0 }, false, false, true), { clock, whose, timer } = places, spots = things(places).map(edges);
    assert.deepEqual([places.card, places.counter, places.note], [null, null, null]);
    assert.ok(timer && Math.abs(whose.x - clock.x) < 0.01 && whose.w === clock.w && edges(whose).far >= edges(clock).near && edges(whose).far - edges(clock).near < 0.3);
    spots.push({ left: -5, right: 5, far: -deep / 2, near: deep / 2 }, ...deskButtons(10, deep, aspect, { reach: 0 }, 1, false).map(edges));
    spots.forEach((spot, i) => { for (const other of spots.slice(i + 1)) assert.ok(apart(spot, other), `${aspect} ${deep}`); });
  }
  const { desk, painted, state } = table();
  desk.update({ ...state, counter: null, note: null, whose: { label: "", name: "4 / 12", tone: "", mine: false } });
  assert.ok(painted.some(([name]) => name === "paintWhose") && !painted.some(([name]) => name === "paintCard" || name === "paintNote"));
});

test("a game with a sign for the turn has it right below the clock and no notebook", () => {
  for (const aspect of [1.6, 0.6, 2.1]) for (const deep of [10, 10.4]) {
    const places = deskPlaces(10, deep, aspect, { reach: 0 }, false, true, true), { clock, whose } = places, spots = things(places).map(edges);
    assert.deepEqual([places.counter, places.note], [null, null]);
    assert.ok(Math.abs(whose.x - clock.x) < 0.01 && whose.w === clock.w && edges(whose).far >= edges(clock).near && edges(whose).far - edges(clock).near < 0.3);
    spots.push({ left: -5, right: 5, far: -deep / 2, near: deep / 2 }, ...deskButtons(10, deep, aspect, { reach: 0 }, 1, false).map(edges));
    spots.forEach((spot, i) => { for (const other of spots.slice(i + 1)) assert.ok(apart(spot, other), `${aspect} ${deep}`); });
  }
  const { desk, painted, state } = table();
  desk.update({ ...state, counter: null, note: null, whose: { label: "", name: "", tone: "b", mine: false } });
  assert.ok(painted.some(([name]) => name === "paintWhose") && painted.some(([name]) => name === "paintCard") && !painted.some(([name]) => name === "paintNote"));
});

test("a game with its own clock has only the round below the play time", () => {
  for (const aspect of [1.6, 0.6, 2.1]) {
    const places = deskPlaces(10, 8.4, aspect, { reach: 1.4 }, false, false, true, false), { clock, whose } = places, spots = things(places).map(edges);
    assert.deepEqual([places.card, places.timer, places.counter, places.note], [null, null, null, null]);
    if (aspect > 1.2) assert.ok(whose.x === clock.x && edges(whose).far >= edges(clock).near);
    // On a phone they stand next to each other: the name of the room, the round and the play time.
    else assert.ok(places.sign.x < whose.x && whose.x < clock.x && places.sign.z === whose.z && whose.z === clock.z);
    spots.push({ left: -5, right: 5, far: -4.2, near: 4.2 });
    spots.forEach((spot, i) => { for (const other of spots.slice(i + 1)) assert.ok(apart(spot, other), `${aspect}`); });
  }
  const { desk, painted, state } = table();
  desk.update({ ...state, counter: null, note: null, whose: { label: "라운드", name: "9 / 10", tone: "", mine: false }, timed: false });
  assert.deepEqual(["paintWhose", "paintCard", "paintNote", "paintTimer"].map(one => painted.some(([name]) => name === one)), [true, false, false, false]);
});

test("with little in the way the name of the room, the round and the play time stand close to the table", () => {
  const near = (reach) => edges(deskPlaces(10, 8.4, 0.5, { reach }, false, false, true, false).whose).near;
  assert.ok(near(0.1) > near(1.4) + 1 && near(0.1) < -4.2 - 0.25);
});

test("a stacked table has the round and the play time below the name of the room on a phone", () => {
  const places = deskPlaces(10, 11.6, 0.5, { reach: 0, stacked: true }, false, false, true, false), { sign, clock, whose } = places, spots = things(places).map(edges);
  assert.ok(edges(sign).near <= edges(whose).far && whose.z === clock.z && whose.x < clock.x && whose.w === clock.w);
  spots.push({ left: -5, right: 5, far: -5.8, near: 5.8 });
  spots.forEach((spot, i) => { for (const other of spots.slice(i + 1)) assert.ok(apart(spot, other)); });
  const plain = JSON.stringify(deskPlaces(10, 11.6, 1.6, { reach: 0 }, false, false, true, false));
  assert.equal(JSON.stringify(deskPlaces(10, 11.6, 1.6, { reach: 0, stacked: true }, false, false, true, false)), plain);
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

test("the view returns to the player's place only while the table is there", () => {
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

test("a player who had turned 3D off gets it back", () => {
  assert.equal(view({ "perabel:view-3d": "false" })().unavailable, false);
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
  const paint = new Proxy({ buttonColors: () => ["#ffffff", "#000000"] }, { get: (own, name) => own[name] ?? ((c, what) => painted.push([name, what])) });
  const shapes = load("games/table/stage/shapes.ts", { three: THREE, "@/features/perabel/games/table/stage/effects/materials": { madeOf: material => material } });
  const three = { three: THREE, "three/addons/geometries/RoundedBoxGeometry.js": { RoundedBoxGeometry }, "@/features/perabel/games/table/stage/shapes": shapes, "@/features/perabel/games/table/stage/desk-paint": paint };
  const desk = load("games/table/stage/desk-scene.ts", {
    ...three, "@/features/perabel/games/table/stage/desk-objects": load("games/table/stage/desk-objects.ts", three, globals),
    "@/features/perabel/games/table/stage/desk-places": { deskButtons, deskPlaces },
    "@/features/perabel/games/table/photos": { photoAt: () => null, photoStore: { subscribe: () => () => {} } },
    "@/features/perabel/games/table/stage/effects/materials": { madeOf: material => material },
    "@/features/perabel/games/table/stage/textures": {
      grain: () => new THREE.Texture(), sheet: () => ({ context: { canvas: {}, clearRect() {} }, texture: new THREE.Texture() }),
    },
  }, globals).createDeskScene({ scene, ground: 0, across: 10, deep: 10, aside: { reach: 0 }, anisotropy: 1, reducedMotion: true, invalidate() {}, ...options });
  const turn = { text: "", time: "1:00", left: 1, mine: false, urgent: false };
  const state = { title: "", players: [], turn, clock: { label: "", text: "00:00" }, counter: { label: "", text: "0" }, note: { label: "", text: "", board: null, lines: [] }, buttons: [] };
  return { desk, painted, state, scene };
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

test("a button of the table can be pressed only while it is of use", () => {
  const presses = [], held = [], { desk, state, scene } = table(), kinds = ["place", "draw"];
  const buttons = kinds.map((kind, i) => ({ kind, label: kind, asked: false, disabled: i === 1 }));
  assert.equal(desk.update({ ...state, buttons }), true);
  assert.equal(desk.update({ ...state, buttons }), false);
  scene.updateMatrixWorld(true);
  const pointer = ({ x, z }) => ({ ray: new THREE.Raycaster(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0)) });
  const [place, draw] = deskButtons(10, 10, 1.6, { reach: 0 }, 2, true);
  assert.equal(desk.at(pointer(place)).button, "place");
  assert.equal(desk.at(pointer(draw)).button, null);
  assert.equal(desk.at(pointer({ x: 0, z: 0 })), null);
  // Through the pointer: down and up on the same button is a press, and a drag is none.
  const { listen } = load("games/table/stage/input.ts", { three: THREE });
  const listeners = {}, canvas = {
    dataset: {}, toggleAttribute() {}, setPointerCapture() {}, addEventListener: (name, run) => { listeners[name] = run; }, removeEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
  };
  const camera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 100);
  camera.position.set(0, 30, 0); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  const placed = [];
  listen(canvas, { view: { camera, angle: { azimuth: 0, polar: 0, zoom: 1 }, turn() {} }, focus: { hover: null, cursor: null }, keyboard: false, active: () => true, pick: () => 7, walk: () => null,
    onFocus() {}, onCursor() {}, onTurn() {}, onPick: at => placed.push(at), onPress: button => presses.push(button),
    desk: { at: desk.at, hold: button => held.push(button) } });
  const event = ({ x, z }) => ({ pointerId: 1, pointerType: "touch", button: 0, clientX: (x + 20) * 2.5, clientY: (z + 20) * 2.5 });
  const tap = (from, to = from) => { listeners.pointerdown(event(from)); if (to !== from) listeners.pointermove(event(to)); listeners.pointerup(event(to)); };
  tap(place);
  assert.deepEqual([presses.join(), held.map(String).join()], ["place", "place,null"]);
  tap(draw); tap(place, { x: 0, z: 0 });
  assert.equal(presses.length, 1);
  assert.equal(placed.length, 0);
  tap({ x: 0, z: 0 });
  assert.deepEqual(placed, [7]);
});

test("a finger that rests on something is told what it is, and chooses nothing", () => {
  let under = "yacht";
  const timers = [], picked = [], told = [], { listen } = load("games/table/stage/input.ts", { three: THREE, "@/features/perabel/games/table/desk": load("games/table/desk.ts") }, { setTimeout: run => timers.push(run), clearTimeout: id => { if (id) timers[id - 1] = null; } });
  const listeners = {}, canvas = { dataset: {}, toggleAttribute() {}, setPointerCapture() {}, addEventListener: (name, run) => { listeners[name] = run; }, removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };
  const camera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 100);
  listen(canvas, { view: { camera, angle: { azimuth: 0, polar: 0, zoom: 1 }, turn() {} }, focus: { hover: null, cursor: null }, keyboard: false, active: () => true, pick: () => 7, walk: () => null, about: (pointer, mouse) => mouse ? under : "yacht",
    onFocus() {}, onCursor() {}, onTurn() {}, onPick: at => picked.push(at), onPress() {}, onAbout: about => told.push(about && about.name), desk: { at: () => null, hold() {} } });
  const finger = { pointerId: 1, pointerType: "touch", button: 0, clientX: 50, clientY: 50 }, wait = () => timers.splice(0).forEach(run => run?.());
  listeners.pointerdown(finger); wait(); assert.deepEqual(told, ["yacht"]);
  listeners.pointerup(finger); assert.deepEqual(told, ["yacht", null]); assert.equal(picked.length, 0);
  // A short tap still chooses, and a mouse has to stay for a while.
  listeners.pointerdown(finger); listeners.pointerup(finger); wait(); assert.deepEqual(picked, [7]); assert.equal(told.length, 2);
  const mouse = { ...finger, pointerType: "mouse" };
  const names = () => told.splice(0).filter(Boolean);
  names(); listeners.pointermove(mouse); assert.deepEqual(names(), []); wait(); assert.deepEqual(names(), ["yacht"]);
  listeners.pointerleave(mouse); assert.deepEqual(told.splice(0), [null]);
  listeners.pointermove(mouse); listeners.pointerleave(mouse); wait(); assert.deepEqual(names(), []);
  // Another name has to wait again, and what the scene does not name is not explained.
  listeners.pointermove(mouse); wait(); names(); under = "choice"; listeners.pointermove(mouse); assert.deepEqual(told.splice(0), [null]); wait(); assert.deepEqual(names(), ["choice"]);
  under = null; listeners.pointermove(mouse); assert.deepEqual(told.splice(0), [null]); wait(); assert.deepEqual(names(), []);
});

test("the page hears which button was pressed, and its buttons survive every tick of the clock", () => {
  const desk = createDesk(), pressed = [];
  desk.press("draw");
  desk.arm([{ kind: "draw", label: "", asked: false, disabled: false }], kind => pressed.push(kind));
  desk.put({ title: "room", players: [] });
  assert.equal(desk.get().buttons.length, 1);
  desk.press("draw");
  assert.deepEqual(pressed, ["draw"]);
});

test("a long room name is cut at the space nearest to its middle", () => {
  const { halves } = load("games/table/stage/desk-paint.ts", { "@/features/perabel/games/table/stage/textures": {} });
  assert.deepEqual([...halves("주말 저녁 오목 한 판")], ["주말 저녁", "오목 한 판"]);
  assert.deepEqual([...halves("가나다라마바사아")], ["가나다라", "마바사아"]);
});

test("a place keeps its things off the clock and the other signs, but a cup may stand close to them", () => {
  const { desk, state } = table({ aside: { reach: 2.25 } });
  assert.equal(desk.taken().length, 0);
  desk.update({ ...state, buttons: [{ kind: "resign" }] });
  desk.arrange(1.6);
  const spots = desk.taken().map(edges), { timer, note } = deskPlaces(10, 10, 1.6, { reach: 2.25 }), covers = thing => spots.some(spot => !apart(spot, edges(thing)));
  assert.equal(spots.length, 7);
  // The bread under its cloth in the café, which hid the seconds that were left
  assert.ok(covers({ x: 10.8, z: -2.2, w: 4, d: 4 }));
  assert.ok(covers({ x: timer.x + timer.w / 2, z: timer.z, w: 1, d: 1 }));
  assert.ok(!covers({ x: note.x, z: note.z + note.d / 2 + 1, w: 2.5, d: 2.6 }));
});
