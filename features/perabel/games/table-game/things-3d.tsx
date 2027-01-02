"use client";
import { useCallback, useSyncExternalStore } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Art } from "@/features/perabel/games/table-game/paint";
import { buildThings } from "@/features/perabel/games/table-game/scene/things-scene";
import type { Burst, Cloth, Dial, TableShape, Thing } from "@/features/perabel/games/table-game/things";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { About } from "@/features/perabel/games/table/stage/input";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { Table3D } from "@/features/perabel/games/table/table-3d";
import type { Live3D } from "@/features/perabel/games/table/table-view";

export type Things3DProps = TableShape & { art: Art; ground: string; cloth?: Cloth; things: Thing[]; bursts?: Burst[]; /** What the shows of the game have to know. */ cue?: unknown; dial?: Dial; active: boolean; quiet?: boolean; label: string; desk: Desk; onPick: (index: number) => void; onAbout?: (about: About | null) => void };

const hush = () => {};
/** Any game of cards, tiles or dice on the shared 3D table. */
export function Things3D({ art, ground, cloth, things, bursts, dial, deep, tilt, over, tray, page, stacked, theatre, hushed, cue, active, quiet, desk, ...rest }: Things3DProps & Live3D) {
  const t = useTranslation();
  const build = useCallback((stage: Stage) => buildThings(stage, art, ground, { deep, tilt, over, tray, page, stacked, theatre }), [art, ground, deep, tilt, over, tray, page, stacked, theatre]);
  // Only a table with its own clock follows the seconds.
  const turn = useSyncExternalStore(desk.subscribe, () => dial ? desk.get().turn : null, () => null);
  return <Table3D {...rest} sound={hushed ? hush : undefined} desk={desk} build={build} state={{ things, cloth, bursts, cue, dial: dial && turn ? { ...dial, turn } : undefined, active, quiet }} active={active} hint={t("방향키로 고르고 Enter로 선택합니다.")}
    describe={(index) => things[index]?.label ?? things[index]?.text?.title ?? ""} />;
}
