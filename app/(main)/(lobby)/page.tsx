import type { Metadata } from "next";
import { PerabelLobby } from "@/features/perabel/lobby/perabel-lobby";
export const metadata: Metadata = {
  title: "Perabel 페라벨 | 친구와 함께하는 온라인 보드게임",
  description: "페라벨(Perabel)에서 설치 없이 오목, 바둑, 장기, 체스부터 카드와 주사위 게임까지 즐겨보세요. 방을 만들어 친구를 초대하거나, 진행 중인 대국을 실시간으로 관전할 수 있어요.",
};
export default function HomePage() {
  return <PerabelLobby />;
}
