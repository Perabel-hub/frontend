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
  const props = { room, game: { players: room.players, phase: finished ? 'finished' : 'playing' }, playerLabels: ['백', '흑'], view3d: { enabled: false, unavailable: false, toggle() {} }, children: 'board' };
  const dependencies = {
    '@/features/i18n/language-provider': {useTranslation:()=>key=>key},
    react: { useCallback: callback => callback, useState(initial) { const i = cursor++; if (!(i in states)) states[i] = initial; return [states[i], value => { states[i] = value; }]; } },
    'react/jsx-runtime': jsx,
    'lucide-react': new Proxy({}, { get: () => 'icon' }),
    '@/features/perabel/shared/room-provider': { useGameClient: () => ({ viewerId: 'a', pending, status, client: {
      stopGame: async () => { calls.push('stop'); }, returnToRoom: async () => { calls.push('return'); },
    } }) },
    '@/features/perabel/shared/game-catalog': { gameDetails: () => ({ label: '체스' }) },
    '@/features/perabel/shared/types': { memberName: (_room, id) => id },
    '@/features/perabel/room/room-profile': { RoomIdentity: 'identity', RoomAvatar: 'avatar', useRoomProfile: () => ({ profile: { name: 'a' } }) },
    '@/features/perabel/room/room-chat': { RoomChat: 'chat' },
    '@/features/perabel/room/mobile-room-chat': { MobileRoomChat: 'mobile-chat' },
    '@/features/perabel/shared/room-drawer': { RoomDrawer: 'drawer' },
    '@/features/perabel/shared/game-dialog': { GameDialog: 'dialog' },
    '@/features/perabel/shared/game-spectators': { GameSpectators: 'spectators' },
    '@/features/perabel/shared/match-room-shell.css': {},
    '@/features/perabel/games/gomoku/gomoku.css': {},
    '@/features/perabel/games/go/go-match-overview': { GoMatchOverview: 'go-overview' },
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
    return [...(predicate(node) ? [node] : []), ...[node.props?.children].flat(Infinity).flatMap(child => all(child, predicate))];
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
