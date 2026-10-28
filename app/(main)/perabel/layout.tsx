import type { ReactNode } from "react";
import { GameProvider } from "@/features/perabel/room-provider";
import "@/features/perabel/perabel.css";

export default function PerabelLayout({ children }: { children: ReactNode }) {
  return <GameProvider>{children}</GameProvider>;
}
