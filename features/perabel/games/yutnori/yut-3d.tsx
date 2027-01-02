"use client";
import { useCallback } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { YutState } from "@/features/perabel/games/yutnori/yut-state";
import { buildYut } from "@/features/perabel/games/yutnori/scene/yut-scene";
import type { YutSound } from "@/features/perabel/games/yutnori/sound/yut-sound";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { Table3D } from "@/features/perabel/games/table/table-3d";
import type { Live3D } from "@/features/perabel/games/table/table-view";

export type Yut3DProps = {
  /** How many sides there are, how many pieces each has, and the word on the first corner. */
  count: number; pieces: number; start: string;
  label: string; active: boolean; state: YutState;
  /** Names a place and what stands on it for a screen reader. */
  describe: (at: number) => string;
  desk: Desk; sound: YutSound; onPick: (at: number) => void;
};
/** Yutnori on the shared 3D table. */
export function Yut3D({ count, pieces, start, sound, desk, ...rest }: Yut3DProps & Live3D) {
  const t = useTranslation(), build = useCallback((stage: Stage) => buildYut(stage, { count, pieces, start }, sound, desk.shine), [count, pieces, start, sound, desk]);
  return <Table3D {...rest} desk={desk} build={build} hint={t("방향키로 고르고 Enter로 선택합니다.")} />;
}
