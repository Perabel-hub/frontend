import type { Metadata } from "next";
import { PerabelLobby } from "@/features/perabel/lobby/perabel-lobby";
export const metadata: Metadata = {
  title: "Perabel | 방선택",
  description: "친구들과 게임을 즐기거나 진행 중인 대국을 관전해 보세요.",
};
export default function HomePage() {
  return <PerabelLobby />;
}
