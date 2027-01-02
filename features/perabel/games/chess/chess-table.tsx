"use client";
import dynamic from "next/dynamic";
import type { Chess3DProps } from "@/features/perabel/games/chess/chess-3d";
import { TableView } from "@/features/perabel/games/table/table-view";
import type { View3D } from "@/features/perabel/shared/use-view-3d";

export const loadChess3D = () => import("@/features/perabel/games/chess/chess-3d");
/** The 3D engine is not part of the page; a waiting room fetches it ahead. */
const Chess3D = dynamic(
  () => loadChess3D().then((module) => module.Chess3D),
  { ssr: false, loading: () => <span className="sr-only" role="status" /> },
);

/** The board with half a square of margin all round. */
export function ChessTable({ view3d, scene }: { view3d: View3D; scene: Chess3DProps }) {
  return <TableView view3d={view3d} game="chess" across={9} down={9} Table={Chess3D} scene={scene} />;
}
