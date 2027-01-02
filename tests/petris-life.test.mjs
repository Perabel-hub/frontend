import * as THREE from "three";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import ts from "typescript";

const root = new URL("../", import.meta.url), cache = new Map(), native = createRequire(import.meta.url);
function load(name) {
  if (!name.startsWith("@/")) return native(name);
  if (cache.has(name)) return cache.get(name);
  const exports = {}, file = new URL(`${name.slice(2)}.ts`, root);
  cache.set(name, exports);
  if (!existsSync(file)) return exports;
  new Function("exports", "require", ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(exports, load);
  return exports;
}
const blocks = "@/features/perabel/solo/blocks/";
const { levelOfClear, momentsOf } = load(`${blocks}block-moments`), { createHeat } = load(`${blocks}arcade/life/heat`), { createRares } = load(`${blocks}arcade/life/rare`), { createSwings } = load(`${blocks}arcade/life/swings`), { createWaves } = load(`${blocks}arcade/life/waves`);
const run = (thing, seconds, step = 1 / 60) => { let last; for (let t = 0; t < seconds; t += step) last = thing.step(step); return last; };
const game = (more = {}) => ({ board: [], piece: { kind: 1, turn: 0, x: 3, y: 4 }, held: null, landed: 5, over: false, won: false, ...more }), calm = { before: false, next: false };
const hit = (more = {}) => ({ cleared: [], hard: true, distance: 8, end: { x: 3, y: 18 }, combo: 0, chained: false, spin: false, perfect: false, ...more });

test("the place hears what the hands do, and nothing when nothing happens", () => {
  const kinds = (next, impact = null, tight = calm) => momentsOf(game(), next, impact, tight).map(({ kind, level, side }) => [kind, level, side]);
  assert.deepEqual(kinds(game()), []);
  assert.deepEqual(kinds(game({ piece: { kind: 1, turn: 0, x: 2, y: 4 } })), [["move", 1, -1]]);
  assert.deepEqual(kinds(game({ piece: { kind: 1, turn: 3, x: 3, y: 4 } })), [["turn", 1, -1]]);
  assert.deepEqual(kinds(game({ held: 1 })), [["hold", 1, 0]]);
  assert.deepEqual(kinds(game({ landed: 0 })), [], "a new game is no move");
  assert.equal(kinds(game({ record: true }))[0][1], 5);
});

test("the answer grows with the rows, and the greatest is kept for a cleared board", () => {
  const level = (rows, more) => levelOfClear(hit({ cleared: Array(rows).fill(0), ...more }));
  assert.deepEqual([1, 2, 3, 4].map((rows) => level(rows)), [2, 2, 3, 4]);
  assert.equal(level(1, { combo: 3 }), 3);
  assert.equal(level(1, { combo: 7 }), 4);
  const [drop, clear] = momentsOf(game(), game({ landed: 6 }), hit({ cleared: [19], perfect: true }), calm);
  assert.equal(drop.kind, "drop");
  assert.deepEqual([clear.kind, clear.level], ["perfect", 5]);
  const force = (distance) => momentsOf(game(), game({ landed: 6 }), hit({ distance }), calm)[0].force;
  assert.ok(force(2) < force(12) && force(40) <= 1);
});

test("a place wakes up bit by bit, stays awake after one bad move and falls asleep slowly", () => {
  const heat = createHeat();
  for (let i = 0; i < 40; i++) { heat.feel({ kind: "clear", rows: 2, combo: i }); run(heat, .5); assert.ok(heat.at <= 1); }
  const most = heat.at;
  assert.ok(most > .9);
  heat.feel({ kind: "drop", rows: 0, combo: 0 }); run(heat, 4);
  assert.ok(heat.at > .9, "nothing is lost at once");
  run(heat, 20);
  assert.ok(heat.at > .15 && heat.at < most);
  run(heat, 200);
  assert.equal(heat.at, 0);
});

test("rare things stay rare", () => {
  const rares = createRares([{ name: "a", level: 2, chance: 1, rest: 100 }, { name: "b", level: 4, heat: .5, chance: 1, rest: 100 }], () => 0), seen = [];
  assert.equal(rares.pick(5, 1), null, "not at the very beginning");
  for (let t = 0; t < 600; t++) { rares.step(1); const name = rares.pick(4, 1); if (name) seen.push([t, name]); }
  assert.ok(seen.every(([t], i) => !i || t - seen[i - 1][0] >= 45));
  for (const name of ["a", "b"]) { const times = seen.filter((one) => one[1] === name).map(([t]) => t); assert.ok(times.length > 2 && times.every((t, i) => !i || t - times[i - 1] >= 100)); }
  const quiet = createRares([{ name: "b", level: 4, heat: .5, chance: 1, rest: 1 }], () => 0);
  quiet.step(60);
  assert.equal(quiet.pick(3, 1) ?? quiet.pick(4, .2), null);
});

test("things swing within their limits, come to rest at home and hear a blow later when they are far", () => {
  const thing = () => ({ rotation: { x: .2, y: 0, z: 0 }, position: { x: 0, y: 1, z: 0 } }), near = thing(), far = thing(), box = thing();
  const swings = createSwings([{ object: near, axis: "x", often: 2, rub: 3, give: .1 }, { object: far, axis: "x", often: 2, rub: 3, give: .1, late: .4 }, { object: box, axis: "y", jumps: true, often: 3, rub: 4, give: .3 }]);
  assert.equal(swings.step(.1), false);
  swings.hit(1); run(swings, .2);
  assert.notEqual(near.rotation.x, .2);
  assert.equal(far.rotation.x, .2);
  for (let i = 0; i < 300; i++) { swings.hit(1, 1); swings.step(1 / 30); assert.ok(Math.abs(near.rotation.x - .2) <= .1601 && box.position.y >= 1 && box.position.y <= 1.481); }
  assert.equal(run(swings, 20), false);
  assert.ok(Math.abs(near.rotation.x - .2) < 1e-9 && Math.abs(box.position.y - 1) < 1e-9);
});

test("a front of light comes, runs and is gone", () => {
  const waves = createWaves(), { waveTone, waveFrom } = waves.uniforms, much = () => Math.max(...waveTone.value.map(({ w }) => w));
  waves.send({ from: [0, 0, 0], pace: 10, wide: 2, much: 1, life: 1, wait: .5 });
  run(waves, .4);
  assert.equal(much(), 0);
  run(waves, .4);
  assert.ok(much() > .2 && Math.max(...waveFrom.value.map(({ w }) => w)) > 2);
  for (let i = 0; i < 20; i++) waves.send({ from: [0, 0, 0], pace: 10, wide: 2, much: 1, life: 1 });
  assert.equal(run(waves, 1.2), false);
  assert.equal(much(), 0);
});

test("waves that the game sends run up the beach and leave the sea as it was", () => {
  const { createSeaShow } = load(`${blocks}arcade/sea/show`), { createSwell } = load(`${blocks}arcade/ocean`), swell = createSwell(), heard = [];
  const life = { much: 1, still: false, heat: 0, count: () => 0, later: () => {}, waves: { send: () => {} }, motes: { add: () => {} } }, call = (name) => (...all) => heard.push([name, ...all]);
  const show = createSeaShow(life, swell, { value: 0 }, { value: 3 }, { dolphins: { show: call("dolphins") }, whale: { call: call("whale") }, brig: { call: call("brig") }, flock: { rise: call("flock") } });
  let most = 0, tall = 0;
  const pass = (seconds) => { for (let t = 0; t < seconds; t += 1 / 60) { show.step(1 / 60); most = Math.max(most, swell.flood.value.x); tall = Math.max(tall, swell.breaker.value.y); } };
  show.feel({ kind: "clear", level: 2, rows: 1, side: 0, force: 0, combo: 1 }); pass(8);
  const small = tall;
  assert.ok(small > .3 && most > .2);
  show.feel({ kind: "clear", level: 4, rows: 4, side: 0, force: 0, combo: 1 }); pass(1);
  show.feel({ kind: "clear", level: 2, rows: 1, side: 0, force: 0, combo: 2 }); pass(9);
  assert.ok(tall > small * 5, "a small wave does not stop a great one");
  show.feel({ kind: "perfect", level: 5, rows: 2, side: 0, force: 0, combo: 1 }); pass(80);
  assert.ok(heard.some(([name, , many]) => name === "dolphins" && many > 3) && heard.some(([name]) => name === "flock"));
  assert.deepEqual([swell.flood.value.x, swell.flood.value.y, swell.breaker.value.y, swell.bow.value], [0, 0, 0, 0]);
});

test("a cut runs through the garden and bends each spot only when it gets there, and a cleared board begins with silence", () => {
  const { createDojoShow } = load(`${blocks}arcade/garden/show`), { createWind } = load(`${blocks}arcade/outdoors/wind`), wind = createWind(), heard = [], call = (name) => (...all) => { heard.push([name, ...all]); return false; };
  const queue = []; let clock = 0, petals = 0;
  const life = { much: 1, still: false, heat: 0, count: (many) => Math.round(many), later: (wait, run) => queue.push({ at: clock + wait, run }), motes: { add: ({ look, z }) => { petals += look === "petal"; assert.ok(z < 8); } } };
  const show = createDojoShow({ life, wind, floor: 0, pond: { ruffle: call("ruffle"), leap: call("leap") }, leaves: { gust: call("gust") }, swings: { hit: call("swing"), step: () => false }, gusts: { blow: call("curve"), step: () => false }, blade: { mesh: {}, far: { value: 0 }, much: { value: 0 } }, cranes: { call() {} }, shafts: { shine: call("shine") }, flare: { value: 0 }, knock: call("chime"), tell: call("tell") });
  const glade = { visible: false }, pass = (seconds, look) => { for (let t = 0; t < seconds; t += 1 / 60) { clock += 1 / 60; for (const one of queue.filter(({ at }) => at <= clock)) { queue.splice(queue.indexOf(one), 1); one.run(); } wind.time.value = clock; wind.step(1 / 60); show.step(1 / 60, glade); look?.(t); } };
  show.feel({ kind: "turn", level: 1, side: 1, force: 0, rows: 0, combo: 0 }); assert.ok(heard.some(([name]) => name === "curve"));
  show.feel({ kind: "clear", level: 4, rows: 4, side: 0, force: 0, combo: 1 });
  const near = [0, 0], far = [0, 0];
  pass(1.6, (t) => { for (const [best, z] of [[near, -75], [far, -170]]) { const ring = wind.uniforms.slash.value, now = ring.x * Math.exp(-(((Math.abs(z + 50) - ring.y) * .045) ** 2)); if (now > best[0]) { best[0] = now; best[1] = t; } } });
  assert.ok(near[0] > 1 && far[0] > .5 && far[1] > near[1] + .4);
  pass(8); assert.equal(glade.visible, false); assert.equal(wind.uniforms.slash.value.x, 0);
  petals = 0; show.feel({ kind: "perfect", level: 5, rows: 2, side: 0, force: 0, combo: 1 });
  let calm = 9; pass(.8, () => { calm = Math.min(calm, wind.at(0, -100)); }); assert.ok(calm < .1, "it grows still first");
  pass(4); assert.ok(petals > 250 && heard.filter(([name]) => name === "leap").length >= 3 && heard.filter(([name, what]) => name === "tell" && what === "bell").length === 1);
});

test("a star draws its light together before it bursts, lights the planets for a while, and space is as before afterwards", () => {
  const { createSpaceShow } = load(`${blocks}arcade/orbit/show`), { createNova, GATHER } = load(`${blocks}arcade/orbit/nova`), place = new THREE.Group(), heard = [], call = (name) => (...all) => { heard.push([name, ...all]); return false; };
  const queue = []; let clock = 0;
  const life = { much: 1, still: false, heat: 0, count: (many) => Math.round(many), later: (wait, run) => queue.push({ at: clock + wait, run }), motes: { add() {} } };
  const star = (resting) => createNova(place, { way: new THREE.Vector3(-.3, .2, -1), wide: 400, cold: 0x3f9dff, hot: 0xc04dff, detailed: false, resting }), nova = star(true), distant = star(false);
  const echo = { value: new THREE.Vector4() }, lamp = new THREE.DirectionalLight(0xffffff, 0), day = new THREE.DirectionalLight(0xffffff, 3), dust = { clock: { value: 0 }, push: { value: 0 } };
  const show = createSpaceShow({ life, narrow: false, nova, distant, echo, lamp, day, dust, swings: { hit: call("swing"), step: () => false }, crash: { begin: call("crash"), shatter: call("shatter"), step: () => false }, ruin: { call: call("ruin") }, traffic: { rush: call("rush"), call() {} }, comet: { call() {} } });
  const pass = (seconds) => { let most = 0; for (let t = 0; t < seconds; t += 1 / 60) { clock += 1 / 60; for (const one of queue.filter(({ at }) => at <= clock)) { queue.splice(queue.indexOf(one), 1); one.run(); } show.step(1 / 60); most = Math.max(most, echo.value.w); } return most; };
  const clear = (rows) => show.feel({ kind: "clear", level: rows === 4 ? 4 : rows === 3 ? 3 : 2, rows, side: 0, force: 0, combo: 1 }), names = () => heard.splice(0).map(([name]) => name);
  clear(1); assert.deepEqual(names(), ["ruin"]);
  clear(2); assert.ok(names().includes("shatter"));
  clear(3); assert.ok(names().includes("rush"));
  clear(4); assert.ok(names().includes("crash"));
  show.hit(new THREE.Vector3(20, 4, -70)); assert.ok(pass(.1) > .5 && lamp.intensity > 0); pass(6); assert.equal(echo.value.w, 0);
  show.feel({ kind: "perfect", level: 5, rows: 2, side: 0, force: 0, combo: 1 });
  assert.equal(pass(GATHER - .05), 0, "it grows dark first");
  assert.ok(pass(1) > .5);
  pass(20); assert.deepEqual([echo.value.w, lamp.intensity, dust.push.value, day.intensity], [0, 0, 0, 3]);
  nova.eclipse(); pass(5); assert.ok(day.intensity < 2); pass(7); assert.equal(day.intensity, 3);
});

test("the room of games follows the hands on its screens, turns into dots only for a cleared board, and comes back whole", () => {
  const { createDenShow } = load(`${blocks}arcade/den/show`), heard = [], call = (name) => (...all) => { heard.push([name, ...all]); return false; };
  const queue = []; let clock = 0;
  const life = { much: 1, still: false, heat: 0, count: (many) => Math.round(many), later: (wait, run) => queue.push({ at: clock + wait, run }), motes: { add() {} } };
  const dots = { value: new THREE.Vector4(60, 0, 112, 0) }, idle = () => false, scene = new THREE.Group();
  const screens = { walk: call("walk"), spin: call("spin"), jump: call("jump"), cheer: call("cheer"), fireworks: call("fireworks"), grow: call("grow"), hide() {}, gold() {}, step() {}, draw() {} };
  const show = createDenShow({ scene, life, screens, outside: { fireworks: call("window"), meteors() {}, step: idle }, guests: { send: call("guest"), step: idle, clear() {}, many: 5 }, swings: { hit: call("hop"), step: idle }, cones: { hit: call("cone"), step: idle }, dots, desk: -14, large: 1.8 });
  const pass = (seconds, look) => { let busy; for (let t = 0; t < seconds; t += 1 / 60) { clock += 1 / 60; for (const one of queue.filter(({ at }) => at <= clock)) { queue.splice(queue.indexOf(one), 1); one.run(); } busy = show.step(1 / 60); look?.(t); } return busy; };
  const feel = (kind, more) => { heard.length = 0; show.feel({ kind, level: 1, rows: 0, side: 0, force: 0, combo: 0, ...more }); return heard.map(([name]) => name); };
  feel("move", { side: -1 }); assert.deepEqual(heard, [["walk", -1]]);
  feel("turn", { side: 1 }); assert.deepEqual(heard, [["spin", 1]]);
  assert.ok(feel("drop", { force: 1 }).includes("hop"));
  assert.ok(!feel("clear", { level: 2, rows: 1, combo: 1 }).includes("cheer"));
  assert.ok(feel("clear", { level: 2, rows: 2, combo: 2 }).includes("cheer"));
  feel("clear", { level: 3, rows: 3, combo: 3 }); pass(1); assert.ok(heard.filter(([name]) => name === "cone").length > 1, "the loudspeakers keep the beat");
  assert.ok(feel("clear", { level: 4, rows: 4, combo: 4 }).includes("fireworks")); pass(8, () => assert.equal(dots.value.w, 0));
  assert.equal(feel("perfect", { level: 5, rows: 2, combo: 1 }).filter((name) => name === "guest").length, 5);
  const reach = []; pass(3, () => reach.push(dots.value.y)); assert.ok(reach[10] < reach[50] && reach[50] < reach[100], "it runs from the board to the far wall"); assert.equal(dots.value.w, 1);
  assert.equal(pass(12), false); assert.equal(dots.value.w, 0);
  life.still = true; feel("perfect", { level: 5, rows: 2, combo: 1 }); pass(.5); assert.equal(dots.value.w, 0, "nothing of it for those who want no movement");
});

test("the café pours a figure leaf by leaf, and evening falls only for a cleared board and is gone afterwards", () => {
  const { createCafeShow, EVENING } = load(`${blocks}arcade/cafe/show`), { ARTS } = load(`${blocks}arcade/cafe/latte`), heard = [], call = (name) => (...all) => { heard.push([name, ...all]); return false; };
  const queue = []; let clock = 0, night = 0, dance = 0;
  const life = { much: 1, still: false, heat: 0, count: (many) => Math.round(many), later: (wait, run) => queue.push({ at: clock + wait, run }), motes: { add() {} } }, idle = () => false;
  const cup = { ring: { value: 9 }, strong: { value: 0 }, pour: { value: new THREE.Vector2(ARTS.fern, 1) } }, steam = { stir: { value: 0 }, lean: { value: 0 } }, grind = { value: 0 }, warm = { value: 0 }, run = { value: new THREE.Vector2() };
  const show = createCafeShow({ life, cup, steam, grind, warm, run, puff: call("puff"), gold: call("gold"), slosh: { hit: call("slosh"), step: idle }, clatter: { hit: call("clatter"), step: idle }, lamps: { push: call("lamps") }, brew: { press: call("press"), brew: call("brew"), step: idle }, late: (much) => { night = much; }, bulbs: { burn: call("bulbs") }, fountains: { dance: (much) => { dance = much; } }, cat: { call: call("cat"), step: idle }, wind: { blow: call("wind") } });
  const pass = (seconds, look) => { let busy; for (let t = 0; t < seconds; t += 1 / 60) { clock += 1 / 60; for (const one of queue.filter(({ at }) => at <= clock)) { queue.splice(queue.indexOf(one), 1); one.run(); } busy = show.step(1 / 60); look?.(t); } return busy; };
  const feel = (kind, more) => { heard.length = 0; show.feel({ kind, level: 1, rows: 0, side: 0, force: 0, combo: 0, ...more }); return heard.map(([name]) => name); };
  feel("move", { side: 1 }); const small = cup.strong.value; assert.equal(cup.ring.value, 0);
  feel("turn", { side: -1 }); assert.ok(steam.lean.value < 0, "the steam bends to the side of the turn");
  assert.ok(feel("drop", { force: 1 }).includes("clatter") && cup.strong.value > small * 2);
  assert.ok(!feel("clear", { level: 2, rows: 1, combo: 1 }).includes("press"));
  const poured = []; for (const combo of [2, 3, 4, 5]) { feel("clear", { level: 2, rows: 1, combo }); pass(3); poured.push(cup.pour.value.y); }
  assert.ok(poured.every((much, i) => !i || much > poured[i - 1]) && poured.at(-1) === 1, String(poured));
  assert.ok(feel("clear", { level: 2, rows: 2, combo: 1 }).includes("press"));
  assert.ok(feel("clear", { level: 3, rows: 3, combo: 1 }).includes("brew"));
  const art = cup.pour.value.x; feel("clear", { level: 4, rows: 4, combo: 1 }); assert.ok(grind.value > 0); pass(6); assert.notEqual(cup.pour.value.x, art); assert.equal(cup.pour.value.y, 1); assert.equal(night, 0);
  feel("perfect", { level: 5, rows: 2, combo: 1 }); pass(4); assert.ok(night === 1 && dance === 1); assert.equal(cup.pour.value.x, ARTS.flower);
  pass(EVENING.until + EVENING.goes); assert.deepEqual([night, dance, run.value.y], [0, 0, 0]); assert.equal(pass(8), false);
  life.still = true; feel("perfect", { level: 5, rows: 2, combo: 1 }); pass(4, () => assert.equal(dance, 0, "no dancing water for those who want no movement")); assert.equal(night, 1);
});

test("fish steer for themselves: they stay out of the board, apart from each other and clear of a whale", () => {
  const { createShoals } = (globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: (_, name) => name === "createLinearGradient" ? () => ({ addColorStop() {} }) : () => {}, set: () => true }) }) }, load(`${blocks}arcade/lagoon/shoals`)), whale = { at: new THREE.Vector3(0, 12, -50), wide: 30, here: false }, shoals = createShoals(new THREE.Group(), () => -13.6, true, [whale]);
  let now = 0; const pass = (seconds) => { for (let t = 0; t < seconds; t += 1 / 30) { now += 1 / 30; shoals.step(now, 1 / 30); } }, each = (look) => { for (const all of shoals.places) for (let i = 0; i < all.length; i += 3) look(all[i], all[i + 1], all[i + 2]); };
  pass(20); const before = shoals.places.map((all) => [...all]);
  each((x, y, z) => { assert.ok([x, y, z].every(Number.isFinite) && y > -14.5 && y < 40 && Math.abs(x) < 120); assert.ok(!(Math.abs(x) < 17 && z > -5), `a fish before the board at ${x}, ${z}`); });
  for (const all of shoals.places) for (let i = 0; i < all.length; i += 3) for (let j = i + 3; j < all.length; j += 3) assert.ok(Math.hypot(all[i] - all[j], all[i + 1] - all[j + 1], all[i + 2] - all[j + 2]) > .25);
  pass(3); assert.ok(shoals.places[3].some((at, i) => Math.abs(at - before[3][i]) > 4));
  const inside = () => { let many = 0; each((x, y, z) => { if (Math.hypot(x * .55, y - 12, z + 50) < 12) many++; }); return many; };
  pass(10); whale.here = true; pass(3); assert.ok(inside() < 6, `${inside()} fish inside a whale`);
});

test("the deep sea sends fronts of pressure, lights its corals for a series, and night comes only for a cleared board", () => {
  const { createDeepShow, NIGHT } = load(`${blocks}arcade/lagoon/show`), { createCurrent } = load(`${blocks}arcade/lagoon/current`), heard = [], call = (name) => (...all) => { heard.push([name, ...all]); return false; };
  const queue = []; let clock = 0, bubbles = 0;
  const life = { much: 1, still: false, heat: 0, count: (many) => Math.round(many), later: (wait, run) => queue.push({ at: clock + wait, run }), motes: { add() { bubbles++; } } }, current = createCurrent({ value: 0 });
  const show = createDeepShow({ life, current, shoals: { dodge: call("dodge"), wheel: call("wheel"), part: call("part") }, jellies: { squeeze: call("squeeze"), swarm: call("swarm") }, giants: { whale: call("whale"), ray: call("ray"), step: () => false }, floor: -13.6, narrow: false });
  const pass = (seconds) => { let busy; for (let t = 0; t < seconds; t += 1 / 60) { clock += 1 / 60; for (const one of queue.filter(({ at }) => at <= clock)) { queue.splice(queue.indexOf(one), 1); one.run(); } busy = show.step(1 / 60); } return busy; };
  const feel = (kind, more) => { heard.length = 0; show.feel({ kind, level: 1, rows: 0, side: 0, force: 0, combo: 0, ...more }); return heard.map(([name]) => name); };
  feel("move", { side: -1 }); assert.deepEqual(heard, [["dodge", -1, 1]]); assert.ok(current.push.value < 0);
  feel("turn", { side: 1 }); assert.ok(bubbles > 10);
  feel("drop", { force: 1 }); pass(.2); const small = current.surge.value.w; assert.ok(small > 0); pass(6);
  assert.ok(feel("clear", { level: 3, rows: 3, combo: 1 }).includes("wheel"));
  pass(6); feel("clear", { level: 4, rows: 4, combo: 1 }); pass(.2); assert.ok(current.surge.value.w > small * 2); const near = current.surge.value.z; pass(1); assert.ok(current.surge.value.z > near + 20); assert.ok(heard.some(([name]) => name === "part") && heard.some(([name]) => name === "squeeze"));
  pass(40); let last = 0; for (const combo of [2, 3, 4]) { feel("clear", { level: 2, rows: 1, combo }); pass(2); assert.ok(current.bloom.value.z > last); last = current.bloom.value.z; }
  assert.equal(current.dim.value, 0);
  feel("perfect", { level: 5, rows: 2, combo: 1 }); pass(4); assert.equal(current.dim.value, 1); assert.ok(heard.some(([name, family]) => name === "whale" && family === false)); const front = current.bloom.value.x; pass(2); assert.ok(current.bloom.value.x > front);
  pass(NIGHT.until + NIGHT.goes); assert.equal(current.dim.value, 0); assert.equal(pass(150), false); assert.deepEqual([current.surge.value.w, current.push.value, current.plankton.value, current.bloom.value.z], [0, 0, 0, 0]);
  life.still = true; feel("perfect", { level: 5, rows: 2, combo: 1 }); pass(3); assert.ok(current.dim.value > .9 && current.surge.value.w === 0 && !heard.some(([name]) => name === "whale"));
});

test("the lodge answers with its fire, snow leaves the firs one after another, and the northern lights come for a cleared board", () => {
  const { createLodgeShow, LIGHTS, USUAL } = load(`${blocks}arcade/winter/show`), queue = [], hits = [], value = (one = 0) => ({ value: one }); let clock = 0, motes = 0, calls = 0;
  const life = { much: 1, still: false, heat: 0, count: (many) => Math.round(many), later: (wait, run) => queue.push({ at: clock + wait, run }), motes: { add() { motes++; } } };
  const winter = { aurora: value(), odd: value(), carried: value(), gust: value(), homes: value(USUAL.homes), bulbs: value(USUAL.bulbs), shed: value({ x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } }), trails: value(Array.from({ length: 5 }, () => ({ x: 0, y: 0, z: 9, w: 0, set(x, y, z, w) { Object.assign(this, { x, y, z, w }); } }))) };
  const fire = { heat: value(), lean: value(), rising: value() }, steam = { twist: value(), stir: value() };
  const show = createLodgeShow({ life, winter, fire, steam, bough: { hit: (...all) => hits.push(all), step: () => false }, deer: { call: () => calls++, step: () => false }, pines: [[-40, -18, -66, 26], [20, -18, -90, 30]], hearth: [30, -10, -30], eave: { from: -30, to: 16, y: 25, z: -43 }, twig: [-29, 22, -46] });
  const pass = (seconds) => { let busy; for (let t = 0; t < seconds; t += 1 / 60) { clock += 1 / 60; for (const one of queue.filter(({ at }) => at <= clock)) { queue.splice(queue.indexOf(one), 1); one.run(); } busy = show.step(1 / 60); } return busy; };
  const feel = (kind, more) => show.feel({ kind, level: 1, rows: 0, side: 0, force: 0, combo: 0, ...more });
  feel("move", { side: -1 }); assert.ok(fire.lean.value < 0); feel("turn", { side: 1 }); assert.ok(steam.twist.value > 0);
  feel("drop", { force: 1 }); pass(.5); assert.ok(motes > 10); pass(8);
  feel("clear", { level: 2, rows: 1, combo: 1 }); const one = fire.heat.value; feel("clear", { level: 2, rows: 2, combo: 1 }); assert.ok(fire.heat.value > one && hits.length === 1); pass(14);
  feel("clear", { level: 4, rows: 4, combo: 1 }); pass(.5); const front = winter.shed.value.x; assert.ok(winter.shed.value.y > .9); pass(1); assert.ok(winter.shed.value.x > front + 40); assert.ok(Math.abs(winter.gust.value) > .2);
  pass(60); let last = winter.bulbs.value; for (const combo of [2, 3, 4, 5]) { feel("clear", { level: 2, rows: 1, combo }); pass(2); assert.ok(winter.bulbs.value > last); last = winter.bulbs.value; } assert.ok(winter.aurora.value > 0 && winter.aurora.value < .5);
  feel("perfect", { level: 5, rows: 2, combo: 1 }); pass(6); assert.ok(winter.aurora.value > .95 && winter.trails.value.some(({ z }) => z < 9));
  pass(LIGHTS.until + LIGHTS.goes - 4); assert.ok(winter.aurora.value > .1 && winter.aurora.value < .4); assert.equal(pass(180), false); assert.deepEqual([winter.aurora.value, winter.odd.value, winter.gust.value, fire.heat.value, winter.shed.value.y], [0, 0, 0, 0, 0]);
  life.still = true; hits.length = 0; feel("perfect", { level: 5, rows: 2, combo: 1 }); pass(4); assert.ok(winter.aurora.value > .9 && winter.gust.value === 0 && !hits.length);
});
