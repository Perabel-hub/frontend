import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";
function harness(touch = true) {
  const states = [],
    moves = [], effects = [];
  let resizeActions, observerDisconnected = false, unread = 0;
  let cursor = 0,
    game = {
      id: "game",
      size: 15,
      turnSeconds: 60,
      endsAt: Date.now() + 60000,
      phase: "playing",
      players: ["a", "b"],
      moves: [],
      board: Array(225).fill(0),
      turnId: "a",
      winnerId: null,
      winningCells: [],
    };
  const connection = { viewerId: "a", status: "connected", pending: false };
  let room = { name: "room", hostId: "a", disconnected: {} };
  const stub = () => null;
  const dependencies = {
    "@/features/perabel/shared/types": { memberName: (room, id, viewerId, ownName) => id === viewerId ? ownName : room.memberProfiles?.[id]?.name ?? "플레이어 2" },
    react: {
      useState: (initial) => {
        const i = cursor++;
        if (!(i in states)) states[i] = typeof initial === "function" ? initial() : initial;
        return [
          states[i],
          (next) => {
            states[i] = typeof next === "function" ? next(states[i]) : next;
          },
        ];
      },
      useEffect: effect => effects.push(effect),
      useMemo: (factory) => factory(),
      useCallback: (callback) => callback,
      memo: (component) => component,
      useRef: (initial) => {
        const i = cursor++;
        if (!(i in states)) states[i] = { current: initial };
        return states[i];
      },
    },
    "react/jsx-runtime": jsx,
    "motion/react": { motion: { section: "section", span: "span", small: "small", strong: "strong", div: "div", i: "i" }, useReducedMotion: () => true },
    "lucide-react": new Proxy({}, { get: () => stub }),
    "next/navigation": { useRouter: () => ({}) },
    "@/features/perabel/shared/room-provider": {
      useGameClient: () => ({
        ...connection,
        client: {
          gomokuMove: async (...args) => {
            moves.push(args);
          },
        },
      }),
    },
    "@/features/perabel/room/room-profile": { RoomAvatar: stub, RoomIdentity: stub, useRoomProfile: () => ({ profile: { name: "나", photo: "" } }) },
    "@/features/perabel/shared/use-touch-device": { useTouchDevice: () => touch },
    "@/features/perabel/room/room-chat": { RoomChat: stub },
    "@/features/perabel/room/use-room-chat-unread": { useRoomChatUnread: () => unread },
    "@/features/perabel/shared/game-spectators": { GameSpectators: stub },
    "@/features/perabel/shared/game-dialog": { GameDialog: stub },
    "@/features/perabel/games/gomoku/gomoku-drawer": { GomokuDrawer: stub },
    "@/features/perabel/games/gomoku/gomoku-responsive.css": {},
    "@/features/perabel/games/gomoku/gomoku.css": {},
    "@/features/perabel/games/gomoku/gomoku-wood.css": {},
  };
  function loadModule(filename) {
    const exports = {};
    vm.runInNewContext(
      ts.transpileModule(readFileSync(new URL(`../features/perabel/games/gomoku/${filename}`, import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
      }).outputText,
      {
        exports,
        ResizeObserver: class {
          constructor(callback) { resizeActions = callback; }
          observe() {}
          disconnect() { observerDisconnected = true; }
        },
        getComputedStyle: () => ({ rowGap: "8px" }),
        require: (name) => {
          if (name in dependencies) return dependencies[name];
          throw new Error(name);
        },
      },
    );
    return exports;
  }
  dependencies["@/features/perabel/games/gomoku/gomoku-format"] = loadModule("gomoku-format.ts");
  dependencies["@/features/perabel/games/gomoku/gomoku-board"] = loadModule("gomoku-board.tsx");
  const { GomokuBoard } = dependencies["@/features/perabel/games/gomoku/gomoku-board"];
  const exports = loadModule("gomoku-game.tsx");
  let tree, parent;
  function all(node, predicate) {
    if (!node || typeof node !== "object") return [];
    return [...(predicate(node) ? [node] : []), ...[node.props?.children].flat(Infinity).flatMap((child) => all(child, predicate))];
  }
  function render(change = {}, options = {}) {
    game = { ...game, ...change };
    Object.assign(connection, options.connection);
    room = { ...room, ...options.room };
    if (options.unread !== undefined) unread = options.unread;
    cursor = 0;
    effects.length = 0;
    parent = exports.GomokuGame({ room, game });
    const board = all(parent, (node) => node.type === GomokuBoard)[0];
    tree = GomokuBoard(board.props);
  }
  render();
  return {
    moves,
    render,
    gameNode: (predicate) => all(parent, predicate)[0],
    cell: (index) => all(tree, (node) => node.props?.className === "gm-cell")[index],
    button: (name) => all(tree, (node) => node.props?.className === name)[0],
    board: () => all(tree, (node) => node.props?.className === "gm-board")[0],
    mountActionLayout(element) {
      all(parent, node => node.props?.className === "gm-desktop-actions")[0].props.ref.current = element;
      return effects.at(-1)();
    },
    resizeActions: () => resizeActions(),
    observerDisconnected: () => observerDisconnected,
  };
}
test("choosing a mobile intersection previews it and sends only after confirmation", async () => {
  const h = harness();
  h.cell(0).props.onClick();
  h.render();
  assert.equal(h.moves.length, 0);
  assert.equal(h.cell(0).props["aria-pressed"], true);
  await h.button("gm-place-button").props.onClick();
  assert.deepEqual(h.moves, [["game", 0, 0, 0]]);
});
test("a turn update invalidates the previously selected coordinate", async () => {
  const h = harness();
  h.cell(0).props.onClick();
  h.render({ turnId: "b" });
  assert.equal(h.button("gm-place-button").props.disabled, true);
  await h.button("gm-place-button").props.onClick();
  assert.equal(h.moves.length, 0);
});
test("occupied intersections cannot be selected and tapping another intersection changes the candidate", () => {
  const h = harness(),
    board = Array(225).fill(0);
  board[0] = 1;
  h.render({ board });
  h.cell(0).props.onClick();
  h.render();
  assert.equal(h.button("gm-place-button").props.disabled, true);
  h.cell(1).props.onClick();
  h.render();
  h.cell(2).props.onClick();
  h.render();
  assert.equal(h.cell(1).props["aria-pressed"], false);
  assert.equal(h.cell(2).props["aria-pressed"], true);
  assert.equal(h.button("gm-cancel-selection"), undefined);
  assert.equal(h.moves.length, 0);
});
test("PC clicks place stones immediately and have no confirmation controls", () => {
  const h = harness(false);
  h.cell(1).props.onClick();
  assert.deepEqual(h.moves, [["game", 1, 0, 0]]);
  assert.equal(h.button("gm-place-button"), undefined);
});

test("touch dragging follows the pointer and releases at the final intersection without placing", async () => {
  const h = harness();
  const target = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 150, height: 150 }), setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {} };
  const event = (x, y) => ({ currentTarget: target, pointerId: 1, button: 0, clientX: x, clientY: y, preventDefault() {} });
  const handlers = h.board().props;
  handlers.onPointerDown(event(5, 5));
  handlers.onPointerMove(event(25, 35));
  handlers.onPointerUp(event(45, 55));
  h.render();
  assert.equal(h.cell(0).props["aria-pressed"], false);
  assert.equal(h.cell(0).props.children, null);
  assert.equal(Array.from({ length: 225 }, (_, index) => h.cell(index)).filter(cell => cell.props["aria-pressed"]).length, 1);
  assert.equal(h.cell(5 * 15 + 4).props["aria-pressed"], true);
  assert.equal(h.moves.length, 0);
  await h.button("gm-place-button").props.onClick();
  assert.deepEqual(h.moves, [["game", 4, 5, 0]]);
});

test("touch intersections never render a second hover preview, while desktop intersections keep it", () => {
  const touch = harness(), desktop = harness(false);
  for (let index = 0; index < 225; index++) assert.equal(touch.cell(index).props.children, null);
  assert.equal(desktop.cell(0).props.children.props.className, "gm-preview");
});

test("unlimited turns allow placement without a countdown", () => {
  const h = harness(false);
  h.render({ turnSeconds: 0, endsAt: 0 });
  h.cell(1).props.onClick();
  assert.deepEqual(h.moves, [["game", 1, 0, 0]]);
});

for (const [label, game, options] of [
  ["a finished game", { phase: "finished" }, {}],
  ["an expired turn", { endsAt: 1 }, {}],
  ["a pending command", {}, { connection: { pending: true } }],
  ["a disconnected client", {}, { connection: { status: "closed" } }],
  ["a paused match", {}, { room: { disconnected: { b: Date.now() + 60000 } } }],
  ["a spectator", {}, { connection: { viewerId: "watcher" } }],
]) {
  test(`placement is blocked for ${label}`, () => {
    const h = harness(false);
    h.render(game, options);
    h.cell(0).props.onClick();
    assert.equal(h.cell(0).props["aria-disabled"], true);
    assert.equal(h.moves.length, 0);
  });
}

test("a new game or updated move sequence invalidates the previous candidate", () => {
  for (const change of [{ id: "next-game" }, { moves: [{ x: 1, y: 1, stone: 1 }] }]) {
    const h = harness();
    h.cell(0).props.onClick();
    h.render(change);
    assert.equal(h.cell(0).props["aria-pressed"], false);
    assert.equal(h.button("gm-place-button").props.disabled, true);
  }
});

test("move labels and winning stones follow the current history after a takeback", () => {
  const h = harness(false);
  const board = Array(225).fill(0);
  board[0] = 1;
  board[1] = 2;
  h.render({ board, moves: [{ x: 0, y: 0, stone: 1 }, { x: 1, y: 0, stone: 2 }], winningCells: [0, 1] });
  assert.equal(h.cell(0).props["aria-label"], "A15 흑, 1수");
  assert.equal(h.cell(1).props["aria-label"], "B15 백, 2수, 마지막 착수");
  assert.equal(h.cell(1).props.children.props["data-winning"], true);

  h.render({ board: [1, ...Array(224).fill(0)], moves: [{ x: 0, y: 0, stone: 1 }], winningCells: [] });
  assert.equal(h.cell(0).props["aria-label"], "A15 흑, 1수, 마지막 착수");
  assert.equal(h.cell(1).props["aria-label"], "B15 빈 자리");
  assert.equal(h.cell(0).props.children.props["data-winning"], false);
});

test("keyboard-generated clicks do not select or place stones", () => {
  for (const touch of [false, true]) {
    const h = harness(touch);
    assert.equal(h.cell(0).props.onKeyDown, undefined);
    assert.equal(h.cell(0).props.tabIndex, -1);
    h.cell(0).props.onClick({ detail: 0 });
    h.render();
    assert.equal(h.moves.length, 0);
    assert.equal(h.cell(0).props["aria-pressed"], false);
    if (touch) assert.equal(h.button("gm-place-button").props.disabled, true);
  }
});

test("keyboard activation cannot confirm a touch selection", async () => {
  const h = harness();
  h.cell(0).props.onClick({ detail: 1 });
  h.render();
  assert.equal(h.button("gm-place-button").props.disabled, false);
  await h.button("gm-place-button").props.onClick({ detail: 0 });
  assert.equal(h.moves.length, 0);
  await h.button("gm-place-button").props.onClick({ detail: 1 });
  assert.equal(h.moves.length, 1);
});

test("canceling a touch gesture clears the preview without sending a move", () => {
  const h = harness();
  h.cell(0).props.onClick();
  h.render();
  h.board().props.onPointerCancel();
  h.render();
  assert.equal(h.cell(0).props["aria-pressed"], false);
  assert.equal(h.moves.length, 0);
});


test("mobile menu and chat open separately and close through their drawer", () => {
  const h = harness();
  const trigger = label => h.gameNode(node => node.type === "button" && node.props["aria-label"] === label);
  const drawer = () => h.gameNode(node => node.props?.id === "gm-menu-drawer" || node.props?.id === "gm-chat-drawer");
  assert.equal(drawer(), undefined);
  trigger("더보기").props.onClick(); h.render();
  assert.equal(drawer().props.id, "gm-menu-drawer");
  assert.equal(drawer().props.showHeading, false);
  assert.equal(trigger("더보기").props["aria-expanded"], true);
  trigger("채팅").props.onClick(); h.render();
  assert.equal(drawer().props.id, "gm-chat-drawer");
  assert.equal(drawer().props.showHeading, true);
  assert.equal(trigger("더보기").props["aria-expanded"], false);
  drawer().props.onClose(); h.render();
  assert.equal(drawer(), undefined);
  assert.equal(trigger("채팅").props["aria-expanded"], false);
});

test("the takeback action explicitly says it sends a request", () => {
  const h = harness();
  h.render({ allowUndo: true });
  const action = h.gameNode(node => node.props?.className === "gm-undo");
  assert.equal(action.props.children[1].props.children, "무르기 요청");
});

test("desktop actions switch between one and two columns as the available panel height changes", () => {
  const h = harness(false);
  h.render({ allowUndo: true });
  const buttons = Array.from({ length: 6 }, () => ({ tagName: "BUTTON", getBoundingClientRect: () => ({ height: 44 }) }));
  const element = { clientHeight: 350, dataset: {}, querySelector: () => ({ children: buttons }) };
  const cleanup = h.mountActionLayout(element);
  assert.equal(element.dataset.columns, "1");
  element.clientHeight = 200;
  h.resizeActions();
  assert.equal(element.dataset.columns, "2");
  element.clientHeight = 304;
  h.resizeActions();
  assert.equal(element.dataset.columns, "1");
  cleanup();
  assert.equal(h.observerDisconnected(), true);
});

test("the mobile header shows the room title and unread badge, and the menu reserves both player profiles", () => {
  const h = harness();
  h.render({}, { room: { name: "우리 오목방", memberProfiles: { b: { name: "상대방", photo: "" } } }, unread: 7 });
  assert.equal(h.gameNode(node => node.props?.className === "gm-mobile-room-title").props.children, "우리 오목방");
  assert.equal(h.gameNode(node => node.props?.className === "gm-chat-badge").props.children, 7);
  h.gameNode(node => node.props?.["aria-label"] === "더보기").props.onClick();
  h.render();
  const profiles = h.gameNode(node => node.props?.className === "gm-drawer-players").props.children;
  assert.deepEqual(profiles.map(node => node.props["data-player-id"]), ["a", "b"]);
  assert.deepEqual(profiles.map(node => node.props.children[1].props.children), ["나", "상대방"]);
  h.render({}, { unread: 0 });
  assert.equal(h.gameNode(node => node.props?.className === "gm-chat-badge"), undefined);
});

test("reconnection blocks play with a modal until the server resumes or finishes the game", () => {
  const h = harness(false);
  const popup = () => h.gameNode(node => node.props?.className === "gm-reconnect-dialog");
  h.render({}, { room: { disconnected: { b: Date.now() + 30000 } } });
  assert.equal(popup().props.title, "재접속 대기");
  assert.equal(popup().props.dismissible, false);
  assert.equal(h.cell(0).props["aria-disabled"], true);
  h.cell(0).props.onClick();
  assert.equal(h.moves.length, 0);
  h.render({}, { room: { disconnected: {} } });
  assert.equal(popup(), undefined);
  h.render({}, { connection: { status: "reconnecting" } });
  assert.equal(popup().props.dismissible, false);
  h.render({ phase: "finished" });
  assert.equal(popup(), undefined);
});
