"use client";
import { useCallback } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Art } from "@/features/perabel/games/table-game/paint";
import { buildThings } from "@/features/perabel/games/table-game/scene/things-scene";
import type { Burst, TableShape, Thing } from "@/features/perabel/games/table-game/things";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { Table3D } from "@/features/perabel/games/table/table-3d";
import type { Live3D } from "@/features/perabel/games/table/table-view";

export type Things3DProps = TableShape & { art: Art; ground: string; things: Thing[]; bursts?: Burst[]; active: boolean; quiet?: boolean; flipped?: boolean; label: string; desk: Desk; onPick: (index: number) => void };

/** Any game of cards, tiles or dice on the shared 3D table. */
export function Things3D({ art, ground, things, bursts, deep, tilt, over, tray, back, active, quiet, flipped, ...rest }: Things3DProps & Live3D) {
  const t = useTranslation();
  const build = useCallback((stage: Stage) => buildThings(stage, art, ground, { deep, tilt, over, tray, back }), [art, ground, deep, tilt, over, tray, back]);
  return <Table3D {...rest} build={build} state={{ things, bursts, active, quiet, flipped }} active={active} hint={t("방향키로 고르고 Enter로 선택합니다.")}
    describe={(index) => things[index]?.label ?? things[index]?.text?.title ?? ""} />;
}
