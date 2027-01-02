import { stock } from "@/features/perabel/games/mahjong/cinematic/core/assets";
import type { GreatHand } from "@/features/perabel/games/mahjong/cinematic/core/film";
import { filmOf } from "@/features/perabel/games/mahjong/cinematic/scenes";
import { loadModel, type Model, type Shapes } from "@/features/perabel/games/mahjong/effects/engine/beasts";
import type { MakeAct } from "@/features/perabel/games/mahjong/effects/engine/cinema";
import { makeSheet, type SheetPlan } from "@/features/perabel/games/mahjong/effects/wins/sheet";

/** What the large picture shows. `late` tells how many seconds of it are already over. */
export type Scene = { id: string; late?: number } & ({ kind: "yakuman"; hand: GreatHand; /** How fast it runs, the seconds left out at its beginning, and how long the whole of it is. */ rate: number; skip: number; long: number } | { kind: "sheet"; plan: SheetPlan });
const TIERS: Record<string, Model[]> = { 하네만: ["phoenix"], 배만: ["dragon", "claw"] };
const modelsOf = (scene: Pick<Extract<Scene, { kind: "sheet" }>, "kind" | "plan">): Model[] => [...new Set([...TIERS[scene.plan.tier] ?? [], ...(scene.plan.yaku.some(({ name }) => name === "ittsu") ? ["dragon", "claw"] as const : [])])];
const shapesOf = async (models: Model[] = []) => Object.fromEntries(await Promise.all(models.map(async (name) => [name, await loadModel(name)]))) as Shapes;
/** Fetches what a scene needs and returns how to begin it. A creature that cannot be fetched is left out of a sheet. */
export async function prepare(scene: Scene): Promise<MakeAct> {
  if (scene.kind === "sheet") { const shapes = await shapesOf(modelsOf(scene)).catch(() => ({})); return (cine) => makeSheet(cine, scene.plan, shapes); }
  const { hand, rate, skip, long } = scene, film = filmOf(hand.names), things = await stock(film.shapes);
  return (cine) => { const act = film.make(cine, hand, things); return { ...act, length: (long - skip) / rate, draw: (t) => act.draw(skip + t * rate) }; };
}
