import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';
import * as jsx from 'react/jsx-runtime';

function harness({ host = true, finished = false, pending = false, status = 'connected' } = {}) {
  const calls = [], states = [];
  let cursor = 0, tree;
  const room = { name: 'Room', gameType: 'chess', hostId: host ? 'a' : 'b', memberProfiles: {}, players: ['a', 'b'] };
  const props = { room, game: { players: room.players, phase: finished ? 'finished' : 'playing' }, overview: 'players', desk: {}, view3d: { enabled: false, unavailable: false, toggle() {} }, children: 'board' };
  const dependencies = {
    '@/features/i18n/language-provider': {useTranslation:()=>key=>key},
    react: { useCallback: callback => callback, useState(initial) { const i = cursor++; if (!(i in states)) states[i] = initial; return [states[i], value => { states[i] = value; }]; } },
    'react/jsx-runtime': jsx,
    'lucide-react': new Proxy({}, { get: () => 'icon' }),
    '@/features/perabel/shared/room-provider': { useGameClient: () => ({ viewerId: 'a', pending, status, client: {
      stopGame: async () => { calls.push('stop'); }, returnToRoom: async () => { calls.push('return'); },
    } }) },
    '@/features/perabel/shared/game-catalog': { gameDetails: () => ({ label: '체스' }) },
    '@/features/perabel/shared/types': { matchPaused: room => !!room.loading || Object.keys(room.disconnected ?? {}).length > 0, memberName: (_room, id) => id },
    '@/features/perabel/room/room-profile': { RoomIdentity: 'identity', RoomAvatar: 'avatar', useRoomProfile: () => ({ profile: { name: 'a' } }) },
    '@/features/perabel/shared/match-actions': { MatchActions: 'match-actions', MenuActions: 'menu-actions', QuickActions: 'quick-actions', DeskActions: 'desk-actions' },
    '@/features/perabel/games/table/flat-desk': { FlatDesk: 'flat-desk' },
    '@/features/perabel/shared/match-tools': { MatchTools: 'match-tools' },
    '@/features/perabel/shared/reconnect-dialog': { ReconnectDialog: 'reconnect' },
    '@/features/perabel/shared/game-dialog': { GameDialog: 'dialog' },
    '@/features/perabel/shared/game-spectators': { GameSpectators: 'spectators' },
    '@/features/perabel/shared/match-room-shell.css': {},
    '@/features/perabel/games/gomoku/gomoku.css': {},
  };
  const menu = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/perabel/shared/match-menu.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports: menu, require: name => name==="@/features/i18n/language-provider"?{useTranslation:()=>key=>key}:dependencies[name] });
  dependencies['@/features/perabel/shared/match-menu'] = menu;
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/perabel/shared/match-room-shell.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require(name) { assert.ok(name in dependencies, name); return dependencies[name]; } });
  function all(node, predicate) {
    if (!node || typeof node !== 'object') return [];
    if (node.type === menu.MatchMenu) return all(menu.MatchMenu(node.props), predicate);
    return [...(predicate(node) ? [node] : []), ...[node.props?.menu, node.props?.children].flat(Infinity).flatMap(child => all(child, predicate))];
  }
  const render = () => { cursor = 0; tree = exports.MatchRoomShell(props); };
  render();
  return { props, calls, render, all: predicate => all(tree, predicate), returnButton: () => all(tree, n => n.props?.className === 'gm-return-button')[0] };
}

test('only the host can interrupt a match and interruption requires confirmation', async () => {
  const guest = harness({ host: false });
  assert.equal(guest.returnButton(), undefined);
  const h = harness();
  h.returnButton().props.onClick(); h.render();
  assert.deepEqual(h.calls, []);
  assert.equal(h.all(n => n.type === 'dialog').length, 1);
  await h.all(n => n.type === 'button' && n.props.className === 'primary-button')[0].props.onClick();
  assert.deepEqual(h.calls, ['stop']);
});

test('a finished match returns without interruption and blocks disconnected or pending commands', async () => {
  const h = harness({ host: false, finished: true });
  assert.equal(h.returnButton().props.disabled, false);
  h.returnButton().props.onClick();
  assert.deepEqual(h.calls, ['return']);
  for (const options of [{ pending: true }, { status: 'connecting' }]) {
    const blocked = harness({ ...options, finished: true });
    assert.equal(blocked.returnButton().props.disabled, true);
    blocked.returnButton().props.onClick();
    assert.deepEqual(blocked.calls, []);
  }
});

test('match menu retains spectators and omits history and both settings', () => {
  const h = harness();
  assert.equal(h.all(n => n.type === 'spectators').length, 1);
  assert.equal(h.all(n => n.type === 'button' && [n.props.children].flat().some(c => ['착수 기록','방 설정','게임 설정'].includes(c?.props?.children))).length, 0);
});

test('the same actions are in the menu and beside the board, with resigning last', () => {
  const h = harness();
  const kinds = type => h.all(n => n.type === type)[0].props[type === 'menu-actions' ? 'actions' : 'value'].map(action => action.kind).join();
  assert.equal(kinds('match-actions'), '');
  h.props.actions = [{ kind: 'undo' }, { kind: 'draw' }]; h.props.canResign = true; h.props.onResign = () => { h.calls.push('resign'); }; h.render();
  assert.equal(kinds('menu-actions'), 'undo,draw,resign');
  assert.equal(kinds('match-actions'), 'undo,draw,resign');
  assert.equal(h.all(n => n.type === 'quick-actions').length, 1);
  assert.equal(h.all(n => n.type === 'desk-actions')[0].props.actions.map(action => action.kind).join(), 'undo,draw,resign');
});

test('losing the server stops every game with a popup, and a match that is over only while the server is away', () => {
  const popup = h => h.all(n => n.type === 'reconnect').length;
  assert.equal(popup(harness()), 0);
  assert.equal(popup(harness({ status: 'reconnecting' })), 1);
  for (const [finished, shown] of [[false, 1], [true, 0]]) {
    const h = harness({ finished });
    h.props.room.disconnected = { b: 1 }; h.render();
    assert.equal(popup(h), shown);
  }
  // Nobody plays before everyone can see the table.
  const h = harness();
  h.props.room.loading = { playerIds: ['b'], until: 1 }; h.render();
  assert.equal(popup(h), 1);
});
