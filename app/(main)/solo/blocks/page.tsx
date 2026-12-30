import type { Metadata } from "next";
import { BlockGame } from "@/features/perabel/solo/blocks/block-game";
export const metadata: Metadata = {
  title: "Perabel | 블록 쌓기",
  description: "떨어지는 나무 블록으로 줄을 채워 보세요.",
};
export default function BlocksPage() {
  return <BlockGame />;
}
