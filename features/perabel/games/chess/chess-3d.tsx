"use client";
import { useCallback } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Board3DProps } from "@/features/perabel/games/board/board-3d";
import { buildChess, type ChessState } from "@/features/perabel/games/chess/scene/chess-scene";
import type { ChessSound } from "@/features/perabel/games/chess/sound/chess-sound";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { Table3D } from "@/features/perabel/games/table/table-3d";
import type { Live3D } from "@/features/perabel/games/table/table-view";

export type Chess3DProps = Omit<Board3DProps, "game" | "width" | "height" | "state"> & { state: ChessState; sound: ChessSound };
/** The board makes its own sounds, so that a landing is heard when it is seen. */
const silent = () => {};

/** Chess on the shared 3D table. */
export function Chess3D({ flipped = false, columns, sound, desk, state, ...rest }: Chess3DProps & Live3D) {
  const t = useTranslation();
  const build = useCallback((stage: Stage) => buildChess(stage, { columns, flipped }, sound, desk.shine), [columns, flipped, sound, desk]);
  return <Table3D {...rest} desk={desk} build={build} state={state} sound={silent} active={state.canPlace} hint={t("방향키로 위치를 고르고 Enter로 착수합니다.")} />;
}
