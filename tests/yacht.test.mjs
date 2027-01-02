import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

/** One module of yacht with the other modules that it needs. */
function load(name, needs = {}) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(`../features/perabel/games/yacht/${name}`, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } });
  const exports = {};
  new Function("exports", "require", outputText)(exports, path => Object.entries(needs).find(([end]) => path.endsWith(end))?.[1] ?? {});
  return exports;
}
const timings = load("effects/presets/timings.ts"), { beatsOf, lastScore, written } = load("yacht-show.ts", { "presets/timings": timings }), { places } = load("yacht-places.tsx");
const categories = ["ones", "twos", "threes", "fours", "fives", "sixes", "choice", "fourKind", "fullHouse", "smallStraight", "largeStraight", "yacht"];

test("the show belongs to the line that was chosen, and not to the dice", () => {
  const cards = [{ choice: 30 }, {}], log = [{ n: 1, kind: "roll", seat: 0 }, { n: 2, kind: "score", seat: 0, category: "choice", points: 30, dice: [6, 6, 6, 6, 6] }];
  assert.deepEqual(lastScore("g", log, { cards, bonus: [0, 0] }), { id: "g/2", category: "choice", points: 30, seat: 0, dice: [6, 6, 6, 6, 6], bonus: 0 });
  // A throw alone is never celebrated, and the next one ends the show.
  assert.equal(lastScore("g", log.slice(0, 1), { cards, bonus: [0, 0] }), null);
  assert.equal(lastScore("g", [...log, { n: 3, kind: "roll", seat: 1 }], { cards, bonus: [0, 0] }), null);
});

test("the bonus comes with the line that reaches it, once", () => {
  const card = { ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 }, event = (category, points) => [{ n: 9, kind: "score", seat: 0, category, points, dice: [] }];
  assert.equal(lastScore("g", event("sixes", 18), { cards: [card], bonus: [35] }).bonus, 35);
  assert.equal(lastScore("g", event("choice", 20), { cards: [{ ...card, choice: 20 }], bonus: [35] }).bonus, 0);
  assert.equal(lastScore("g", event("ones", 3), { cards: [{ ...card, sixes: 24 }], bonus: [35] }).bonus, 0);
});

test("the points are counted up to exactly what the server said", () => {
  for (const [points, bonus] of [[50, 0], [1, 0], [0, 0], [18, 35]]) {
    const beats = beatsOf({ category: "sixes", points, bonus });
    assert.ok(beats.every((at, i) => !i || at > beats[i - 1]));
    assert.equal(written({ points, bonus }, 0, beats.length).points, null);
    const last = written({ points, bonus }, beats.length, beats.length);
    assert.equal(last.points, points);
    assert.equal(last.bonus, bonus || null);
  }
});

test("every line has its own length, and yacht the longest", () => {
  for (const category of categories) {
    assert.ok(timings.LENGTH[category] >= 400 && timings.LENGTH[category] <= 2800, category);
    assert.ok(timings.leaveAt(category) <= timings.LENGTH[category], category);
    assert.ok(category === "yacht" || timings.whole(category, 1) < timings.whole("yacht", 50), category);
  }
});

test("everybody is listed by points, and the same points share a place", () => {
  assert.deepEqual(places([120, 200, 120, 90]).map(({ seat, place }) => [seat, place]), [[1, 1], [0, 2], [2, 2], [3, 4]]);
  assert.deepEqual(places([57]), [{ seat: 0, score: 57, place: 1 }]);
});

test("only the six lines below explain themselves, and nothing that has been filled glows", () => {
  const { sheetRows, scoreBoard } = load("yacht-board.ts"), view = { dice: [6, 6, 6, 6, 6], held: [], rolled: 3, rollsLeft: 0, round: 1, rounds: 12, categories, cards: [{ yacht: 50, ones: 0 }], bonus: [35], preview: {} };
  const rows = sheetRows({ view, scores: [85], seats: [0], names: ["a"], active: 0, offers: { choice: 30 }, t: (text) => text, pick: (id) => id in view.cards[0] ? undefined : id });
  assert.deepEqual(rows.flatMap(({ about }) => about ?? []), categories.slice(6));
  assert.deepEqual(rows.flatMap(({ id, cells }) => cells[0].mark ? [[id, cells[0].mark]] : []), [["ones", "zero"]]);
  assert.ok(scoreBoard(rows, { seats: [0], active: 0, t: (text) => text }).filter(({ pick }) => pick).every(({ plain }) => plain));
});

test("every show an administrator can play begins with one throw of exactly its dice", () => {
  const { effects } = load("yacht-effects.ts", { "effects/effect": { tableReel: (type, cast, view, start) => {
    let game = { ...start, view }; const shots = [{ game }], then = (wait, { view: changed, ...more }) => { game = { ...game, ...more, view: { ...game.view, ...changed } }; shots.push({ wait, game }); return reel; }, reel = { shots, then, end: (winners, result, change) => then(0, change) };
    return reel;
  } }, "yacht/yacht-show": { beatsOf } });
  const shown = effects.map(({ shots }) => shots({})).filter((shots) => shots.at(-1).game.log);
  assert.equal(shown.length, 20);
  for (const [start, thrown, scored] of shown) {
    assert.deepEqual([start.game.view.rolled, start.game.view.dice.length, start.game.log], [0, 0, undefined]);
    assert.deepEqual([thrown.game.view.rolled, thrown.game.view.dice, thrown.game.log], [1, scored.game.log[0].dice, undefined]);
    assert.ok(thrown.wait > 2700);
  }
});
