"use client";
import { useCallback } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Board3DProps } from "@/features/perabel/games/board/board-3d";
import { buildOthello, type OthelloState } from "@/features/perabel/games/othello/scene/othello-scene";
import type { OthelloSound } from "@/features/perabel/games/othello/sound/othello-sound";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { Table3D } from "@/features/perabel/games/table/table-3d";
import type { Live3D } from "@/features/perabel/games/table/table-view";

export type Othello3DProps = Omit<Board3DProps, "state" | "game" | "flipped"> & { state: OthelloState; sound: OthelloSound };

/** Reversi on the shared 3D table. */
export function Othello3D({ width, height, columns, sound, state, ...rest }: Othello3DProps & Live3D) {
  const t = useTranslation();
  const build = useCallback((stage: Stage) => buildOthello(stage, { width, height, columns }, sound), [width, height, columns, sound]);
  return <Table3D {...rest} build={build} state={state} active={state.canPlace} hint={t("방향키로 위치를 고르고 Enter로 착수합니다.")} />;
}
