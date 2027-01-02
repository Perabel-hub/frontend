"use client";
import { useCallback } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { JanggiState } from "@/features/perabel/games/janggi/janggi-state";
import { buildJanggi } from "@/features/perabel/games/janggi/scene/janggi-scene";
import type { JanggiSound } from "@/features/perabel/games/janggi/sound/janggi-sound";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { Table3D } from "@/features/perabel/games/table/table-3d";
import type { Live3D } from "@/features/perabel/games/table/table-view";

export type Janggi3DProps = {
  flipped: boolean; columns: string; label: string; state: JanggiState;
  /** Names a place and what stands on it for a screen reader. */
  describe: (i: number) => string;
  /** What lies on the table beside the board. */
  desk: Desk;
  sound: JanggiSound;
  onPick: (i: number) => void;
};
/** Janggi on the shared 3D table. */
export function Janggi3D({ flipped, columns, sound, desk, ...rest }: Janggi3DProps & Live3D) {
  const t = useTranslation();
  const build = useCallback((stage: Stage) => buildJanggi(stage, { flipped, columns }, sound, desk.shine), [flipped, columns, sound, desk]);
  return <Table3D {...rest} desk={desk} build={build} active={rest.state.canPlace} hint={t("방향키로 위치를 고르고 Enter로 착수합니다.")} />;
}
