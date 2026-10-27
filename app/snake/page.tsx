import type { Metadata } from "next";
import { SnakeGame } from "@/components/snake-game";

export const metadata: Metadata = {
  title: "스네이크 | Perabel",
  description: "잠깐의 즐거운 휴식. Perabel에서 스네이크 게임을 즐겨 보세요.",
};

export default function SnakePage() {
  return <SnakeGame />;
}
