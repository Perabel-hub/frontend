export const BOARD_SIZE = 20;
export type Point = { x: number; y: number };
export type Direction = "up" | "right" | "down" | "left";
export type GameSettings = { boardSize: number; tickMs: number; foodCount: number };
export const DEFAULT_SETTINGS: GameSettings = { boardSize: BOARD_SIZE, tickMs: 180, foodCount: 1 };
export type GameState = {
  settings: GameSettings;
  snake: Point[];
  foods: Point[];
  direction: Direction;
  queuedDirection: Direction | null;
  status: "ready" | "running" | "over" | "won";
  score: number;
  best: number;
  elapsedMs: number;
  ticks: number;
};
export type GameAction =
  | { type: "start"; random?: number }
  | { type: "configure"; settings: GameSettings; random?: number }
  | { type: "turn"; direction: Direction }
  | { type: "tick"; random: number; elapsedMs?: number };

const vectors: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const clamp = (value: number, min: number, max: number, fallback: number) => (Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback);

export function normalizeSettings(settings: GameSettings): GameSettings {
  return {
    boardSize: clamp(settings.boardSize, 8, 40, DEFAULT_SETTINGS.boardSize),
    tickMs: clamp(settings.tickMs, 50, 500, DEFAULT_SETTINGS.tickMs),
    foodCount: clamp(settings.foodCount, 1, 20, DEFAULT_SETTINGS.foodCount),
  };
}

export function placeFood(occupiedPoints: Point[], random: number, boardSize = BOARD_SIZE): Point | null {
  const occupied = new Set(occupiedPoints.map(({ x, y }) => y * boardSize + x));
  const empty: Point[] = [];
  for (let y = 0; y < boardSize; y++) {
    for (let x = 0; x < boardSize; x++) {
      if (!occupied.has(y * boardSize + x)) {
        empty.push({ x, y });
      }
    }
  }
  if (!empty.length) {
    return null;
  }
  const sample = Number.isFinite(random) ? random : 0;
  return empty[Math.min(empty.length - 1, Math.max(0, Math.floor(sample * empty.length)))];
}

function createRandom(seed: number) {
  let value = Math.floor((Number.isFinite(seed) ? seed : 0) * 4294967296) >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(value ^ (value >>> 15), value | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function fillFoods(snake: Point[], foods: Point[], settings: GameSettings, random: number) {
  const result = [...foods];
  const nextRandom = createRandom(random);
  while (result.length < settings.foodCount) {
    const food = placeFood([...snake, ...result], nextRandom(), settings.boardSize);
    if (!food) break;
    result.push(food);
  }
  return result;
}

export function createGame(best = 0, input: GameSettings = DEFAULT_SETTINGS, random = 0.5): GameState {
  const settings = normalizeSettings(input);
  const x = Math.floor(settings.boardSize / 2) - 2;
  const y = Math.floor(settings.boardSize / 2);
  const snake = [
    { x, y },
    { x: x - 1, y },
    { x: x - 2, y },
  ];
  return {
    settings,
    snake,
    foods: fillFoods(snake, [], settings, random),
    direction: "right",
    queuedDirection: null,
    status: "ready",
    score: 0,
    best,
    elapsedMs: 0,
    ticks: 0,
  };
}

export function getGameSnapshot(state: GameState) {
  return JSON.parse(serializeGameState(state)) as GameState & { schemaVersion: number };
}

export function serializeGameState(state: GameState): string {
  return JSON.stringify({ schemaVersion: 1, ...state });
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  if (action.type === "configure") return createGame(state.best, action.settings, action.random);
  if (action.type === "start") return { ...createGame(state.best, state.settings, action.random), status: "running" };
  if (state.status !== "running") return state;
  if (action.type === "turn") {
    const current = vectors[state.direction];
    const next = vectors[action.direction];
    if (state.queuedDirection || action.direction === state.direction || (current.x + next.x === 0 && current.y + next.y === 0)) return state;
    return { ...state, queuedDirection: action.direction };
  }
  const direction = state.queuedDirection ?? state.direction;
  const vector = vectors[direction];
  const head = { x: state.snake[0].x + vector.x, y: state.snake[0].y + vector.y };
  const eating = state.foods.some((food) => same(head, food));
  // The old tail is free on this tick unless eating keeps it in place.
  const body = eating ? state.snake : state.snake.slice(0, -1);
  const elapsedMs = action.elapsedMs !== undefined && Number.isFinite(action.elapsedMs) ? Math.max(state.elapsedMs, action.elapsedMs) : state.elapsedMs + state.settings.tickMs;
  const timing = { elapsedMs, ticks: state.ticks + 1 };
  if (head.x < 0 || head.x >= state.settings.boardSize || head.y < 0 || head.y >= state.settings.boardSize || body.some((p) => same(p, head))) {
    return { ...state, ...timing, status: "over", queuedDirection: null };
  }
  const snake = [head, ...body];
  const score = state.score + (eating ? 10 : 0);
  const foods = eating
    ? fillFoods(
        snake,
        state.foods.filter((food) => !same(head, food)),
        state.settings,
        action.random,
      )
    : state.foods;
  return { ...state, ...timing, snake, foods, direction, queuedDirection: null, score, best: Math.max(state.best, score), status: snake.length === state.settings.boardSize ** 2 ? "won" : "running" };
}
