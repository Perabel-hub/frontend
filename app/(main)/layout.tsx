import type { ReactNode } from "react";
import { GameProvider } from "@/features/perabel/room-provider";
import "@/components/layout/main-layout.css";
import "@/features/perabel/perabel.css";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <GameProvider>
      <div className="main-shell">{children}</div>
    </GameProvider>
  );
}
