import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const root = new URL("../", import.meta.url), cache = new Map();
function load(name) {
  if (!name.startsWith("@/")) return {};
  if (cache.has(name)) return cache.get(name);
  const exports = {}, file = [".ts", ".tsx"].map((end) => new URL(name.slice(2) + end, root)).find((url) => existsSync(url));
  cache.set(name, exports);
  new Function("exports", "require", ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText)(exports, load);
  return exports;
}
const { gomokuEnding, gomokuRows, gomokuTactic, placeTiming, resultAfter, wakeOrder, winningLines, winTiming } = load("@/features/perabel/games/gomoku/gomoku-timing");
const { strikeSamples } = load("@/features/perabel/games/gomoku/gomoku-sound");
const { rounds, STONE_STYLE, STONE_VARIANTS, stoneLoudness, stoneSamples } = load("@/features/perabel/games/gomoku/gomoku-stone");
const { effects } = load("@/features/perabel/games/gomoku/gomoku-effects");
const size = 15, at = (x, y) => y * size + x;
const boardOf = (black, white = []) => { const board = Array(size * size).fill(0); for (const [x, y] of black) board[at(x, y)] = 1; for (const [x, y] of white) board[at(x, y)] = 2; return board; };
const line = (x, y, dx, dy, n = 5) => Array.from({ length: n }, (_, i) => [x + dx * i, y + dy * i]);

test("a won row runs from one end to the other in every direction and at the edges", () => {
  for (const row of [line(0, 0, 1, 0), line(14, 10, 0, 1), line(0, 0, 1, 1), line(0, 14, 1, -1), line(4, 7, 1, 0, 6)]) {
    const cells = row.map(([x, y]) => at(x, y)), last = cells[2];
    assert.deepEqual(winningLines(boardOf(row), size, [last, ...cells.filter((cell) => cell !== last)]), [[...cells].sort((a, b) => a % size - b % size || a - b)]);
  }
});
test("only the verdict of the server shows a win, and one stone may complete two rows", () => {
  const flat = line(5, 7, 1, 0), upright = line(7, 5, 0, 1), board = boardOf([...flat, ...upright]);
  assert.deepEqual(winningLines(board, size, []), []);
  const lines = winningLines(board, size, [at(7, 7), ...upright.map(([x, y]) => at(x, y)).filter((cell) => cell !== at(7, 7))]);
  assert.deepEqual(lines, [upright, flat].map((row) => row.map(([x, y]) => at(x, y))), "the row that the server named comes first");
  // A row which the board does not know is still shown as the server told it.
  assert.deepEqual(winningLines(boardOf([]), size, [5, 1, 2, 3, 4]), [[1, 2, 3, 4, 5]]);
});
test("light runs away from a stone at the end and comes together at one in the middle", () => {
  assert.deepEqual(wakeOrder([1, 2, 3, 4, 5], 1), [0, 0.25, 0.5, 0.75, 1]);
  assert.deepEqual(wakeOrder([1, 2, 3, 4, 5], 5), [1, 0.75, 0.5, 0.25, 0]);
  assert.deepEqual(wakeOrder([1, 2, 3, 4, 5], 3), [0, 0.5, 1, 0.5, 0]);
});
test("the end of a match is told by what the server says", () => {
  const over = (more) => gomokuEnding({ phase: "finished", winnerId: "a", winningCells: [], result: "", ...more });
  assert.equal(gomokuEnding({ phase: "playing", winnerId: null, winningCells: [], result: "" }), null);
  assert.equal(over({ winningCells: [1, 2, 3, 4, 5] }), "five");
  assert.equal(over({ winnerId: null, result: "무승부 · 상호 합의" }), "draw");
  assert.equal(over({ result: "흑 시간 초과 · 백 승리" }), "timeout");
  for (const result of ["흑 포기 · 백 승리", "상대 퇴장으로 기권승"]) assert.equal(over({ result }), "resign");
});
test("the shows keep the lengths that were asked for", () => {
  assert.ok(placeTiming.rest >= 180 && placeTiming.rest <= 260 && placeTiming.dust <= 450 && placeTiming.land < placeTiming.rest);
  assert.ok(winTiming.end >= 1600 && winTiming.end <= 2300 && winTiming.hold >= 40 && winTiming.hold <= 60);
  const order = [winTiming.gather, winTiming.wake, winTiming.link, winTiming.flash, winTiming.fall, winTiming.result, winTiming.end];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(Object.values(resultAfter).every((wait) => wait <= 2000));
});
test("threes, fours and blocks are only found for practice", () => {
  const shown = (black, white, last) => gomokuTactic(boardOf(black, white), size, at(...last));
  assert.equal(shown(line(6, 7, 1, 0, 3), [], [8, 7])?.kind, "three");
  assert.equal(shown(line(6, 7, 1, 0, 3), [[5, 7]], [8, 7]), null);
  assert.equal(shown(line(6, 7, 1, 0, 4), [[5, 7]], [9, 7])?.kind, "four");
  assert.equal(shown([[10, 7]], line(6, 7, 1, 0, 4), [10, 7])?.kind, "block");
  const source = readFileSync(new URL("features/perabel/games/gomoku/gomoku-board.tsx", root), "utf8");
  assert.match(source, /game\.preview\?\.tactics && .*gomokuTactic/);
  for (const effect of effects) {
    const hints = effect.shots({ id: "show-1", now: 0, players: ["me", "show:1"] }).some(({ game }) => game.preview?.tactics);
    assert.equal(hints, effect.group.startsWith("전술"), effect.name);
  }
});
test("practice marks every open three and every four that can still grow, each once", () => {
  const rows = (black, white) => gomokuRows(boardOf(black, white), size).map(({ kind, cells }) => `${kind} ${cells.length}`);
  for (const way of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    assert.deepEqual(rows(line(5, 7, ...way, 3)), ["three 3"]);
    assert.deepEqual(rows([], line(5, 7, ...way, 4)), ["four 4"], "White's rows are marked as well");
  }
  assert.deepEqual(rows(line(6, 7, 1, 0, 3), [[5, 7]]), [], "a three with a closed end");
  assert.deepEqual(rows(line(0, 7, 1, 0, 3)), [], "a three at the edge");
  assert.deepEqual(rows(line(13, 7, 1, 0, 2).concat(line(0, 8, 1, 0, 1))), [], "a row does not go on behind the edge");
  assert.deepEqual(rows(line(0, 7, 1, 0, 4)), ["four 4"]);
  assert.deepEqual(rows(line(6, 7, 1, 0, 4), [[5, 7], [10, 7]]), [], "a four with both ends closed");
  assert.deepEqual(rows([...line(5, 7, 1, 0, 3), ...line(5, 8, 0, 1, 2)]), ["three 3", "three 3"], "two rows share a stone");
});
test("the marks are off at first and never seen by people who play each other", () => {
  const source = (name) => readFileSync(new URL(`features/perabel/games/gomoku/${name}`, root), "utf8");
  assert.match(source("use-gomoku-practice.ts"), /getItem\(key\) === "on"/);
  assert.match(source("gomoku-game.tsx"), /practising = game\.players\.some\(isBot\), practice = useGomokuPractice\(\) && practising/);
  assert.match(source("gomoku-actions.tsx"), /\{practising && <label/);
});
test("every show that was asked for can be played, and a won one really holds its row", () => {
  const names = effects.map(({ name }) => name);
  for (const name of ["대국 시작", "흑 착수", "백 착수", "상대방 착수", "금수 선택", "마지막 착수 표시", "내 턴 시작", "제한시간 임박", "가로 승리", "세로 승리", "좌상단 대각선 승리", "우상단 대각선 승리", "가운데 착수로 완성", "여러 방향 동시 승리", "흑 승리", "백 승리", "무승부", "기권", "시간 초과", "무르기", "다음 대국 준비"]) assert.ok(names.includes(name), name);
  for (const { name, shots } of effects) {
    const end = shots({ id: "show-1", now: 0, players: ["me", "show:1"] }).at(-1).game;
    if (end.phase !== "finished" || end.winningCells.length < 5) { assert.ok(!/승리$|완성/.test(name), name); continue; }
    const stone = end.moves.at(-1).stone;
    assert.equal(end.winningCells[0], end.moves.at(-1).y * size + end.moves.at(-1).x, name);
    assert.ok(end.winningCells.every((cell) => end.board[cell] === stone), name);
    assert.equal(end.winnerId, end.players[stone - 1], name);
    assert.equal(winningLines(end.board, size, end.winningCells).length, name === "여러 방향 동시 승리" ? 2 : 1, name);
  }
});
test("the contacts of the other sounds are all different, and each colour has its own voice", () => {
  const rate = 24_000, seen = new Set();
  /** How often the wave crosses zero: a brighter sound does so more often. */
  const bright = (wave) => { let n = 0; for (let i = 1; i < rate * 0.03; i++) if (wave[i] > 0 !== wave[i - 1] > 0) n++; return n; };
  const voice = { b: 0, w: 0 };
  for (const code of ["b", "w"]) for (let n = 0; n < 6; n++) for (const part of ["stone", "wood"]) {
    const wave = strikeSamples(rate, code, part, n);
    assert.ok(wave.length / rate >= 0.15 && wave.length / rate <= 0.35);
    assert.ok(wave.every((value) => Math.abs(value) <= 0.91) && Math.abs(wave.at(-1)) < 0.01);
    seen.add(wave.slice(0, 400).join());
    if (part === "stone") voice[code] += bright(wave);
  }
  assert.equal(seen.size, 24);
  assert.ok(voice.w > voice.b * 1.1, `white ${voice.w}, black ${voice.b}`);
});
test("a placed stone is a short clear tap without a drum under it", () => {
  const rate = 48_000, abs = (wave) => wave.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
  /** How much of the sound lies between two pitches. */
  const share = (wave, from, to) => { let sum = 0; for (let hz = from; hz < to; hz += 25) { let a = 0, b = 0; wave.forEach((value, i) => { const w = Math.PI * 2 * hz / rate * i; a += value * Math.cos(w); b += value * Math.sin(w); }); sum += a * a + b * b; } return sum; };
  assert.equal(STONE_STYLE, "soft");
  assert.ok(STONE_VARIANTS >= 5 && STONE_VARIANTS <= 8);
  const loud = [];
  for (const code of ["b", "w"]) {
    const waves = Array.from({ length: STONE_VARIANTS }, (_, n) => stoneSamples(rate, code, n));
    assert.equal(new Set(waves.map((wave) => wave.slice(0, 900).join())).size, STONE_VARIANTS);
    for (const wave of waves) {
      assert.ok(abs(wave) < 0.98);
      assert.ok(abs(wave.subarray(rate * 0.075)) < abs(wave) * 0.01, "nothing is left after 75 ms");
      loud.push(stoneLoudness(wave, rate));
    }
    const low = share(waves[0], 50, 400), all = share(waves[0], 50, 12_000);
    assert.ok(low / all < 0.01, `${code}: ${low / all} lies under 400 Hz`);
  }
  assert.ok(Math.max(...loud) / Math.min(...loud) < 1.01, "black and white seem just as loud");
});
test("the variants are heard in turn and never twice in a row", () => {
  const next = rounds(STONE_VARIANTS), heard = Array.from({ length: STONE_VARIANTS * 10 }, next);
  assert.ok(heard.every((now, i) => now !== heard[i - 1]));
  for (let n = 0; n < STONE_VARIANTS; n++) assert.equal(heard.filter((now) => now === n).length, 10);
});
