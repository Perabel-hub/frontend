import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";
function harness(touch = true) {
  const states = [], moves = [], commands = [];
  let activeStates = states;
  const componentStates = new Map();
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
  const view3d = { enabled: false, unavailable: false, toggle: (next) => { view3d.enabled = next; } };
  const dependencies = {
    "@/features/perabel/shared/types": { matchPaused: room => !!room.loading || Object.keys(room.disconnected ?? {}).length > 0, memberName: (room, id, viewerId, ownName) => id === viewerId ? ownName : room.memberProfiles?.[id]?.name ?? "플레이어 2" },
    react: {
      createContext: () => ({ Provider: "match-actions" }),
      useContext: () => [],
      useState: (initial) => {
        const i = cursor++, bucket = activeStates;
        if (!(i in bucket)) bucket[i] = typeof initial === "function" ? initial() : initial;
        return [
          bucket[i],
          (next) => {
            bucket[i] = typeof next === "function" ? next(bucket[i]) : next;
          },
        ];
      },
      useEffect: stub,
      useSyncExternalStore: (_subscribe, _snapshot, serverSnapshot) => serverSnapshot(),
      useMemo: (factory) => factory(),
      useCallback: (callback) => callback,
      memo: (component) => component,
      useRef: (initial) => {
        const i = cursor++;
        if (!(i in activeStates)) activeStates[i] = { current: initial };
        return activeStates[i];
      },
    },
    "react/jsx-runtime": jsx,
    "motion/react": { motion: { section: "section", span: "span", small: "small", strong: "strong", div: "div", i: "i" }, useReducedMotion: () => true },
    "lucide-react": new Proxy({}, { get: () => stub }),
    "next/navigation": { useRouter: () => ({}) },
    "@/features/perabel/shared/room-provider": {
      useGameActions: () => dependencies["@/features/perabel/shared/room-provider"].useGameClient().client,
      useGameSelector: (select) => select(connection),
      useGameClient: () => ({
        ...connection,
        client: {
          gomokuMove: async (...args) => {
            moves.push(args);
          },
          gomokuUndo: async (...args) => { commands.push(["undo", ...args]); },
          stopGame: async () => { commands.push(["stop"]); },
          returnToRoom: async () => { commands.push(["return"]); },
        },
      }),
    },
    "@/features/perabel/room/room-profile": { RoomAvatar: stub, RoomIdentity: stub, useRoomProfile: () => ({ profile: { name: "나", photo: "" } }) },
    "@/features/perabel/shared/use-touch-device": { useTouchDevice: () => touch },
    "@/features/perabel/shared/use-narrow-screen": { useNarrowScreen: () => touch },
    "@/features/perabel/shared/use-view-3d": { useView3D: () => view3d },
    "@/features/perabel/shared/graphics-setting": { GraphicsSetting: stub },
    "@/features/perabel/games/board/board-view": { BoardView: "board-view" },
    "@/features/perabel/games/table/places": { places: ["cafe"], placeNames: { cafe: "카페" } },
    "@/features/perabel/games/table/places.css": {},
    "@/features/perabel/shared/round-menu": { RoundMenu: "round-menu" },
    "@/features/perabel/shared/view-3d-menu": { View3DMenu: "view-3d-menu", PlaceSetting: stub },
    "@/features/perabel/room/room-entrance": { useEntrance: () => ({ phase: null }) },
    "@/features/perabel/room/side-chat": { SideChat: "side-chat" },
    "@/features/perabel/room/room-chat": { RoomChat: stub },
    "@/features/perabel/room/mobile-room-chat": { MobileRoomChat: "mobile-room-chat" },
    "@/features/perabel/shared/game-spectators": { GameSpectators: stub },
    "@/features/perabel/shared/game-dialog": { GameDialog: stub },
    "@/features/perabel/shared/game-result-dialog": { GameResultDialog: stub },
    "@/features/perabel/shared/room-drawer": { RoomDrawer: "room-drawer" },
    "@/features/perabel/shared/bottom-bar": { BottomBar: "bottom-bar" },
    "@/features/perabel/shared/match-actions.css": {}, "@/features/perabel/shared/reconnect-dialog.css": {},
    "@/features/perabel/games/table/flat-desk": { FlatDesk: "flat-desk" },
    "@/features/perabel/games/gomoku/gomoku-responsive.css": {},
    "@/features/perabel/games/gomoku/gomoku.css": {},
    "@/features/perabel/games/gomoku/gomoku-wood.css": {},
    "@/features/perabel/games/gomoku/gomoku-controls.css": {},
  };
  function loadModule(filename) {
    const exports = {};
    vm.runInNewContext(
      ts.transpileModule(readFileSync(new URL(`../features/perabel/games/gomoku/${filename}`, import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
      }).outputText,
      {
        exports,
        require: (name) => {
          if(name==="@/features/i18n/language-provider")return {useTranslation:()=>key=>key};
          if (name in dependencies) return dependencies[name];
          if (name.startsWith("@/features/perabel/games/gomoku/")) {
            const basename = name.split("/").at(-1);
            const filename = basename + (basename.startsWith("use-") || ["gomoku-clock", "gomoku-permissions", "gomoku-forbidden"].includes(basename) ? ".ts" : ".tsx");
            return dependencies[name] = loadModule(filename);
          }
          throw new Error(name);
        },
      },
    );
    return exports;
  }
  dependencies["@/features/perabel/games/table/desk"] = loadModule("../table/desk.ts");
  dependencies["@/features/perabel/games/board/win-timing"] = loadModule("../board/win-timing.ts");
  const { MenuActions } = dependencies["@/features/perabel/shared/match-actions"] = loadModule("../../shared/match-actions.tsx");
  dependencies["@/features/perabel/games/gomoku/gomoku-format"] = loadModule("gomoku-format.ts");
  dependencies["@/features/perabel/games/gomoku/gomoku-board"] = loadModule("gomoku-board.tsx");
  const { GomokuBoard } = dependencies["@/features/perabel/games/gomoku/gomoku-board"];
  dependencies["@/features/perabel/shared/match-players"] = loadModule("../../shared/match-players.tsx");
  dependencies["@/features/perabel/shared/match-menu"] = loadModule("../../shared/match-menu.tsx");
  dependencies["@/features/perabel/shared/match-tools"] = loadModule("../../shared/match-tools.tsx");
  dependencies["@/features/perabel/shared/reconnect-dialog"] = loadModule("../../shared/reconnect-dialog.tsx");
  const exports = loadModule("gomoku-game.tsx");
  let tree, parent;
  function all(node, predicate) {
    if (!node || typeof node !== "object") return [];
    if (node.type === MenuActions) return MenuActions(node.props).flatMap(child => all(child, predicate));
    return [...(predicate(node) ? [node] : []), ...[node.props?.children].flat(Infinity).flatMap((child) => all(child, predicate))];
  }
  function render(change = {}, options = {}) {
    game = { ...game, ...change };
    Object.assign(connection, options.connection);
    room = { ...room, ...options.room };
    cursor = 0; activeStates = states;
    const shell = exports.GomokuGame({ room, game });
    function expand(node, key = "root") {
      if (!node || typeof node !== "object") return node;
      if (Array.isArray(node)) return node.map((child, i) => expand(child, key + ":" + i));
      if (typeof node.type === "function" && node.type !== GomokuBoard && (node.type.name.startsWith("Gomoku") || ["MatchPlayers", "MatchMenu", "MatchTools", "ReconnectDialog", "ConnectionDialog"].includes(node.type.name))) {
        const componentKey = key + ":" + node.type.name;
        if (!componentStates.has(componentKey)) componentStates.set(componentKey, []);
        activeStates = componentStates.get(componentKey); cursor = 0;
        return expand(node.type(node.props), componentKey);
      }
      return { ...node, props: { ...node.props, children: expand(node.props?.children, key + ":children") } };
    }
    parent = expand(shell);
    activeStates = componentStates.get("board") ?? [];
    componentStates.set("board", activeStates); cursor = 0;
    const board = all(parent, (node) => node.type === GomokuBoard)[0];
    tree = GomokuBoard(board.props);
  }
  render();
  return {
    moves,
    commands,
    render,
    gameNode: (predicate) => all(parent, predicate)[0],
    cell: (index) => all(tree, (node) => node.props?.className === "gm-cell")[index],
    button: (name) => all(tree, (node) => node.props?.className === name)[0],
    board: () => all(tree, (node) => node.props?.className === "board-surface gm-board")[0],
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

test("finished games automatically show move order for board review and still allow hiding it", () => {
  const h = harness(false);
  const board = Array(225).fill(0); board[0] = 1; board[1] = 2;
  h.render({ board, moves: [{ x: 0, y: 0, stone: 1 }, { x: 1, y: 0, stone: 2 }] });
  const toggle = () => h.gameNode(node => node.props?.["aria-label"] === "수순 표시");
  toggle().props.onChange({ target: { checked: false } }); h.render();
  assert.equal(h.button("gm-move-number"), undefined);
  h.render({ phase: "finished" });
  assert.equal(toggle().props.checked, true);
  assert.equal(h.button("gm-move-number").props.children, 1);
  toggle().props.onChange({ target: { checked: false } }); h.render();
  assert.equal(toggle().props.checked, false);
  assert.equal(h.button("gm-move-number"), undefined);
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


test("opening the shared mobile chat closes the game menu", () => {
  const h = harness();
  const trigger = label => h.gameNode(node => node.type === "button" && node.props["aria-label"] === label);
  const drawer = () => h.gameNode(node => node.props?.id === "gm-menu-drawer" || node.props?.id === "gm-chat-drawer");
  assert.equal(drawer(), undefined);
  trigger("메뉴").props.onClick(); h.render();
  assert.equal(drawer().props.id, "gm-menu-drawer");
  assert.equal(drawer().props.heading, h.gameNode(node => node.props?.className === "gm-mobile-room-title").props.children);
  assert.equal(trigger("메뉴").props["aria-expanded"], true);
  h.gameNode(node => node.type === "mobile-room-chat").props.onOpen(); h.render();
  assert.equal(drawer(), undefined);
  assert.equal(trigger("메뉴").props["aria-expanded"], false);
});

test("the takeback action explicitly says it sends a request", () => {
  const h = harness();
  h.render({ allowUndo: true });
  const action = h.gameNode(node => node.props?.className === "gm-undo");
  assert.equal(action.props.children[1].props.children, "무르기 요청");
});

test("disabled takebacks remain visible and only enabled takebacks can submit a request", async () => {
  const h = harness(false);
  const action = () => h.gameNode(node => node.props?.className === "gm-undo");
  h.render({ allowUndo: false, moves: [{ x: 0, y: 0, stone: 1 }] });
  assert.equal(action().props.disabled, true);
  action().props.onClick();
  assert.equal(h.commands.length, 0);
  h.render({ allowUndo: true });
  assert.equal(action().props.disabled, false);
  action().props.onClick(); await Promise.resolve();
  assert.deepEqual(h.commands, [["undo", "game", 1, "request"]]);
  h.render({}, { connection: { viewerId: "watcher" } });
  assert.equal(action(), undefined);
});

test("return is hidden for guests and only the host can stop an active game", async () => {
  const h = harness(false);
  const action = () => h.gameNode(node => node.props?.className === "gm-return-button");
  h.render({}, { connection: { viewerId: "b" } });
  assert.equal(action(), undefined);
  assert.equal(h.gameNode(node => node.props?.title === "대국을 중단할까요?"), undefined);
  h.render({}, { connection: { viewerId: "a" } });
  assert.equal(action().props.disabled, false);
  action().props.onClick(); h.render();
  assert.ok(h.gameNode(node => node.props?.title === "대국을 중단할까요?"));
  await h.gameNode(node => node.type === "button" && node.props?.children === "대기방으로").props.onClick();
  assert.deepEqual(h.commands, [["stop"]]);
});

test("finished games allow guests to return and the game menu has no leave-room action", async () => {
  const h = harness(false);
  assert.equal(h.gameNode(node => node.props?.["aria-label"] === "방 나가기"), undefined);
  h.render({ phase: "finished" }, { connection: { viewerId: "b" } });
  const action = h.gameNode(node => node.props?.className === "gm-return-button");
  assert.equal(action.props.disabled, false);
  action.props.onClick(); await Promise.resolve();
  assert.deepEqual(h.commands, [["return"]]);
});

test("takeback, draw and resignation are in the menu, beside the board and not in the left player panel", () => {
  const h = harness(false);
  h.render({ allowUndo: true });
  const names = node => !node || typeof node !== "object" ? [] : node.type?.name === "MenuActions" ? node.type(node.props).flatMap(names) : [node.props?.className, ...[node.props?.children].flat(Infinity).flatMap(names)];
  const actions = ["gm-undo", "gm-draw", "gm-surrender"], menu = names(h.gameNode(node => node.type === "round-menu" && node.props.label === "메뉴"));
  const panel = names(h.gameNode(node => node.props?.className === "gm-controls"));
  for (const action of actions) { assert.ok(menu.includes(action), action); assert.ok(!panel.includes(action), action); }
  assert.equal(h.gameNode(node => node.type === "match-actions").props.value.map(action => action.kind).join(), "undo,draw,resign");
  h.render({}, { connection: { viewerId: "watcher" } });
  assert.equal(h.gameNode(node => node.type === "match-actions").props.value.length, 0);
});

test("the mobile header shows the room title and the menu reserves both player profiles", () => {
  const h = harness();
  h.render({}, { room: { name: "우리 오목방", memberProfiles: { b: { name: "상대방", photo: "" } } }, unread: 7 });
  assert.equal(h.gameNode(node => node.props?.className === "gm-mobile-room-title").props.children, "우리 오목방");
  const more = h.gameNode(node => node.type === "button" && node.props["aria-label"] === "메뉴");
  assert.equal(String(more.props.children.props["aria-hidden"]), "true");
  assert.equal(typeof more.props.children, "object");
  h.gameNode(node => node.props?.["aria-label"] === "메뉴").props.onClick();
  h.render();
  const profiles = h.gameNode(node => node.props?.className === "gm-drawer-players").props.children;
  assert.deepEqual(profiles.map(node => node.props["data-player-id"]), ["a", "b"]);
  assert.deepEqual(profiles.map(node => node.props.children[1].props.children), ["나", "상대방"]);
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
  // A server that cannot be reached is told in the same way after the match.
  h.render({ phase: "finished" });
  assert.equal(popup().props.title, "연결 복구 중");
  h.render({}, { connection: { status: "closed" } });
  assert.equal(popup().props.title, "서버 연결");
  h.render({}, { connection: { status: "connected" } });
  assert.equal(popup(), undefined);
});

test("double-three markers follow the actual turn, reject PC and touch placement, and disappear when disabled", () => {
  for (const stone of [1,2]) {
    const viewerId = stone === 1 ? "a" : "b";
    const board = Array(225).fill(0), center = 7 * 15 + 7;
    for (const i of [center-1,center+1,center-15,center+15]) board[i] = stone;
    for (const touch of [false,true]) {
      const h = harness(touch);
      h.render({ board, turnId: viewerId }, { connection: { viewerId } });
      assert.equal(h.cell(center).props["data-forbidden"], true);
      assert.equal(h.cell(center).props["aria-disabled"], true);
      assert.match(h.cell(center).props["aria-label"], /3·3 금수, 착수 불가/);
      h.cell(center).props.onClick();
      if (touch) {
        const target = { getBoundingClientRect: () => ({left:0,top:0,width:150,height:150}), setPointerCapture(){}, hasPointerCapture:()=>true, releasePointerCapture(){} };
        const event = {currentTarget:target,pointerId:1,button:0,clientX:75,clientY:75,preventDefault(){}};
        h.board().props.onPointerDown(event);
        h.board().props.onPointerUp(event);
      }
      h.render();
      assert.equal(h.moves.length,0);
      assert.equal(h.cell(center).props["aria-pressed"],false);
      if (touch) assert.equal(h.button("gm-place-button").props.disabled,true);
      h.render({forbidDoubleThree:false});
      assert.equal(h.cell(center).props["data-forbidden"],false);
      assert.equal(h.cell(center).props["aria-disabled"],false);
      h.render({forbidDoubleThree:true,turnId: viewerId === "a" ? "b" : "a"});
      assert.equal(h.cell(center).props["data-forbidden"],false);
      h.render({turnId:viewerId,phase:"finished"});
      assert.equal(h.cell(center).props["data-forbidden"],false);
    }
  }
});
test("winning five takes priority over the double-three marker", () => {
  const h = harness(false), board = Array(225).fill(0), center = 112;
  for (const i of [center-2,center-1,center+1,center+2,center-15,center+15,center-16,center+16]) board[i] = 1;
  h.render({board});
  assert.equal(h.cell(center).props["data-forbidden"],false);
});
