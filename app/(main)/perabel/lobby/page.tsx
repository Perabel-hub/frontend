import type { Metadata } from "next";
import { PerabelLobby } from "@/features/perabel/perabel-lobby";

export const metadata: Metadata = { title: "Perabel · 게임 로비", description: "함께할 플레이어를 만나고 Perabel을 시작하세요." };

export default function PerabelPage() {
  return <PerabelLobby />;
}
