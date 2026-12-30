import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';
import * as jsx from 'react/jsx-runtime';

function harness(overrides = {}) {
  let dismissed = null;
  let returned = 0;
  const props = {
    gameId: 'game-1', finished: true, players: ['a', 'b'], winnerIds: ['a'],
    viewerId: 'a', result: '체크메이트', canReturn: true,
    room: { memberProfiles: { a: { name: '봄' }, b: { name: '여름' }, c: { name: '가을' } } },
    onReturn: async () => { returned++; }, ...overrides,
  };
  const exports = {};
  const deps = {
    react: { useState: () => [dismissed, value => { dismissed = value; }] },
    'react/jsx-runtime': jsx,
    'lucide-react': new Proxy({}, { get: () => () => null }),
    '@/features/perabel/shared/game-dialog': { GameDialog: 'dialog' },
    '@/features/perabel/shared/types': { memberName: (room, id) => room.memberProfiles[id].name },
    '@/features/perabel/shared/game-result-dialog.css': {},
    '@/features/perabel/room/room-profile': { RoomAvatar: 'avatar' },
    '@/features/perabel/games/gomoku/gomoku-clock': { formatGomokuElapsed: ms => `${ms} ms` },
    '@/features/perabel/shared/bottom-bar': { BottomBar: 'bottom-bar' },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/perabel/shared/game-result-dialog.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require: name => name==='@/features/i18n/language-provider' ? {useTranslation:()=>key=>key} : deps[name] });
  const all = (node, predicate) => !node || typeof node !== 'object' ? [] : [
    ...(predicate(node) ? [node] : []),
    ...[node.props?.children].flat(Infinity).flatMap(child => all(child, predicate)),
  ];
  return { props, render: () => exports.GameResultDialog(props), all, returns: () => returned };
}

test('results distinguish a win, loss, draw, shared victory and a spectator without calling a spectator a loser', () => {
  for (const [change, title] of [
    [{}, '승리!'], [{ viewerId: 'b' }, '패배'], [{ winnerIds: [] }, '무승부'],
    [{ winnerIds: ['a', 'b'] }, '무승부'], [{ viewerId: 'watcher' }, '봄 승리'],
    [{ players: ['a', 'b', 'c'], winnerIds: ['a', 'b'] }, '공동 승리!'],
  ]) {
    const h = harness(change);
    assert.equal(h.all(h.render(), node => node.type === 'h3')[0].props.children, title);
  }
});

test('dismissal survives room updates but a new game shows its result and return is an explicit action', async () => {
  const h = harness();
  h.render().props.onClose();
  assert.equal(h.all(h.render(), node => node.props?.className === 'gm-place-button')[0].props.children, '대기실로 돌아가기');
  assert.equal(h.returns(), 0);
  h.props.gameId = 'game-2';
  const tree = h.render();
  assert.equal(tree.type, 'dialog');
  await h.all(tree, node => node.type === 'button' && node.props.className === 'primary-button')[0].props.onClick();
  assert.equal(h.returns(), 1);
  h.props.finished = false;
  assert.equal(h.render(), null);
});

test('more than two players stand in the order of the result, and equal scores share a place', () => {
  const people = Object.fromEntries(['a', 'b', 'c', 'd'].map(id => [id, { name: id }]));
  const h = harness({ players: ['a', 'b', 'c', 'd'], winnerIds: ['c'], scores: [30, 10, 50, 30], room: { memberProfiles: people } });
  const rows = h.all(h.render(), node => node.type === 'li');
  assert.deepEqual(rows.map(row => row.key), ['c', 'a', 'd', 'b']);
  const places = h.all(h.render(), node => node.props?.className === 'game-result-place').map(node => node.props.children);
  assert.deepEqual(places, [1, 2, 2, 4]);
  // Two players keep their sides even when the second one wins.
  const duel = harness({ winnerIds: ['b'], scores: [1, 9] });
  assert.deepEqual(duel.all(duel.render(), node => node.type === 'li').map(row => row.key), ['a', 'b']);
});
