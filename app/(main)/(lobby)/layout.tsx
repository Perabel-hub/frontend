import type { ReactNode } from "react";
import { LobbyShell } from "@/features/perabel/lobby/lobby-shell";

export default function LobbyLayout({ children }: { children: ReactNode }) {
  return <LobbyShell>{children}</LobbyShell>;
}
