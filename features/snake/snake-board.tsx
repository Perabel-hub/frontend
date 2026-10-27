import { type GameState } from "./snake-engine";

type BoardState = Pick<GameState, "snake" | "foods" | "settings" | "direction" | "score">;

export function SnakeBoard({ game }: { game: BoardState }) {
  const head = game.snake[0];
  const angle = { right: 0, down: 90, left: 180, up: 270 }[game.direction];

  return (
    <svg viewBox={`0 0 ${game.settings.boardSize * 20} ${game.settings.boardSize * 20}`} role="img" aria-label={`뱀 길이 ${game.snake.length}, 점수 ${game.score}`}>
      <defs>
        <pattern id="snake-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#d5dfe4" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width={game.settings.boardSize * 20} height={game.settings.boardSize * 20} fill="url(#snake-grid)" />
      {game.foods.map((food) => (
        <g key={`${food.x}-${food.y}`} transform={`translate(${food.x * 20 + 10} ${food.y * 20 + 10})`}>
          <circle r="6.5" fill="#ec8861" />
          <path d="M 0 -6 Q 0 -12 5 -10" fill="none" stroke="#5f8f79" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      {game.snake.map((point, index) => (
        <rect
          key={`${point.x}-${point.y}`}
          x={point.x * 20 + 1}
          y={point.y * 20 + 1}
          width="18"
          height="18"
          rx="5"
          fill={index === 0 ? "#3659c6" : "#4b70e2"}
          opacity={index === 0 ? 1 : Math.max(0.5, 1 - index * 0.008)}
        />
      ))}
      <g transform={`translate(${head.x * 20 + 10} ${head.y * 20 + 10}) rotate(${angle})`} fill="white">
        <circle cx="4" cy="-4" r="2" />
        <circle cx="4" cy="4" r="2" />
      </g>
    </svg>
  );
}
