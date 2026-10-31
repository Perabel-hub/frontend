import type { Metadata } from "next";
import { PerabelLobby } from "@/features/perabel/perabel-lobby";
export const metadata: Metadata = {
  title: "Perabel · 방 찾기",
  description: "방을 찾고 친구들과 그림 맞히기와 오목을 즐겨보세요.",
};
export default function HomePage() {
  return <PerabelLobby />;
}
