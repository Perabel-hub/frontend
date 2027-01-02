"use client";
import { useCallback } from "react";
import type { GomokuSound } from "@/features/perabel/games/gomoku/gomoku-sound";
import { buildGomoku, type GomokuState } from "@/features/perabel/games/gomoku/scene/gomoku-scene";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { Table3D } from "@/features/perabel/games/table/table-3d";
import type { Live3D } from "@/features/perabel/games/table/table-view";

export type Gomoku3DProps = {
  size: number;
  columns: string;
  label: string;
  state: GomokuState;
  /** Names a place and what stands on it for a screen reader. */
  describe: (i: number) => string;
  /** What lies on the table beside the board. */
  desk: Desk;
  sound: GomokuSound;
  onPick: (i: number) => void;
};

/** Gomoku on the shared 3D table. */
export function Gomoku3D({ size, columns, sound, desk, ...rest }: Gomoku3DProps & Live3D) {
  const build = useCallback((stage: Stage) => buildGomoku(stage, { size, columns }, sound, desk.shine), [size, columns, sound, desk]);
  // Gomoku stones are placed only by pointer.
  return <Table3D {...rest} desk={desk} build={build} active={rest.state.canPlace} hint="" keyboard={false} />;
}
