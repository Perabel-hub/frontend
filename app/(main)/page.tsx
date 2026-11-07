import type { Metadata } from "next";
import { PerabelLobby } from "@/features/perabel/lobby/perabel-lobby";
export const metadata: Metadata = {
  title: "Perabel · 게임 로비",
  description: "열린 방에 참가해 친구들과 개인 카드 2장으로 시작하는 7홀덤을 즐겨보세요.",
};
export default function HomePage() {
  return <PerabelLobby />;
}
