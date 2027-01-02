import { Suspense } from "react";
import { AddressLanguage } from "@/features/i18n/language-provider";
import { AuthLoading } from "@/features/auth/auth-loading";
import { AuthGuard } from "@/features/auth/auth-guard";
import { ActivityMotion } from "@/features/perabel/shared/activity-motion";
import type { ReactNode } from "react";
import { GameProvider } from "@/features/perabel/shared/room-provider";
import { NicknameSetup } from "@/features/auth/nickname-setup";
import "@/components/layout/main-layout.css";
import "@/features/perabel/styles/perabel.css";
import "@/features/perabel/room/room-arena.css";
import "@/features/perabel/styles/game-theme.css";
import "@/features/perabel/styles/table-theme.css";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AuthLoading />}>
      <AddressLanguage><AuthGuard>
        <NicknameSetup />
        <GameProvider>
          <div className="main-shell">
            <ActivityMotion>{children}</ActivityMotion>
          </div>
        </GameProvider>
      </AuthGuard></AddressLanguage>
    </Suspense>
  );
}
