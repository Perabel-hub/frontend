import { Suspense } from "react";
import { AuthGuard } from "@/features/auth/auth-guard";
import { ActivityMotion } from "@/features/perabel/shared/activity-motion";
import type { ReactNode } from "react";
import { GameProvider } from "@/features/perabel/shared/room-provider";
import "@/components/layout/main-layout.css";
import "@/features/perabel/styles/perabel.css";
import "@/features/perabel/room/room-arena.css";
import "@/features/perabel/styles/game-theme.css";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<main role="status">로그인 상태 확인 중...</main>}>
    <AuthGuard><GameProvider>
      <div className="main-shell">
        <ActivityMotion>{children}</ActivityMotion>
      </div>
    </GameProvider></AuthGuard>
    </Suspense>
  );
}
