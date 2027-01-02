"use client";
import { useCallback } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Goal, QuoridorState } from "@/features/perabel/games/quoridor/quoridor-state";
import { buildQuoridor } from "@/features/perabel/games/quoridor/scene/quoridor-scene";
import type { QuoridorSound } from "@/features/perabel/games/quoridor/sound/quoridor-sound";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { Table3D } from "@/features/perabel/games/table/table-3d";
import type { Live3D } from "@/features/perabel/games/table/table-view";

export type Quoridor3DProps = {
  size: number;
  /** Which side each seat has to reach, and how many walls each had at the start. Both stay for a whole match. */
  goals: string; starts: string;
  /** The seat that the table is seen from. */
  home: number; label: string; state: QuoridorState;
  describe: (at: number) => string;
  desk: Desk; sound: QuoridorSound; onPick: (at: number) => void;
};
const hush = () => {};
/** Quoridor on the shared 3D table. */
export function Quoridor3D({ size, goals, starts, home, sound, desk, ...rest }: Quoridor3DProps & Live3D) {
  const t = useTranslation();
  const build = useCallback((stage: Stage) => buildQuoridor(stage, { size, goals: goals.split(",") as Goal[], starts: starts.split(",").map(Number), home }, sound), [size, goals, starts, home, sound]);
  return <Table3D {...rest} desk={desk} build={build} sound={hush} active={rest.state.active} hint={t("방향키로 고르고 Enter로 선택합니다.")} />;
}
