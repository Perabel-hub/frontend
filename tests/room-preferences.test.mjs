import { catalog, gameOptions, types } from './helpers/game-catalog.mjs';
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";

function harness(filename, component, props, extra = {}) {
  const states = [], calls = [], routes = [];
  let cursor = 0, tree, failure = false;
  const stub = () => null;
  const connection = { viewerId: "a", pending: false, status: "connected", room: { roomCode: "ROOM01", status: "watting", players: ["a", "b"] } };
  const client = { create: async input => { calls.push(input); return { roomCode: "NEW001" }; }, leave: async () => { calls.push("leave"); if (failure) throw new Error("offline"); } };
  const dependencies = { "@/features/perabel/shared/game-categories": { GameCategories: "categories" }, "@/features/perabel/shared/game-catalog": catalog, "@/features/perabel/shared/types": types, "@/features/perabel/shared/game-options": gameOptions,
    "@/features/perabel/room/game-option-fields": { GameOptionFields: stub },
    react: { useId: () => "capacity", useRef: current => ({ current }),
      useState(initial) { const index = cursor++; if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial; return [states[index], value => { states[index] = value; }]; },
      useRef(initial) { const index = cursor++; return states[index] ??= { current: initial }; },
      useEffect: stub, useMemo: factory => factory(), createContext: () => ({}), useSyncExternalStore: () => "",
    },
    "@/features/perabel/shared/game-preview": { GamePreview: stub },
    "react/jsx-runtime": jsx,
    "@/components/brand/brand": { Brand: "link" },
    "next/link": { default: "link" }, "next/navigation": { useRouter: () => ({ push: path => routes.push(path) }) },
    "lucide-react": new Proxy({}, { get: () => stub }),
    "@/features/perabel/shared/room-provider": { useGameClient: () => ({ ...connection, client }) },
    "@/features/perabel/room/room-profile": { RoomAvatar: stub, RoomIdentity: "identity", RoomProfileMenu: stub, useRoomProfile: () => ({ profile: { name: "나", photo: "" }, save: stub }) },
    "@/features/auth/use-auth-session": { useAuthSession: () => ({ userId: "a" }) },
    "@/features/auth/logout-button": { LogoutButton: stub },
    "@/features/auth/account-profile": {},
    "@/features/perabel/shared/game-dialog": { GameDialog: "dialog", WarningDialog: "warning-dialog", dialogPhoto: () => ({}) },
    "@/features/perabel/room/turn-time-slider": { TurnTimeSlider: "time-slider" },
    "@/features/perabel/room/room-lounge.css": {}, "@/features/perabel/shared/game-dialog.css": {}, "@/features/perabel/shared/perabel-header.css": {},
    "@/features/perabel/shared/use-tucked-header": { useTuckedHeader: stub },
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`../${filename}`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: name => {if(name==='@/features/i18n/language-provider') return {useTranslation:()=>key=>key,useLanguage:()=>({locale:'ko',setLocale:code=>calls.push(code)})}; if (name in dependencies) return dependencies[name]; throw new Error(name); },
    FormData: class { constructor(values) { this.values = values; } get(key) { return this.values[key] ?? null; } },
    Error, setTimeout, clearTimeout, ...extra,
  });
  function all(node, predicate) {
    if (!node || typeof node !== "object") return [];
    return [...(predicate(node) ? [node] : []), ...[node.props?.children].flat(Infinity).flatMap(child => all(child, predicate))];
  }
  const render = () => { cursor = 0; tree = exports[component](props); };
  render();
  return { calls, routes, connection, render, all: predicate => all(tree, predicate), find: predicate => all(tree, predicate)[0], fail: () => { failure = true; } };
}

test("room creation contains only name, game and optional password, and reserves spectator capacity", async () => {
  const h = harness("features/perabel/lobby/create-room-form.tsx", "CreateRoomForm", { onClose() {}, onCreated() {} });
  assert.equal(h.find(node => ["maxPlayers", "gomokuTurnSeconds", "boardSize"].includes(node.props?.name)), undefined);
  assert.equal(h.find(node => node.props?.id === "pb-room-password").props.value, "");
  assert.equal(h.find(node => node.props?.id === "pb-room-password").props.required, undefined);
  assert.equal(h.find(node => node.type === "input" && node.props.type === "checkbox"), undefined);
  const picker = h.find(node => node.type === "categories");
  assert.equal(picker.props.selected, "gomoku");
  for (const group of catalog.GAME_CATEGORIES) {
    const grid = picker.props.children(group.games);
    assert.deepEqual(Array.from(grid.props.children, label => label.props.children[0].props.value), Array.from(group.games));
  }
  h.find(node => node.props?.id === "pb-room-name").props.onChange({ target: { value: "우리 방" } }); h.render();
  await h.find(node => node.type === "form").props.onSubmit({ preventDefault() {} });
  assert.equal(h.calls[0].name, "우리 방");
  assert.equal(h.calls[0].gameType, "gomoku");
  assert.equal(h.calls[0].password, "");
  assert.equal(h.calls[0].maxPlayers, 16);
  h.find(node => node.props?.id === "pb-room-password").props.onChange({ target: { value: "private" } }); h.render();
  await h.find(node => node.type === "form").props.onSubmit({ preventDefault() {} });
  assert.equal(h.calls[1].password, "private");
});

test('suggested room names can be submitted directly and clear only on first focus', async () => {
  const h = harness('features/perabel/lobby/create-room-form.tsx', 'CreateRoomForm', { onClose() {}, onCreated() {} });
  const name = () => h.find(node => node.props?.id === 'pb-room-name');
  const suggested = name().props.value;
  assert.equal(typeof suggested, 'string');
  assert.ok(suggested.length > 0 && suggested.length <= 20);
  await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
  assert.equal(h.calls[0].name, suggested);
  name().props.onFocus(); h.render();
  assert.equal(name().props.value, '');
  name().props.onChange({ target: { value: 'My room' } }); h.render();
  name().props.onFocus(); h.render();
  assert.equal(name().props.value, 'My room');
});

test("gomoku settings default to 15x15 with both-color double-three enabled and offer four sizes", () => {
  const h = harness("features/perabel/room/room-options.tsx", "RoomOptions", { room: { name: "room", hostId: "a", status: "watting", gameType: "gomoku", maxPlayer: 16 }, mode: "game", open: true });
  const size = h.find(node => node.props?.name === "boardSize");
  assert.equal(size.props.defaultValue, 15);
  assert.deepEqual(Array.from(size.props.children, option => option.props.value), [9, 13, 15, 19]);
  assert.equal(h.find(node => node.props?.name === "gomokuForbidDoubleThree").props.defaultChecked, true);
});

test("the room logo leaves before navigating and repeated clicks do not leave twice", async () => {
  const h = harness("features/perabel/shared/perabel-header.tsx", "PerabelHeader", { roomCode: "ROOM01" });
  const logo = h.find(node => node.props?.className === "lounge-brand");
  let prevented = 0;
  logo.props.onClick({ preventDefault: () => prevented++ });
  logo.props.onClick({ preventDefault: () => prevented++ });
  await new Promise(setImmediate);
  assert.equal(prevented, 2); assert.deepEqual(h.calls, ["leave"]); assert.deepEqual(h.routes, ["/"]);
  const failed = harness("features/perabel/shared/perabel-header.tsx", "PerabelHeader", { roomCode: "ROOM01" });
  failed.fail(); failed.find(node => node.props?.className === "lounge-brand").props.onClick({ preventDefault() {} });
  await new Promise(setImmediate); assert.deepEqual(failed.routes, []);
});

test("an in-game logo tap is accepted even while a move is pending", async () => {
  const h = harness("features/perabel/shared/perabel-header.tsx", "PerabelHeader", { roomCode: "ROOM01" });
  h.connection.room.status = "playing"; h.connection.pending = true; h.render();
  h.find(node => node.props?.className === "lounge-brand").props.onClick({ preventDefault() {} });
  await new Promise(setImmediate);
  assert.deepEqual(h.calls, ["leave"]);
  assert.deepEqual(h.routes, ["/"]);
});

test("profile editing waits for persistence, disables repeated saves and retains failures for retry", async () => {
  let resolve, reject;
  const saves = [];
  let pending = new Promise((done, fail) => { resolve = done; reject = fail; });
  const h = harness("features/perabel/room/room-profile.tsx", "RoomProfileMenu", {
    profile: { name: "기존 이름", photo: "" }, viewerId: "a", save: value => { saves.push(value); return pending; },
  });
  h.find(node => node.type === "button" && [node.props.children].flat().includes("내정보")).props.onClick({currentTarget:{closest:()=>null}}); h.render();
  const actions = () => h.find(node => node.props?.className === "dialog-actions");
  const change = (name, value) => { h.find(n => n.props?.name === name).props.onChange({ target: { value } }); h.render(); };
  assert.ok(actions());
  assert.equal(h.find(n => n.props?.children === "취소").props.disabled, true);
  assert.equal(h.find(n => n.props?.type === "submit").props.disabled, true);
  assert.equal(h.find(n => n.type === "dialog").props.showCloseButton, false);
  change("bio", "한 줄 소개");
  h.find(n => n.props?.children === "취소").props.onClick(); h.render();
  assert.ok(actions());
  assert.equal(h.find(n => n.props?.type === "submit").props.disabled, true);
  assert.equal(h.find(n => n.props?.name === "bio").props.value, "");
  change("name", "새 이름");
  change("bio", "오목 한 판");
  const submit = () => h.find(node => node.type === "form").props.onSubmit({ preventDefault() {} });
  const first = submit(); submit(); h.render();
  assert.equal(saves.length, 1);
  assert.equal(h.find(node => node.type === "button" && node.props.type === "submit").props.disabled, true);
  reject(new Error("저장 실패")); await first; h.render();
  assert.equal(h.find(node => node.type === "warning-dialog").props.message, "저장 실패");
  pending = new Promise(done => { resolve = done; });
  const retry = submit(); resolve(); await retry; h.render();
  assert.equal(h.find(node => node.type === "form"), undefined);
  assert.equal(saves[1].bio, "오목 한 판");
  assert.equal(saves[1].name, "새 이름");
});

test("choosing a language applies it and closes the profile menu", () => {
  const profile = harness("features/perabel/room/room-profile.tsx", "RoomProfileMenu", { profile: { name: "나", photo: "" }, viewerId: "a", save() {} });
  const events = [];
  profile.find(node => node.type === "details").props.ref.current = {
    removeAttribute: name => events.push(`remove ${name}`),
    querySelector: name => ({ focus: () => events.push(`focus ${name}`) }),
  };
  const { onSelected } = profile.find(node => typeof node.props?.onSelected === "function").props;
  const props = { open: false, setOpen: value => { props.open = value; }, onSelected };
  const language = harness("features/perabel/room/room-profile.tsx", "LanguageMenu", props);
  const trigger = () => language.find(node => node.type === "button");
  const english = () => language.find(node => node.props?.lang === "en");
  trigger().props.onClick(); language.render();
  assert.ok(english());
  trigger().props.onClick(); language.render();
  assert.equal(english(), undefined);
  // Hovering opens the list, and the click that follows must not close it again.
  language.find(node => node.props?.className === "profile-language").props.onPointerEnter({ pointerType: "mouse" }); language.render();
  trigger().props.onClick(); language.render();
  assert.ok(english());
  assert.deepEqual(events, []);
  english().props.onClick(); language.render();
  assert.deepEqual(language.calls, ["en"]);
  assert.deepEqual(events, ["remove open", "focus summary"]);
  assert.equal(english(), undefined);
});
