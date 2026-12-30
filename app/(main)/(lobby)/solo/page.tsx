import type { Metadata } from "next";
import { PlayList } from "@/features/perabel/lobby/play-list";
export const metadata: Metadata = {
  title: "Perabel | 혼자하기",
  description: "혼자서 가볍게 즐기는 게임을 골라 보세요.",
};
export default function SoloPage() {
  return <PlayList menu="solo" />;
}
