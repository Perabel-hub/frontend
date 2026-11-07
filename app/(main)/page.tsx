import type { Metadata } from "next";
import { PerabelLobby } from "@/features/perabel/lobby/perabel-lobby";
export const metadata: Metadata = {
  title: "Perabel · 게임 로비",
  description: "열린 방에 참가해 친구와 그림 맞히기, 오목, 7포커를 즐겨보세요.",
};
export default function HomePage() {
  return <PerabelLobby />;
}
