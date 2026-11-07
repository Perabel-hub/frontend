import { Suspense } from "react";
import { AuthLoading } from "@/features/auth/auth-loading";
import { AuthGuard } from "@/features/auth/auth-guard";
import { ActivityMotion } from "@/features/perabel/shared/activity-motion";
import type { ReactNode } from "react";
import { GameProvider } from "@/features/perabel/shared/room-provider";
import "@/components/layout/main-layout.css";
import "@/features/perabel/styles/perabel.css";
import "@/features/perabel/room/room-arena.css";
import "@/features/perabel/styles/game-theme.css";
import "@/features/perabel/styles/table-theme.css";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AuthLoading />}>
    <AuthGuard><GameProvider>
      <div className="main-shell">
        <ActivityMotion>{children}</ActivityMotion>
      </div>
    </GameProvider></AuthGuard>
    </Suspense>
  );
}
