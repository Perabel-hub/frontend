import type { Metadata } from "next";
import { SnakeGame } from "@/features/snake/snake-game";
import { snakeGame } from "@/config/games";

export const metadata: Metadata = {
  title: `${snakeGame.title} | Perabel`,
  description: snakeGame.description,
};

export default function SnakePage() {
  return <SnakeGame />;
}
