"use client";
import { useCallback } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { buildBoard } from "@/features/perabel/games/board/scene/board-scene";
import type { SceneGame, SceneState } from "@/features/perabel/games/board/scene/scene-state";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { Table3D } from "@/features/perabel/games/table/table-3d";
import type { Live3D } from "@/features/perabel/games/table/table-view";

export type Board3DProps = {
  game: SceneGame;
  width: number;
  height: number;
  flipped?: boolean;
  columns: string;
  label: string;
  state: SceneState;
  /** Names a place and what stands on it for a screen reader. */
  describe: (i: number) => string;
  keyboard?: boolean;
  /** What lies on the table beside the board. */
  desk?: Desk;
  onPick: (i: number) => void;
};

/** The five board games on the shared 3D table. */
export function Board3D({ game, width, height, flipped = false, columns, state, ...rest }: Board3DProps & Live3D) {
  const t = useTranslation();
  const build = useCallback((stage: Stage) => buildBoard(stage, { game, width, height, flipped, columns }), [game, width, height, flipped, columns]);
  return <Table3D {...rest} build={build} state={state} active={state.canPlace} hint={t("방향키로 위치를 고르고 Enter로 착수합니다.")} />;
}
