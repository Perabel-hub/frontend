import type { Metadata } from "next";
import { PlayList } from "@/features/perabel/lobby/play-list";
export const metadata: Metadata = {
  title: "Perabel | 시뮬레이션",
  description: "저절로 움직이는 작은 세상을 지켜보세요.",
};
export default function SimulationPage() {
  return <PlayList menu="simulation" />;
}
