"use client";
import dynamic from "next/dynamic";
import type { Othello3DProps } from "@/features/perabel/games/othello/othello-3d";
import { TableView } from "@/features/perabel/games/table/table-view";
import type { View3D } from "@/features/perabel/shared/use-view-3d";

export const loadOthello3D = () => import("@/features/perabel/games/othello/othello-3d");
/** The 3D engine is not part of the page; a waiting room fetches it ahead. */
const Othello3D = dynamic(
  () => loadOthello3D().then((module) => module.Othello3D),
  { ssr: false, loading: () => <span className="sr-only" role="status" /> },
);

/** The board with half a square of margin all round. */
export function OthelloTable({ view3d, scene }: { view3d: View3D; scene: Othello3DProps }) {
  return <TableView view3d={view3d} game="othello" across={scene.width + 1} down={scene.height + 1} Table={Othello3D} scene={scene} />;
}
