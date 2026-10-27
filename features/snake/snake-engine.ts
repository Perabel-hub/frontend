export const BOARD_SIZE = 20;
export type Point = { x: number; y: number };
export type Direction = "up" | "right" | "down" | "left";
export type GameState = {
  snake: Point[];
  food: Point | null;
  direction: Direction;
  queuedDirection: Direction | null;
  status: "ready" | "running" | "paused" | "over" | "won";
  score: number;
  best: number;
};
export type GameAction = { type: "start" } | { type: "turn"; direction: Direction } | { type: "tick"; random: number } | { type: "pause" } | { type: "resume" };

const vectors: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

export function createGame(best = 0): GameState {
  return {
    snake: [
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 },
    ],
    food: { x: 13, y: 10 },
    direction: "right",
    queuedDirection: null,
    status: "ready",
    score: 0,
    best,
  };
}

export function placeFood(snake: Point[], random: number): Point | null {
  const occupied = new Set(snake.map(({ x, y }) => y * BOARD_SIZE + x));
  const empty: Point[] = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      if (!occupied.has(y * BOARD_SIZE + x)) empty.push({ x, y });
    }
  }
  if (!empty.length) return null;
  return empty[Math.min(empty.length - 1, Math.max(0, Math.floor(random * empty.length)))];
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  if (action.type === "start") return { ...createGame(state.best), status: "running" };
  if (action.type === "pause") return state.status === "running" ? { ...state, status: "paused" } : state;
  if (action.type === "resume") return state.status === "paused" ? { ...state, status: "running" } : state;
  if (state.status !== "running") return state;
  if (action.type === "turn") {
    // Accept one turn per tick, so quick key presses cannot reverse into the body.
    const current = vectors[state.direction];
    const next = vectors[action.direction];
    if (state.queuedDirection || action.direction === state.direction || (current.x + next.x === 0 && current.y + next.y === 0)) return state;
    return { ...state, queuedDirection: action.direction };
  }
  const direction = state.queuedDirection ?? state.direction;
  const vector = vectors[direction];
  const head = { x: state.snake[0].x + vector.x, y: state.snake[0].y + vector.y };
  const eating = state.food !== null && same(head, state.food);
  // The old tail is free on this tick unless eating keeps it in place.
  const body = eating ? state.snake : state.snake.slice(0, -1);
  if (head.x < 0 || head.x >= BOARD_SIZE || head.y < 0 || head.y >= BOARD_SIZE || body.some((p) => same(p, head))) {
    return { ...state, status: "over", queuedDirection: null };
  }
  const snake = [head, ...body];
  const score = state.score + (eating ? 10 : 0);
  const food = eating ? placeFood(snake, action.random) : state.food;
  return { ...state, snake, food, direction, queuedDirection: null, score, best: Math.max(state.best, score), status: food ? "running" : "won" };
}
