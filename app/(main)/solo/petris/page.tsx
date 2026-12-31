import type { Metadata } from "next";
import { BlockGame } from "@/features/perabel/solo/blocks/block-game";
export const metadata: Metadata = {
  title: "Perabel | 페트리스",
  description: "내려오는 조각으로 줄을 채워 보세요.",
};
export default function PetrisPage() {
  return <BlockGame />;
}
