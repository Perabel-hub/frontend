import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function loader(stubs = {}, globals = {}) {
  const loaded = {};
  return function load(name) {
    if (name in stubs) return stubs[name];
    if (loaded[name]) return loaded[name];
    const exports = loaded[name] = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`../${name.slice(2)}.ts`, import.meta.url), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, { exports, require: load, ...globals });
    return exports;
  };
}
const base = '@/features/perabel/games/chess/', load = loader({ react: {} }), plain = value => JSON.parse(JSON.stringify(value));
const config = load(`${base}chess-config`), { PIECES, VARIANTS } = load(`${base}sound/chess-pieces-map`);
const sq = name => (8 - Number(name[1])) * 8 + name.charCodeAt(0) - 97;
const board = pieces => { const all = Array(64).fill(''); for (const [at, code] of Object.entries(pieces)) all[sq(at)] = code; return all; };
const deed = (was, now, from, to) => config.readDeed({ board: board(was), moves: 4 }, { board: board(now), moves: 5, last: sq(to), from: sq(from) });

test('a move is read from two positions: castling to both sides, taking in passing, promotion', () => {
  const short = deed({ e1: 'K', h1: 'R', a1: 'R' }, { g1: 'K', f1: 'R', a1: 'R' }, 'e1', 'g1');
  assert.deepEqual(plain(short.rook), { from: sq('h1'), to: sq('f1'), code: 'R' });
  const long = deed({ e8: 'k', a8: 'r', h8: 'r' }, { c8: 'k', d8: 'r', h8: 'r' }, 'e8', 'c8');
  assert.deepEqual(plain(long.rook), { from: sq('a8'), to: sq('d8'), code: 'r' });
  const passing = deed({ e5: 'P', d5: 'p' }, { d6: 'P' }, 'e5', 'd6');
  assert.equal(passing.passing, true); assert.deepEqual(plain(passing.taken), { at: sq('d5'), code: 'p' });
  const queen = deed({ a7: 'P', b8: 'n' }, { b8: 'N' }, 'a7', 'b8');
  assert.deepEqual([queen.code, queen.became, queen.taken.code], ['P', 'N', 'n']);
});
test('what is no single move brings no show: coming back later, or several moves at once', () => {
  assert.equal(config.readDeed({ board: board({ a2: 'P' }), moves: 1 }, { board: board({ a4: 'P' }), moves: 3, last: sq('a4'), from: sq('a2') }), null);
  assert.equal(deed({ a2: 'P', h7: 'p', g7: 'p' }, { a4: 'P' }, 'a2', 'a4'), null);
});
test('each kind takes the time it was given, and a far way never takes too long', () => {
  const limits = { p: [150, 200], n: [250, 330], b: [180, 280], r: [200, 300], q: [200, 310], k: [220, 300] };
  for (const [kind, [low, high]] of Object.entries(limits)) for (const way of [1, 1.42, 2, 2.24, 4, 7, 9.9]) { const ms = config.moveMs(kind, way); assert.ok(ms >= low && ms <= high, `${kind} ${way} ${ms}`); }
  const castle = config.castleTiming; assert.ok(castle.rookAfter >= 60 && castle.rookAfter <= 100);
  for (const { length } of Object.values(config.promotionTiming)) assert.ok(length >= 650 && length <= 900);
});
test('taken moves are undone on the board: who went comes back, who was taken stands there again', () => {
  const { slides, gone, come } = config.readReturn(board({ d5: 'P' }), board({ e4: 'P', d5: 'p' }));
  assert.deepEqual(plain(slides), [{ from: sq('d5'), to: sq('e4'), code: 'P' }]);
  assert.deepEqual([plain(gone), plain(come)], [[], [sq('d5')]]);
});
test('the reason for the end comes from the server, and nothing is an end before it', () => {
  const end = (result, winnerId = 'a', phase = 'finished') => config.chessEnding({ phase, winnerId, result });
  assert.deepEqual([end('체크메이트 · 승리'), end('킹 포획 · 승리'), end('합의 무승부', null), end('기권 · 상대 승리'), end('시간 초과 · 상대 승리'), end('상대방 퇴장 · 부전승'), end('체크메이트 · 승리', 'a', 'playing')], ['mate', 'king', 'draw', 'resign', 'timeout', 'resign', null]);
});
test('a king falls faster and faster, lies still at the end and never sinks into the board', () => {
  const angles = config.fall(1.5), hit = config.fallMs(angles);
  assert.ok(hit > 250 && hit < 900, String(hit)); assert.ok(angles.every(angle => angle <= 1.5)); assert.equal(angles.at(-1), 1.5);
});
test('saved settings that are broken or old become the usual ones', () => {
  const { settingsFrom, DEFAULTS } = load(`${base}chess-settings`);
  assert.deepEqual(plain(settingsFrom(null)), plain(DEFAULTS));
  assert.deepEqual(plain(settingsFrom({ master: 900, track: 'loud', speed: 'quick', clock: 'yes', pieces: 20 })), { ...plain(DEFAULTS), speed: 'quick', pieces: 20 });
  assert.equal(DEFAULTS.track, 'none'); assert.equal(DEFAULTS.ambience, 'none');
});
test('every piece has sounds of its own in enough takes, which lie apart in the file', () => {
  const least = { p: 5, n: 4, b: 4, r: 4, q: 4, k: 4 };
  for (const [kind, number] of Object.entries(least)) assert.ok(VARIANTS[`land_${kind}`] >= number, kind);
  const spans = Object.values(PIECES).sort((a, b) => a[0] - b[0]);
  spans.forEach(([from, length], i) => { assert.ok(length > 0.03 && length <= 3); if (i) assert.ok(from >= spans[i - 1][0] + spans[i - 1][1]); });
  const file = new URL('../public/audio/chess/', import.meta.url);
  for (const name of ['pieces', 'club', 'library', 'midnight', 'silent', 'fire', 'rain']) assert.ok(statSync(new URL(`${name}.mp3`, file)).size > 100_000, name);
  for (const side of ['white', 'black']) for (const kind of 'qrbn') assert.ok(statSync(new URL(`../public/textures/chess/${side}-${kind}.webp`, import.meta.url)).size > 2000);
});
