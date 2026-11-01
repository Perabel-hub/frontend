import { ActivityMotion } from "@/features/perabel/activity-motion";
import type { ReactNode } from "react";
import { GameProvider } from "@/features/perabel/room-provider";
import "@/components/layout/main-layout.css";
import "@/features/perabel/perabel.css";
import "@/features/perabel/room-arena.css";
import "@/features/perabel/game-theme.css";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <GameProvider>
      <div className="main-shell">
        <ActivityMotion>{children}</ActivityMotion>
      </div>
    </GameProvider>
  );
}
