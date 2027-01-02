"use client";
import dynamic from "next/dynamic";
import { ACROSS, DEEP } from "@/features/perabel/games/yutnori/yut-config";
import type { Yut3DProps } from "@/features/perabel/games/yutnori/yut-3d";
import { TableView } from "@/features/perabel/games/table/table-view";
import type { View3D } from "@/features/perabel/shared/use-view-3d";

export const loadYut3D = () => import("@/features/perabel/games/yutnori/yut-3d");
/** The 3D engine is not part of the page; a waiting room fetches it ahead. */
const Yut3D = dynamic(() => loadYut3D().then((module) => module.Yut3D), { ssr: false, loading: () => <span className="sr-only" role="status" /> });
export function YutTable({ view3d, scene }: { view3d: View3D; scene: Yut3DProps }) {
  return <TableView view3d={view3d} game="yutnori" across={ACROSS} down={DEEP} Table={Yut3D} scene={scene} />;
}
