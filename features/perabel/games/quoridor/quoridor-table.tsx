"use client";
import dynamic from "next/dynamic";
import type { Quoridor3DProps } from "@/features/perabel/games/quoridor/quoridor-3d";
import { ACROSS, DEEP } from "@/features/perabel/games/quoridor/scene/quoridor-layout";
import { TableView } from "@/features/perabel/games/table/table-view";
import type { View3D } from "@/features/perabel/shared/use-view-3d";

export const loadQuoridor3D = () => import("@/features/perabel/games/quoridor/quoridor-3d");
/** The 3D engine is not part of the page; a waiting room fetches it ahead. */
const Quoridor3D = dynamic(
  () => loadQuoridor3D().then((module) => module.Quoridor3D),
  { ssr: false, loading: () => <span className="sr-only" role="status" /> },
);
export function QuoridorTable({ view3d, scene }: { view3d: View3D; scene: Quoridor3DProps }) {
  return <TableView view3d={view3d} game="quoridor" across={ACROSS} down={DEEP} Table={Quoridor3D} scene={scene} />;
}
