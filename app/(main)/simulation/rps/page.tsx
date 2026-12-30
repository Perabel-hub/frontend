import type { Metadata } from "next";
import { RpsSimulation } from "@/features/perabel/simulation/rps/rps-simulation";
export const metadata: Metadata = {
  title: "Perabel | 가위바위보 생존",
  description: "가위, 바위, 보 중 누가 살아남는지 지켜보세요.",
};
export default function RpsPage() {
  return <RpsSimulation />;
}
