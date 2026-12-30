"use client";
import type { ReactNode } from "react";
import { Board3D } from "@/features/perabel/games/board/lazy-board-3d";
import type { Board3DProps } from "@/features/perabel/games/board/board-3d";
import { TableView } from "@/features/perabel/games/table/table-view";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/board/board-game.css";

type Props = {
  view3d: View3D;
  scene: Board3DProps;
  /** The flat board. */
  children: ReactNode;
};

/** A board with half a cell of margin all round, flat or in 3D. */
export function BoardView({ view3d, scene, children }: Props) {
  return (
    <TableView view3d={view3d} game={scene.game} across={scene.width + 1} down={scene.height + 1} Table={Board3D} scene={scene} loading={!!scene.desk}>
      {children}
    </TableView>
  );
}
