import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";
function compile(file, dependencies) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require: name => name==='@/features/i18n/language-provider' ? {useTranslation:()=>key=>key} : dependencies[name] });
  return exports;
}
const destinations = compile("../features/perabel/shared/room-destination.ts", {});
function harness() {
  let state = { status: "connecting", room: null, viewerId: "me" }, pathname = "/";
  const redirects = [], scenes = [];
  const router = { replace: path => redirects.push(path), prefetch: path => prefetched.push(path) }, prefetched = [];
  let phase = null;
  const client = { subscribe() {}, getSnapshot: () => state, getServerSnapshot: () => state };
  const provider = compile("../features/perabel/shared/room-provider.tsx", {
    react: { createContext: () => ({}), useContext: () => client, useEffect: effect => effect(), useSyncExternalStore: (_subscribe, snapshot) => snapshot() },
    "react/jsx-runtime": { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) },
    "next/navigation": { usePathname: () => pathname, useRouter: () => router },
    "motion/react": { useReducedMotion: () => false },
    "@/features/perabel/room/room-entrance": { EntranceContext: "entrance", RoomEntrance: "doors", useRoomEntrance: scene => { scenes.push(scene); return { phase }; } },
    "@/features/perabel/shared/room-destination": destinations, "@/features/perabel/shared/localize-room": { localizeRoom: room => room }, "@/features/perabel/shared/room-socket": {},
  });
  return {
    redirects, prefetched, scenes,
    render(next, path = "/", doors = null) {
      state = next; pathname = path; phase = doors;
      const page = provider.GameConnection({ children: "page content" });
      return page.type === "entrance" ? page.props.children[1] ? "doors over " + page.props.children[0] : page.props.children[0] : page;
    },
  };
}
const room = { roomCode: "ABC123", status: "watting" };
test("room recovery preserves the current page until the waiting room is ready", () => {
  const h = harness();
  assert.equal(h.render({ status: "connecting", room, viewerId: "me" }), "page content");
  assert.deepEqual(h.redirects, []);
  assert.equal(h.render({ status: "connected", room, viewerId: "me" }), "page content");
  assert.deepEqual(h.redirects, ["/rooms/ABC123"]);
  assert.equal(h.render({ status: "connected", room, viewerId: "me" }, "/rooms/ABC123"), "page content");
});
test("playing members recover straight into the game, including a different room URL", () => {
  const h = harness(), state = { status: "connected", viewerId: "me", room: { ...room, status: "playing" } };
  h.render(state); h.render(state, "/rooms/OTHER1");
  assert.deepEqual(h.redirects, ["/rooms/ABC123/game", "/rooms/ABC123/game"]);
  assert.equal(h.render(state, "/rooms/ABC123/game"), "page content");
});
test("a member who returned after a game recovers into the waiting room", () => {
  const h = harness();
  h.render({ status: "connected", viewerId: "me", room: { ...room, status: "playing", returnedIds: ["me"] } });
  assert.deepEqual(h.redirects, ["/rooms/ABC123"]);
});
test("expired memberships and explicit exits keep the room finder accessible", () => {
  const h = harness();
  assert.equal(h.render({ status: "connecting", room: null, viewerId: "" }), "page content");
  assert.deepEqual(h.redirects, []);
  assert.equal(h.render({ status: "connected", room: null, viewerId: "me" }), "page content");
  assert.deepEqual(h.redirects, []);
  assert.equal(h.render({ status: "reconnecting", room, viewerId: "me" }), "page content");
  assert.deepEqual(h.redirects, []);
});

test("interrupted connections preserve every game's board on the current room route", () => {
  const h = harness();
  const state = { status: "reconnecting", viewerId: "me", room: { ...room, status: "playing", gomoku: { phase: "playing" } } };
  assert.equal(h.render(state, "/rooms/ABC123/game"), "page content");
  assert.deepEqual(h.redirects, []);
  assert.equal(h.render(state, "/"), "page content");
  for (const gameType of ['chess', 'janggi', 'go', 'othello']) {
    assert.equal(h.render({ ...state, room: { ...state.room, gameType, gomoku: null } }, "/rooms/ABC123/game"), "page content");
  }
});

test("the page of the game takes over only when the doors have closed over the waiting room", () => {
  const h = harness(), waiting = { status: "connected", viewerId: "me", room }, state = { ...waiting, room: { ...room, status: "playing" } };
  h.render(waiting, "/rooms/ABC123");
  assert.equal(h.render(state, "/rooms/ABC123", "closing"), "doors over page content");
  assert.deepEqual([h.redirects, h.prefetched], [[], ["/rooms/ABC123/game"]]);
  h.render(state, "/rooms/ABC123", "closed");
  assert.deepEqual(h.redirects, ["/rooms/ABC123/game"]);
  assert.deepEqual(h.scenes, ["lounge", "game", "game"]);
  h.render(state, "/");
  assert.equal(h.scenes.at(-1), "none");
});

test("the page of a room that is gone leads to the lobby, and other rooms stay reachable", () => {
  const h = harness(), state = { status: "connected", room: null, viewerId: "me", goneRoom: "ABC123" };
  h.render(state, "/rooms/OTHER1"); h.render(state, "/");
  assert.deepEqual(h.redirects, []);
  h.render(state, "/rooms/ABC123/game");
  assert.deepEqual(h.redirects, ["/perabel/lobby"]);
});
