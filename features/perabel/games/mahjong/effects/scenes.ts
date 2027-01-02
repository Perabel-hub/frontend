import { loadModel, type Model } from "@/features/perabel/games/mahjong/effects/engine/beasts";
import type { MakeAct } from "@/features/perabel/games/mahjong/effects/engine/cinema";
import { makeSheet, type SheetPlan } from "@/features/perabel/games/mahjong/effects/wins/sheet";
import { YAKUMAN } from "@/features/perabel/games/mahjong/effects/yakuman";
import type { Hand, Shapes } from "@/features/perabel/games/mahjong/effects/yakuman/common";

/** What the large picture shows. `late` tells how many seconds of it are already over. */
export type Scene = { id: string; late?: number } & ({ kind: "yakuman"; name: string; hand: Hand } | { kind: "sheet"; plan: SheetPlan });
const TIERS: Record<string, Model[]> = { 하네만: ["phoenix"], 배만: ["dragon", "claw"] };
const modelsOf = (scene: Pick<Extract<Scene, { kind: "sheet" }>, "kind" | "plan">): Model[] => [...new Set([...TIERS[scene.plan.tier] ?? [], ...(scene.plan.yaku.some(({ name }) => name === "ittsu") ? ["dragon", "claw"] as const : [])])];
const shapesOf = async (models: Model[] = []) => Object.fromEntries(await Promise.all(models.map(async (name) => [name, await loadModel(name)]))) as Shapes;
/** Fetches what a scene needs and returns how to begin it. A creature that cannot be fetched is left out of a sheet. */
export async function prepare(scene: Scene): Promise<MakeAct> {
  if (scene.kind === "sheet") { const shapes = await shapesOf(modelsOf(scene)).catch(() => ({})); return (cine) => makeSheet(cine, scene.plan, shapes); }
  const { models, make } = YAKUMAN[scene.name] ?? YAKUMAN.counted, shapes = await shapesOf(models);
  return (cine) => make(cine, scene.hand, shapes);
}
/** Fetches the creatures of these hands ahead. */
export const warm = (names: string[], tier = "") => { for (const name of names) void shapesOf(YAKUMAN[name]?.models).catch(() => {}); void shapesOf([...TIERS[tier] ?? [], ...(names.includes("ittsu") ? ["dragon", "claw"] as const : [])]).catch(() => {}); };
