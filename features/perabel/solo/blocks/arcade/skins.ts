import type { Air } from "@/features/perabel/games/table/stage/effects/particles";
import type { Beams, Grade } from "@/features/perabel/games/table/stage/effects/post";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

/** Light and colours of the place in which the board stands. */
export type Skin = {
  /** The back of the board, from the middle to the edge. */
  well: [string, string, string];
  /** Panes without a machine around them: how clear they are, the ground under the score, and the colour of their writing. */
  pane: { clear: number; ground: string; ink: string };
  lamp: { color: number; intensity: number; /** The larger the lamp, the softer its shadows. */ size: number };
  /** How strongly the place is mirrored in lacquer and blocks. */
  mirror: number;
  exposure: number;
  /** How far bright things shine beyond their edges. */
  bloom: number;
  /** How far the player looks from above, against the slope of the board. */
  polar: number;
  far: number;
  /** What the blocks are made of, and what becomes of a full row: it bursts, turns into water or is cut in two. */
  blocks: "plastic" | "jelly" | "lacquer";
  /** Room above and below the board on a wide screen, in cells. */
  over: number;
  under: number;
  grade: Grade;
  beams: Beams;
  drift: Air["drift"];
};
export const skins: Record<Theme, Skin> = {
  arcade: {
    well: ["#1b2c62", "#0d1437", "#0a0820"], pane: { clear: 0, ground: "#070a1f", ink: "#ffffff" }, lamp: { color: 0xfff0e2, intensity: 1500, size: 1.6 },
    mirror: .5, exposure: 1.08, bloom: .3, polar: -.02, far: 420, blocks: "plastic", over: 5.7, under: 4.8,
    grade: { shadows: 0xeef0ff, lights: 0xfffaf6, contrast: .16, saturation: 1.08, vignette: .34 }, beams: { strength: .024, rays: 0 },
    drift: { look: "dust", count: 90, color: 0x9fc4ff, size: .2, strength: .5 },
  },
  sea: {
    well: ["#0f6a94", "#084a70", "#053350"], pane: { clear: .26, ground: "#07405ce0", ink: "#fff3cf" }, lamp: { color: 0xfff3dc, intensity: 900, size: .7 },
    mirror: .45, exposure: .95, bloom: .1, polar: -.07, far: 1600, blocks: "jelly", over: 2.6, under: 4.8,
    grade: { shadows: 0xf2faff, lights: 0xfffcf4, contrast: .22, saturation: 1.18, vignette: .16 }, beams: { strength: .0016, rays: 0 },
    drift: { look: "dust", count: 60, color: 0xfff2d0, size: .16, strength: .4 },
  },
  dojo: {
    well: ["#33202a", "#1d1119", "#120a10"], pane: { clear: .38, ground: "#1c0f12e6", ink: "#ffd98c" }, lamp: { color: 0xffe6c4, intensity: 1250, size: 1.8 },
    mirror: .5, exposure: 1.05, bloom: .16, polar: -.06, far: 700, blocks: "lacquer", over: 5.4, under: 4.4,
    grade: { shadows: 0xfff0ea, lights: 0xfff8ec, contrast: .2, saturation: 1.06, vignette: .36 }, beams: { strength: .0018, rays: 0 },
    drift: { look: "petal", count: 46, color: 0xe2572e, size: .42, strength: .95 },
  },
};
