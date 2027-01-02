import assert from "node:assert/strict";
import { catalog } from './helpers/game-catalog.mjs';
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";

function harness(fail = false) {
  const exports = {}, states = [], timers = new Map(), cleanup = [], copied = [];
  let timerId = 0;
  const stub = () => null;
  const dependencies = {
    '@/features/perabel/shared/game-catalog': catalog,
    "react": { useRef: value => ({ current: value }), useState: value => { const index = states.push(value) - 1; return [value, next => { states[index] = next; }]; }, useEffect: callback => { const dispose = callback(); if (dispose) cleanup.push(dispose); } },
    "react/jsx-runtime": jsx,
    "next/navigation": { useRouter: () => ({ replace: stub, push: stub }) },
    "next/image": { default: "img" }, "next/link": { default: stub },
    "next/dynamic": { default: () => stub },
    "motion/react": { motion: { div: "div", section: "section", aside: "aside" }, useReducedMotion: () => true },
    "lucide-react": { LoaderCircle: stub, Copy: stub, LogOut: stub, Spade: stub },
    "@/features/auth/logout-button": { LogoutButton: stub },
    "@/components/ui/button": { Button: stub },
    "@/features/perabel/shared/perabel-header": { PerabelHeader: stub },
    "@/features/perabel/room/room-lounge": { RoomLounge: stub },
    "@/features/perabel/room/room-options": { RoomOptions: stub }, "@/features/perabel/room/room-chat": { RoomChat: stub }, "@/features/perabel/room/room-roster": { RoomRoster: stub },
    "@/features/perabel/room/room-entrance": { useEntrance: () => ({ phase: null }) },
    "@/features/perabel/room/warm-game": { screens: {} },
    "@/features/perabel/lobby/lobby.css": {},
    "@/features/auth/use-auth-session": { useAuthSession: () => ({ isAdmin: false }) },
    "@/features/perabel/effects/effects-context": { EffectsContext: { Provider: "effects" } },
    "@/features/perabel/games/gomoku/gomoku-game": { GomokuGame: stub },
    "@/features/perabel/shared/room-provider": { useGameClient: () => ({ room: { roomCode: "ABC123", status: "playing", hostId: "a", players: ["a", "b"] }, viewerId: "a", status: "connected", client: {}, pending: false }) },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/room/perabel-room.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, URL, window: { location: { origin: "https://example.test" } },
    navigator: { clipboard: { writeText: async value => { if (fail) throw new Error(); copied.push(value); } } },
    setTimeout: (callback, delay) => { timers.set(++timerId, { callback, delay }); return timerId; }, clearTimeout: id => timers.delete(id),
    require: name => {if(name==='@/features/i18n/language-provider') return {useTranslation:()=>key=>key}; if (name in dependencies) return dependencies[name]; throw new Error(name); },
  });
  const tree = exports.PerabelRoom({ roomCode: "ABC123", game: true });
  function find(node) {
    if (!node || typeof node !== "object") return null;
    if (node.props?.onCopy) return { props: { onClick: node.props.onCopy } };
    if (node.props?.["aria-label"]?.includes("방 링크 복사")) return node;
    return [node.props?.children].flat(Infinity).map(find).find(Boolean);
  }
  return { copy: find(tree).props.onClick, states, timers, copied, cleanup };
}

test("copy notification disappears and repeated copies restart its expiry", async () => {
  const h = harness();
  await h.copy();
  assert.equal(h.states[0], "방 링크 복사됨");
  assert.deepEqual(h.copied, ["https://example.test/rooms/ABC123"]);
  const first = [...h.timers.keys()][0];
  await h.copy();
  assert.equal(h.timers.has(first), false);
  assert.equal(h.timers.size, 1);
  const timer = [...h.timers.values()][0];
  assert.equal(timer.delay, 2200);
  timer.callback();
  assert.equal(h.states[0], "");
  h.cleanup.forEach(dispose => dispose());
  assert.equal(h.timers.size, 0);
});

test("clipboard failure is also temporary", async () => {
  const h = harness(true);
  await h.copy();
  assert.equal(h.states[0], "복사 실패");
  [...h.timers.values()][0].callback();
  assert.equal(h.states[0], "");
});
