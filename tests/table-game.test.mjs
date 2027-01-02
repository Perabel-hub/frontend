import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import * as THREE from 'three';
import ts from 'typescript';
import { catalog, gameOptions, loadModule, types } from './helpers/game-catalog.mjs';

const require = createRequire(import.meta.url), root = new URL('../', import.meta.url), loaded = { '@/features/perabel/shared/game-catalog': catalog };
function load(name) {
  if (!name.startsWith('@/')) return name === 'three' ? THREE : require(name);
  if (loaded[name]) return loaded[name];
  const exports = loaded[name] = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`${name.slice(2)}.ts`, root), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: load, Float32Array, Set, Map, WeakMap });
  return exports;
}
const shared = '@/features/perabel/games/table-game/', games = ['yacht', 'skullking', 'tichu', 'mahjong', 'yutnori', 'mighty', 'quoridor'];
const { ACROSS, CARD_TABLE, heldCards, openCards, seatPlace, trickPlace } = load(`${shared}things`), { handIndex, handLayout } = load(`${shared}hand-places`);
const { facing } = load(`${shared}scene/shapes`), { nextPick, restingPose } = load(`${shared}scene/things-scene`);
const { translate } = loadModule('features/i18n/messages.ts', { '@/features/i18n/game-messages': loadModule('features/i18n/game-messages.ts'), '@/features/i18n/play-messages': loadModule('features/i18n/play-messages.ts'), '@/features/i18n/notice-messages': loadModule('features/i18n/notice-messages.ts') });

test('the hand of the viewer fits into the page, and a finger finds every card', () => {
  for (const room of [320, 374, 470, 720, 1000]) for (const flat of [false, true]) for (const short of [false, true]) for (let count = 1; count <= 14; count++) {
    const layout = handLayout(count, room, flat ? 1.37 : 1.4, { flat, short, gaps: flat && count > 1 ? [count - 1] : [] });
    assert.equal(layout.places.length, count);
    layout.places.forEach(({ x, row }, i) => {
      assert.ok(Math.abs(x) + layout.width / 2 <= room / 2 + 1, `${i} of ${count} in ${room}`);
      const next = layout.places[i + 1], seen = next?.row === row ? next.x - x : layout.width;
      assert.ok(seen >= 18, `${seen} of card ${i} of ${count} in ${room}`);
      assert.equal(handIndex(layout, x - layout.width / 2 + Math.min(seen, layout.width) / 2, 0, { row }), i);
    });
  }
  assert.equal(handIndex(handLayout(0, 400, 1.4), 0, 0), null);
  // The space beside a short hand belongs to no card, but a finger that browses may slide into it.
  const one = handLayout(1, 1000, 1.4);
  for (const x of [-450, 450]) {
    assert.equal(handIndex(one, x, 0), null);
    assert.equal(handIndex(one, x, 0, { row: 0 }), 0);
  }
  assert.equal(handIndex(one, 0, 0), 0);
  // The window cuts off the lower part of the hand, and the edge between two rows moves with it.
  const two = handLayout(14, 374, 1.4), front = two.places.findIndex(({ row }) => row === 1);
  assert.ok(front > 0);
  for (const shown of [0.86, 0.93, 1]) {
    const edge = two.tall * shown + two.height * (1 - shown) - two.height;
    assert.equal(two.places[handIndex(two, 0, edge + 0.5, { shown })].row, 1);
    assert.equal(two.places[handIndex(two, 0, edge - 0.5, { shown })].row, 0);
  }
});

test('names and played cards stay on the table, and nobody sees the cards of the others', () => {
  for (let count = 2; count <= 8; count++) {
    const seats = Array.from({ length: count }, (_, rel) => seatPlace(count, rel));
    assert.equal(new Set(seats.map(({ name }) => String(name))).size, count);
    for (const [x, z] of [...seats.map(({ name }) => name), ...seats.map((_, rel) => trickPlace(count, rel))]) assert.ok(Math.abs(x) < ACROSS / 2 && Math.abs(z) < CARD_TABLE.deep / 2);
    for (const seat of seats.slice(1)) for (const card of heldCards('back', 13, seat)) {
      assert.equal(card.face, 'back');
      // The painted side looks away from the viewer, who sits at the near edge.
      assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(facing(card)).z < 0, `seat of ${count}`);
      const low = restingPose(card).at.y - 0.7;
      assert.ok(low > -0.1 && low < 0.4);
    }
  }
});

test('the clock of Skull King stays clear of cards and plates, and its arrow points to the seat', () => {
  const { dialAt, skullSeat, skullTrick } = load('@/features/perabel/games/skullking/skull-places'), { bearing, shortest } = load(`${shared}scene/dial`);
  const apart = (a, b, slack = 0) => Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - slack || Math.abs(a.z - b.z) >= (a.d + b.d) / 2 - slack;
  for (let count = 3; count <= 8; count++) {
    const plates = [], cards = [];
    for (let rel = 0; rel < count; rel++) {
      const { at: seat, name: [x, z] } = skullSeat(count, rel), { at: [cx, cz], w } = skullTrick(count, rel);
      plates.push({ x, z, w: 2.45, d: 1.06 });
      cards.push({ x: cx, z: cz, w, d: w * 1.4 });
      assert.ok(z + 0.53 <= CARD_TABLE.deep / 2);
      const angle = bearing({ ...dialAt, to: seat }), dx = seat[0] - dialAt.x, dz = seat[1] - dialAt.z, far = Math.hypot(dx, dz);
      assert.ok(Math.abs(-Math.sin(angle) - dx / far) < 1e-6 && Math.abs(-Math.cos(angle) - dz / far) < 1e-6);
    }
    for (const card of cards) {
      const gap = Math.hypot(Math.max(0, Math.abs(card.x - dialAt.x) - card.w / 2), Math.max(0, Math.abs(card.z - dialAt.z) - card.d / 2));
      assert.ok(gap > dialAt.size / 2 - 0.05, `clock and card of ${count}`);
      for (const plate of plates) assert.ok(apart(card, plate, 0.05), `card and plate of ${count}`);
    }
    plates.forEach((plate, i) => { for (const other of plates.slice(i + 1)) assert.ok(apart(plate, other), `plates of ${count}`); });
  }
  assert.ok(Math.abs(shortest(3, -3)) < 0.3);
});

test('the table of Skull King takes the colour that has to be followed', () => {
  const { leadSuit } = load('@/features/perabel/games/skullking/skull-places'), led = (...cards) => leadSuit(cards.map((card) => typeof card === 'number' ? { card } : card));
  const flag = 56, pirate = 61, tigress = 66, mermaid = 67, loot = 70, kraken = 72;
  assert.equal(led(), null);
  for (const [card, suit] of [[0, 0], [13, 0], [14, 1], [41, 2], [42, 3], [55, 3]]) assert.equal(led(card, 3), suit);
  // Flags and loot pass the choice on, and a character that leads frees everyone.
  assert.equal(led(flag, { card: tigress, as: 'escape' }, loot, 20), 1);
  for (const free of [pirate, mermaid, 69, kraken, 73, { card: tigress, as: 'pirate' }]) assert.equal(led(free, 20), null);
  assert.equal(led(20, pirate), 1);
});

test('opened hands lie on the table with their faces to the spectator', () => {
  for (let count = 2; count <= 8; count++) for (let rel = 0; rel < count; rel++) {
    const cards = Array.from({ length: 14 }, (_, i) => ({ id: `card-${i}`, face: String(i), label: `a: ${i}` })), open = openCards(cards, seatPlace(count, rel));
    assert.deepEqual(Array.from(open, ({ id, face, label }) => ({ id, face, label })), cards);
    for (const thing of open) {
      assert.ok(Math.abs(thing.x) + thing.w / 2 <= ACROSS / 2 && Math.abs(thing.z) < CARD_TABLE.deep / 2, `seat ${rel} of ${count}`);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(facing(thing));
      assert.ok(up.y > 0 && up.z > 0);
    }
  }
});

test('hands are opened only by the host, and only a complete set of them is accepted', () => {
  const offered = Object.keys(gameOptions.GAME_OPTIONS).filter(type => gameOptions.GAME_OPTIONS[type].some(({ key }) => key === 'openHands'));
  assert.deepEqual(offered.sort(), ['mahjong', 'mighty', 'skullking', 'tichu']);
  for (const type of offered) assert.equal(gameOptions.optionValue(gameOptions.GAME_OPTIONS[type].find(({ key }) => key === 'openHands'), undefined), false);
  const game = { id: 'g', type: 'tichu', phase: 'playing', players: ['a', 'b', 'c', 'd'], stage: 'play', step: 1, turnIds: ['a'], turnSeconds: 60, startedAt: 1, finishedAt: null,
    absent: [], scores: [0, 0, 0, 0], winnerIds: [], result: '', log: [], options: {}, view: {}, hand: null };
  assert.ok(types.isTableGameView(game));
  assert.ok(types.isTableGameView({ ...game, hands: [{}, {}, {}, {}] }));
  assert.equal(types.isTableGameView({ ...game, hands: [{}, {}, {}] }), false);
  assert.equal(types.isTableGameView({ ...game, hands: [{}, {}, {}, null] }), false);
});

test('a die shows the number it was given', () => {
  // The sides are painted by turning each number to the top, so the turned side must point up.
  const seen = new Set();
  for (const face of ['1', '2', '3', '4', '5', '6']) {
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(facing({ kind: 'die', face }).invert());
    seen.add(up.toArray().map(Math.round).join());
  }
  assert.equal(seen.size, 6);
});

test('a medal is turned over in its place', () => {
  const medal = { id: 'a', kind: 'medal', x: 1, z: 2, w: 1, d: 1 }, won = restingPose(medal), open = restingPose({ ...medal, down: true });
  assert.deepEqual(won.at.toArray(), open.at.toArray());
  assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(open.turn).y < -0.99 && won.at.y > 0);
});

test('a button stands out of the table, and sinks without turning over when it cannot be pressed', () => {
  const key = { id: 'a', kind: 'key', x: 1, z: 2, w: 4, d: 1 }, up = restingPose(key), down = restingPose({ ...key, down: true });
  assert.ok(up.at.y > down.at.y + 0.3);
  assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(down.turn).y > 0.99);
});

test('chosen and stacked things lie higher, face-down ones are turned over', () => {
  const card = { id: 'a', kind: 'card', x: 1, z: 2, w: 1, d: 1.4 };
  assert.ok(restingPose({ ...card, selected: true }).at.y > restingPose({ ...card, layer: 5 }).at.y);
  assert.ok(restingPose({ ...card, layer: 5 }).at.y > restingPose(card).at.y);
  assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(restingPose({ ...card, down: true }).turn).y < -0.99);
});

test('arrow keys go to the nearest thing that can be chosen in that direction', () => {
  const at = (x, z, pick) => ({ id: `${x}/${z}`, kind: 'card', x, z, w: 1, d: 1, pick });
  const things = [at(0, 0, 'a'), at(1, 0), at(2, 0, 'c'), at(0, 2, 'd')];
  assert.equal(nextPick(things, null, 1, 0), 0);
  assert.equal(nextPick(things, 0, 1, 0), 2);
  assert.equal(nextPick(things, 0, 0, 1), 3);
  assert.equal(nextPick(things, 0, -1, 0), 0);
  assert.equal(nextPick([at(0, 0)], null, 1, 0), null);
});

test('the shared table game knows nothing about any one game', () => {
  for (const { name, parentPath } of readdirSync(new URL('features/perabel/games/table-game/', root), { recursive: true, withFileTypes: true }).filter(file => file.isFile() && /\.tsx?$/.test(file.name)))
    for (const [, folder] of readFileSync(`${parentPath}/${name}`, 'utf8').matchAll(/features\/perabel\/games\/([\w-]+)/g)) assert.ok(!games.includes(folder), `${name} uses ${folder}`);
});

test('every game has a screen, a picture, a category and options with a valid default', () => {
  const listed = catalog.GAME_CATEGORIES.flatMap(category => Array.from(category.games));
  assert.deepEqual([...listed].sort(), Object.keys(types.PLAYER_COUNTS).sort());
  const room = readFileSync(new URL('features/perabel/room/perabel-room.tsx', root), 'utf8'), screens = readFileSync(new URL('features/perabel/room/warm-game.ts', root), 'utf8'), pictures = readdirSync(new URL('public/textures/game-previews/', root)), banners = readdirSync(new URL('public/textures/game-banners/', root));
  for (const type of listed) assert.ok(pictures.includes(`${type}.webp`) && banners.includes(`${type}.webp`), type);
  for (const type of games) assert.ok(room.includes(`screens.${type}()`) && screens.includes(`games/${type}/${type}-game"`), type);
  for (const type of listed) for (const option of gameOptions.GAME_OPTIONS[type])
    assert.ok(gameOptions.isSwitch(option) || option.choices.some(([value]) => value === gameOptions.optionValue(option, undefined)), `${type} ${option.key}`);
});

test('settings and results of the games are translated', () => {
  const texts = [];
  for (const options of Object.values(gameOptions.GAME_OPTIONS)) for (const option of options)
    texts.push(option.label, ...(option.note ? [option.note] : []), ...(gameOptions.isSwitch(option) ? [] : Array.from(option.choices, ([, name]) => name)));
  texts.push(...games.map(type => catalog.gameDetails(type).label), '10라운드를 모두 마쳤어요.', '3판을 모두 마쳤어요.');
  for (const text of texts) for (const locale of ['en', 'ja']) assert.doesNotMatch(translate(locale, text), /[가-힣]/, text);
  assert.equal(translate('en', '3판을 모두 마쳤어요.'), 'All 3 hands are finished.');
  assert.equal(translate('ko', '개 (윷)'), '개');
});

test('the result waits for the show at the end, but not after a reload or without motion', () => {
  const run = (game, still) => {
    let state, timer, exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL('features/perabel/games/table-game/use-finale.ts', root), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, {
      exports,
      require: name => name === 'react' ? { useState: first => [state ??= first, next => { state = next; }], useEffect: effect => effect() } : name === 'motion/react' ? { useReducedMotion: () => still } : { clock: { after: (wait, run) => { timer = { run, wait }; return () => {}; } } },
    });
    return { show(next = game) { timer = undefined; return [exports.useFinale(next, [450, 80, 2000]), timer?.wait]; }, pass: () => timer.run() };
  };
  const live = run({ id: 'g', phase: 'playing' }), over = { id: 'g', phase: 'finished' }, seen = [live.show()];
  for (let i = 0; i < 3; i++) { seen.push(live.show(over)); live.pass(); }
  seen.push(live.show(over));
  assert.deepEqual(seen, [[-1, undefined], [0, 450], [1, 80], [2, 2000], [3, undefined]]);
  assert.deepEqual(run(over).show(), [3, undefined]);
  const calm = run({ id: 'g', phase: 'playing' }, true);
  calm.show();
  assert.deepEqual(calm.show(over), [0, 0]);
  calm.pass();
  assert.deepEqual(calm.show(over), [3, undefined]);
});

test('the characters of a trick catch each other as the rules of Skull King say', () => {
  const { duels, entryOf, landing } = load('@/features/perabel/games/skullking/skull-duels'), pirate = { card: 61 }, other = { card: 62 }, mermaid = { card: 67 }, king = { card: 69 }, flag = { card: 56 }, number = { card: 13 };
  const of = (...trick) => { const { shy, strikes, struck } = duels(trick, 1); return { shy: [...shy.keys()].sort(), strikes: [...strikes].map(([by, { on, look }]) => [by, look, ...on].join(' ')), struck }; };
  const plain = (value) => JSON.parse(JSON.stringify(value));
  assert.deepEqual(plain(of(pirate, other)), { shy: [62], strikes: [], struck: null });
  assert.deepEqual(plain(of(mermaid, number, pirate)), { shy: [67], strikes: ['61 net card-67'], struck: 'net' });
  assert.deepEqual(plain(of(pirate, mermaid, number)), { shy: [67], strikes: ['61 net card-67'], struck: null });
  assert.deepEqual(plain(of(pirate, other, king)), { shy: [61, 62], strikes: ['69 claw card-61 card-62'], struck: 'claw' });
  // The mermaid who was caught gets up again when the Skull King comes, for she beats him whatever else lies there.
  assert.deepEqual(plain(of(pirate, mermaid, king)), { shy: [61, 69], strikes: ['61 net card-67', '67 siren card-61 card-69'], struck: 'siren' });
  // All three lie there once, so she sings once, whoever of them comes last and whoever follows.
  for (const three of [[pirate, mermaid, king], [pirate, king, mermaid], [mermaid, pirate, king], [mermaid, king, pirate], [king, pirate, mermaid], [king, mermaid, pirate]]) {
    const { shy, strikes, struck } = plain(of(...three));
    assert.deepEqual([shy, struck, strikes.at(-1).startsWith('67 siren')], [[61, 69], 'siren', true]);
    assert.ok(duels(three, 1).settled > landing(three[2]) + 1500);
  }
  assert.deepEqual(plain(of(pirate, king, mermaid, other)), { shy: [61, 62, 69], strikes: ['69 claw card-61', '67 siren card-61 card-69'], struck: null });
  assert.deepEqual(plain(of(mermaid, king)), { shy: [69], strikes: ['67 swirl card-69'], struck: 'swirl' });
  // A kraken leaves nobody to fight, and a whale washes away everything but the numbers, whichever of the two came last.
  const kraken = { card: 72 }, whale = { card: 73 };
  assert.deepEqual(plain(of(pirate, kraken, mermaid)), { shy: [], strikes: [], struck: null });
  assert.deepEqual(plain(of(pirate, number, whale, mermaid)).shy, [61, 67]);
  assert.deepEqual(plain(of(pirate, kraken, whale)).shy, [61, 72]);
  assert.deepEqual(plain(of(pirate, whale, kraken)).shy, []);
  assert.deepEqual(plain(of(flag, { card: 66, as: 'escape' }, number)), { shy: [], strikes: [], struck: null });
  assert.deepEqual([flag, { card: 66, as: 'escape' }, { card: 66, as: 'pirate' }, pirate, mermaid, king, number, kraken, whale].map((card) => entryOf(card) ?? null), ['flag', 'furl', 'burn', 'slam', 'splash', 'abyss', 'number', 'kraken', 'whale']);
  for (let card = 0; card < 74; card++) assert.ok(landing({ card, ...(card === 66 ? { as: 'pirate' } : {}) }) > 0);
});

test('the ranking of Skull King shares places and calls up the best one last', () => {
  const { rank, revealed } = load('@/features/perabel/games/skullking/skull-places'), plain = (value) => JSON.parse(JSON.stringify(value));
  assert.deepEqual(plain(rank([90, 260, 90, -40])), [{ seat: 1, place: 1 }, { seat: 0, place: 2 }, { seat: 2, place: 2 }, { seat: 3, place: 4 }]);
  assert.deepEqual([0, 1, 2, 3].map((at) => revealed(4, 1, at)), [false, false, false, true]);
  assert.ok([0, 1, 2, 3].every((at) => revealed(4, 4, at) && !revealed(4, 0, at)));
});

test('the announcer has a line of its own for every card of Skull King', () => {
  const { lineOf } = load('@/features/perabel/games/skullking/skull-voice'), lines = [...Array(56).keys(), 56, 61, 67, 69, 70, 72, 73].map((card) => lineOf({ card }));
  lines.push(lineOf({ card: 66, as: 'pirate' }), lineOf({ card: 66, as: 'escape' }));
  lines.sort(([a], [b]) => a - b).forEach(([from, length], i) => { assert.ok(length > 0.4 && length < 1.6); if (i) assert.ok(from >= lines[i - 1][0] + lines[i - 1][1]); });
  assert.equal(lineOf({ card: 60 }), lineOf({ card: 56 }));
});
