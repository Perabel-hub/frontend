import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

/** Loads modules with these stand-ins in place of what they import. */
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
const base = '@/features/perabel/games/go/', load = loader({ react: {} });
const plain = value => JSON.parse(JSON.stringify(value));
const stone = load(`${base}sound/go-stone`), timing = load(`${base}go-timing`), { goEvent, koPoints } = load(`${base}go-events`);
const RATE = 48000, rms = (samples, from = 0, to = samples.length) => { let sum = 0; for (let i = from; i < to; i++) sum += samples[i] ** 2; return Math.sqrt(sum / (to - from)); };
/** How often the sound crosses its middle in a second, which grows with its brightness. */
const bright = samples => { const end = Math.round(RATE * 0.03); let n = 0; for (let i = 1; i < end; i++) n += Number(samples[i] * samples[i - 1] < 0); return n / 0.03 / 2; };
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const placed = (code, zone = 'middle') => Array.from({ length: stone.VARIANTS }, (_, n) => stone.placedSamples(RATE, code, zone, n));

test('a placed stone is short, begins at once and never clips, in every variant', () => {
  assert.ok(stone.VARIANTS >= 6 && stone.VARIANTS <= 10);
  for (const code of ['b', 'w']) for (const zone of stone.ZONES) {
    const all = placed(code, zone), loud = all.map(samples => 20 * Math.log10(rms(samples)));
    for (const samples of all) {
      assert.ok(samples.length / RATE <= 0.18, 'the whole sound ends within 180 ms');
      let peak = 0, at = 0;
      samples.forEach((value, i) => { assert.ok(Number.isFinite(value)); if (Math.abs(value) > peak) { peak = Math.abs(value); at = i; } });
      assert.ok(peak > 0.2 && peak < 1, `${code} ${zone} ${peak}`);
      assert.ok(at / RATE < 0.012, 'the hardest moment is the contact');
      assert.ok(rms(samples, Math.round(RATE * 0.12)) < peak * 0.01, 'nothing rings on');
      assert.ok(Math.abs(samples.at(-1)) < 0.001, 'it does not end with a click');
    }
    assert.ok(Math.max(...loud) - mean(loud) <= 1.2, `no variant is suddenly louder: ${code} ${zone}`);
    assert.equal(new Set(all.map(samples => samples.slice(0, 400).join())).size, stone.VARIANTS);
  }
});
test('white is brighter than black, and the edge is shorter than the middle', () => {
  assert.ok(mean(placed('w').map(bright)) > mean(placed('b').map(bright)) * 1.05);
  const length = samples => { const peak = Math.max(...samples.map(Math.abs)); return samples.findLastIndex(value => Math.abs(value) > peak * 0.05); };
  for (const code of ['b', 'w']) assert.ok(mean(placed(code, 'corner').map(length)) < mean(placed(code).map(length)), code);
});
test('variants come from a shuffled bag and never twice in a row', () => {
  const next = stone.shuffled(8), heard = Array.from({ length: 800 }, next);
  for (let i = 1; i < heard.length; i++) assert.notEqual(heard[i], heard[i - 1]);
  for (let i = 0; i < heard.length; i += 8) assert.equal(new Set(heard.slice(i, i + 8)).size, 8);
});
test('the place on the board decides the sound in the same way on every size', () => {
  for (const size of [9, 13, 19]) {
    const spot = (x, y) => stone.spotAt(y * size + x, size), middle = (size - 1) / 2;
    assert.deepEqual([spot(middle, middle).zone, spot(middle, 0).zone, spot(0, 0).zone, spot(size - 1, size - 1).zone], ['middle', 'edge', 'corner', 'corner']);
    assert.ok(Math.abs(spot(middle, middle).side) < 1e-9 && spot(0, 0).side < 0 && spot(size - 1, 0).side > 0);
    for (let x = 0; x < size; x++) assert.ok(Math.abs(spot(x, 0).side) <= 1);
  }
});

test('captures take as long as their size allows, the nearest stones first', () => {
  const ranges = { 1: [200, 300], 3: [250, 400], 6: [350, 500], 12: [450, 650], 24: [450, 800], 200: [450, 800] };
  for (const [count, [low, high]] of Object.entries(ranges)) { const length = timing.takeLength(Number(count)); assert.ok(length >= low && length <= high, `${count}: ${length}`); }
  const row = timing.takeOrder([40, 41, 42], 39, 19);
  assert.deepEqual(plain([...row]), [[40, 0], [41, 0.5], [42, 1]]);
  // A bent chain of 24 stones is followed along itself and not through the air.
  const chain = [...Array.from({ length: 12 }, (_, x) => 19 + x), 2 * 19 + 11, ...Array.from({ length: 11 }, (_, k) => 3 * 19 + 11 - k)];
  const order = timing.takeOrder(chain, 0, 19), times = chain.map(i => order.get(i));
  assert.equal(order.size, 24);
  for (let i = 1; i < times.length; i++) assert.ok(times[i] > times[i - 1]);
});
test('the count lasts two to three and a half seconds, and all land is laid in waves', () => {
  const whole = Object.values(timing.countTiming).reduce((a, b) => a + b, 0);
  assert.ok(whole >= 2000 && whole <= 3500, String(whole));
  const { order, regions } = timing.landWaves([[0, 1, 9], [7, 8, 80]], 9);
  assert.equal(regions, 3); assert.equal(order.size, 6);
  for (const at of order.values()) assert.ok(at >= 0 && at <= 1);
  assert.ok(order.get(0) < order.get(1));
});

const picture = (board, more = {}) => ({ run: '1', link: 1, turn: 0, board, moves: 0, passed: false, phase: 'playing', ...more });
const rows = (...lines) => lines.flatMap(line => [...line].map(code => code === '.' ? '' : code));
test('every change of the match is told once, and only if it was seen to happen', () => {
  const before = picture(rows('.w.', 'wbw', '...')), after = picture(rows('.w.', 'w.w', '.w.'), { moves: 1, last: 7, turn: 1 });
  assert.deepEqual(plain(goEvent(before, after)), { kind: 'place', at: 7, code: 'w', taken: [4] });
  assert.equal(goEvent(after, { ...after }), null, 'the same state again is silent');
  assert.equal(goEvent(before, { ...after, run: '2' }), null, 'another match');
  assert.equal(goEvent(before, { ...after, link: 2 }), null, 'after the connection was gone');
  assert.equal(goEvent(before, { ...after, moves: 3 }), null, 'several moves at once');
  assert.deepEqual(plain(goEvent(after, before)), { kind: 'undo', gone: [7], back: [4] });
  assert.deepEqual(plain(goEvent(before, after)), { kind: 'place', at: 7, code: 'w', taken: [4] }, 'the same move number after a move was taken back');
  assert.deepEqual(plain(goEvent(after, { ...after, moves: 2, passed: true, last: undefined, turn: 0 })), { kind: 'pass', side: 1 });
  assert.deepEqual(plain(goEvent(after, { ...after, moves: 3, passed: true, phase: 'scoring' })), { kind: 'close' });
  const scoring = { ...after, phase: 'scoring', dead: [] };
  assert.deepEqual(plain(goEvent(scoring, { ...scoring, dead: [3] })), { kind: 'dead', on: [3], off: [] });
  assert.deepEqual(plain(goEvent({ ...scoring, dead: [3, 5] }, { ...scoring, dead: [] })), { kind: 'dead', on: [], off: [3, 5] });
  assert.equal(goEvent({ ...scoring, dead: [3] }, { ...scoring, dead: [3] }), null, 'agreeing to the count is not marking a stone');
});
test('only what the server forbids as ko is marked, and not a place without room', () => {
  // Black has just taken at e; White may not take back at d. The corner at the lower right would leave White no room at all.
  const board = rows('..bw.....', '.b.bw....', '..bw.....', '.........', '.........', '.........', '.........', '.......bb', '......bb.');
  const at = (x, y) => y * 9 + x, ko = at(2, 1), eye = at(8, 8), legalMoves = board.flatMap((code, to) => code || to === ko || to === eye ? [] : [{ to }]);
  const view = { board, legalMoves, players: ['a', 'b'], turnId: 'b', phase: 'playing', width: 9, height: 9 };
  assert.deepEqual(plain(koPoints(view)), [ko]);
  assert.deepEqual(plain(koPoints({ ...view, legalMoves: [] })), []);
  assert.deepEqual(plain(koPoints({ ...view, phase: 'scoring' })), []);
});

test('a game of more than three hundred moves is told move by move', () => {
  const size = 19, beside = i => [i % size ? i - 1 : -1, i % size < size - 1 ? i + 1 : -1, i - size, i + size].filter(n => n >= 0 && n < size * size);
  let seed = 7, before = picture(Array(size * size).fill('')), stones = 0, taken = 0, moves = 0;
  const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const group = (board, from) => { const all = [from], seen = new Set(all); let free = 0; for (const i of all) for (const n of beside(i)) { if (!board[n]) free++; else if (board[n] === board[from] && !seen.has(n)) { seen.add(n); all.push(n); } } return { all, free }; };
  for (let tries = 0; moves < 340 && tries < 20000; tries++) {
    const at = Math.floor(chance() * size * size), own = moves % 2 ? 'w' : 'b';
    if (before.board[at]) continue;
    const board = [...before.board]; board[at] = own;
    const gone = new Set();
    for (const n of beside(at)) if (board[n] && board[n] !== own && !gone.has(n)) { const { all, free } = group(board, n); if (!free) all.forEach(i => gone.add(i)); }
    for (const i of gone) board[i] = '';
    if (!group(board, at).free) continue;
    const next = picture(board, { moves: ++moves, last: at, turn: moves % 2 }), told = goEvent(before, next);
    assert.equal(told.kind, 'place'); assert.equal(told.at, at); assert.deepEqual(new Set(told.taken), gone);
    const order = told.taken.length ? timing.takeOrder([...told.taken], at, size) : new Map();
    assert.equal(order.size, gone.size); for (const when of order.values()) assert.ok(when >= 0 && when <= 1);
    stones++; taken += gone.size; before = next;
  }
  assert.equal(moves, 340);
  assert.equal(before.board.filter(Boolean).length, stones - taken);
});

/** The engine with a loudspeaker that only writes down what it is given. */
function engine() {
  const played = [], state = { now: 0, hidden: false };
  const synth = {
    get now() { return state.now; }, rate: 24000, unlock() {}, loud() {}, dispose() { state.now = null; }, beneath: () => null,
    keep: samples => ({ duration: samples.length / 24000 }),
    show(buffer, strength, more) { const one = { strength, ...more, stopped: false }; played.push(one); return () => { one.stopped = true; }; },
  };
  const loadSound = loader({ react: {}, '@/features/perabel/shared/effects/synth': { createSynth: () => synth }, [`${base}sound/go-ambience`]: { createAmbience: () => ({ play() {}, rest() {}, dispose() {} }) } }, { document: state, setTimeout: run => run() });
  const { createGoSound, VOICES, mix } = loadSound(`${base}sound/go-sound`);
  return { sound: createGoSound(), played, state, VOICES, mix };
}
const spot = { side: 0, zone: 'middle' };
test('a stone is one sound, louder than everything that follows it, and silent where it has to be', () => {
  const { sound, played, state } = engine();
  sound.stone('b', spot);
  assert.equal(played.length, 1);
  const loud = played[0].strength;
  for (const side of [-1, 1]) { const { sound: beside, played: heard } = engine(); beside.stone('w', { side, zone: 'corner' }); assert.ok(heard[0].side * side > 0.1 && Math.abs(heard[0].side) <= 0.18); }
  sound.take(1, spot, 105, 280); sound.pass(0); sound.dead(true); sound.press(); sound.refuse(); sound.clock(5, true);
  assert.ok(played.slice(1).every(({ strength }) => strength < loud));
  assert.ok(played.slice(1, 3).every(({ delay }) => delay >= 0.06), 'taken stones are heard after the placed one');
  const count = played.length;
  state.hidden = true; sound.stone('w', spot); assert.equal(played.length, count, 'a hidden page is silent');
  state.hidden = false; sound.loud(0); sound.stone('w', spot); assert.equal(played.length, count, 'muted');
});
test('many sounds at once stay within the limit, and a placed stone is always heard', () => {
  const { sound, played, VOICES } = engine();
  for (let i = 0; i < 12; i++) sound.take(24, spot, 105, 800);
  const going = () => played.filter(({ stopped }) => !stopped).length;
  assert.ok(going() <= VOICES, String(going()));
  sound.stone('b', spot);
  assert.equal(played.at(-1).stopped, false); assert.ok(played.at(-1).strength > 0.9);
  assert.ok(going() <= VOICES);
});

test('the last seconds are told once each, also when the server sets the clock again', () => {
  const { nextTold, TOLD } = loader({ react: {}, [`${base}use-go-count`]: {} })(`${base}use-go-clock`);
  assert.deepEqual(plain(TOLD), [10, 5, 4, 3, 2, 1]);
  const heard = []; let left = 30000, least = Infinity;
  for (let next; (next = nextTold(left, 30, least));) { heard.push(next.second); left -= next.wait; least = next.second; }
  assert.deepEqual(heard, [10, 5, 4, 3, 2, 1]);
  assert.equal(nextTold(9990, 30, 10).second, 5, 'ten is not told again');
  assert.equal(nextTold(10000, 10).second, 5, 'a turn of ten seconds does not begin with a warning');
  assert.equal(nextTold(400, 30), null);
});
test('the end of a match is read from what the server says', () => {
  const { goEnding, runOf } = loader({ react: {}, [`${base}go-count`]: {}, '@/features/perabel/games/table-game/use-finale': {} })(`${base}use-go-count`);
  const end = more => goEnding({ phase: 'finished', winnerId: 'a', result: '', ...more });
  assert.equal(end({ score: [40, 41], scoringApproved: ['a', 'b'], result: '계가 완료 · 흑 40 / 백 41 (덤 6.5집)' }), 'count');
  assert.equal(end({ result: '시간 초과 · 상대 승리' }), 'timeout'); assert.equal(end({ result: '기권 · 상대 승리' }), 'resign');
  assert.equal(end({ result: '상대방 퇴장 · 부전승' }), 'resign'); assert.equal(end({ winnerId: null, result: '합의 무승부' }), 'draw');
  assert.equal(goEnding({ phase: 'scoring', score: [1, 2], result: '' }), null);
  assert.equal(runOf({ startedAt: 5 }), '5', 'taking a move back changes the id, but not the match');
});
