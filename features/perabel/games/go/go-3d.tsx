"use client";
import { useCallback } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Board3DProps } from "@/features/perabel/games/board/board-3d";
import { buildGo, type GoState } from "@/features/perabel/games/go/scene/go-scene";
import type { GoSound } from "@/features/perabel/games/go/sound/go-sound";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { Table3D } from "@/features/perabel/games/table/table-3d";
import type { Live3D } from "@/features/perabel/games/table/table-view";

export type Go3DProps = Omit<Board3DProps, "state" | "game" | "flipped"> & { state: GoState; sound: GoSound };

/** Go on the shared 3D table. */
export function Go3D({ width, height, columns, sound, desk, state, ...rest }: Go3DProps & Live3D) {
  const t = useTranslation(), pass = t("패스");
  const build = useCallback((stage: Stage) => buildGo(stage, { width, height, columns, pass }, sound, desk.shine), [width, height, columns, pass, sound, desk]);
  return <Table3D {...rest} desk={desk} build={build} state={state} active={state.canPlace} hint={t("방향키로 위치를 고르고 Enter로 착수합니다.")} />;
}
