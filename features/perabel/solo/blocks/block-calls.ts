import { LETTERS } from "@/features/perabel/solo/blocks/block-engine";
import type { Impact } from "@/features/perabel/solo/blocks/use-block-game";

const COUNTS = ["", "싱글", "더블", "트리플", "테트리스"];

/** What is called out when a block lands: the name of the technique, and what made it worth more. Null for a usual landing. */
export function callOf({ spin, cleared, chained }: Pick<Impact, "spin" | "cleared" | "chained">, t: (text: string) => string): { name: string; extra: string } | null {
  if (!spin && cleared.length < 4) return null;
  const words = spin ? [`${LETTERS[spin.kind - 1]}${t("스핀")}`, spin.mini ? t("미니") : "", t(COUNTS[cleared.length])] : [`${t("테트리스")}!`];
  return { name: words.filter(Boolean).join(" "), extra: chained ? `${t("연속 기술")} ×1.5` : "" };
}
