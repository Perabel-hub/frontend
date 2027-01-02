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
  blocks: "plastic" | "jelly" | "lacquer" | "crystal" | "pixel" | "mallow" | "pearl" | "ice";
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
    mirror: .5, exposure: 1.08, bloom: .3, polar: -.02, far: 420, blocks: "plastic", over: 5.9, under: 3.2,
    grade: { shadows: 0xeef0ff, lights: 0xfffaf6, contrast: .16, saturation: 1.08, vignette: .34 }, beams: { strength: .024, rays: 0 },
    drift: { look: "dust", count: 90, color: 0x9fc4ff, size: .2, strength: .5 },
  },
  sea: {
    well: ["#0f6a94", "#084a70", "#053350"], pane: { clear: .26, ground: "#07405ce0", ink: "#fff3cf" }, lamp: { color: 0xfff3dc, intensity: 900, size: .7 },
    mirror: .45, exposure: .95, bloom: .1, polar: -.07, far: 1600, blocks: "jelly", over: 3, under: 3.6,
    grade: { shadows: 0xf2faff, lights: 0xfffcf4, contrast: .22, saturation: 1.18, vignette: .16 }, beams: { strength: .0016, rays: 0 },
    drift: { look: "dust", count: 60, color: 0xfff2d0, size: .16, strength: .4 },
  },
  dojo: {
    well: ["#33202a", "#1d1119", "#120a10"], pane: { clear: .38, ground: "#1c0f12e6", ink: "#ffd98c" }, lamp: { color: 0xffe6c4, intensity: 1250, size: 1.8 },
    mirror: .5, exposure: 1.05, bloom: .16, polar: -.06, far: 1500, blocks: "lacquer", over: 3, under: 3.9,
    grade: { shadows: 0xfff0ea, lights: 0xfff8ec, contrast: .2, saturation: 1.06, vignette: .36 }, beams: { strength: .0012, rays: 0 },
    drift: { look: "petal", count: 46, color: 0xe2572e, size: .42, strength: .95 },
  },
  space: {
    well: ["#16285c", "#0a1434", "#050a1c"], pane: { clear: .3, ground: "#07102ae6", ink: "#9feaff" }, lamp: { color: 0xf4f7ff, intensity: 1350, size: .8 },
    mirror: .7, exposure: 1.05, bloom: .3, polar: -.04, far: 1600, blocks: "crystal", over: 3.6, under: 2.2,
    grade: { shadows: 0xe8efff, lights: 0xf8fbff, contrast: .24, saturation: 1.1, vignette: .3 }, beams: { strength: .0016, rays: 0 },
    drift: { look: "twinkle", count: 90, color: 0xbfe4ff, size: .5, strength: .9 },
  },
  retro: {
    well: ["#3f5226", "#2c3c1a", "#1c2810"], pane: { clear: 0, ground: "#26321c", ink: "#d6f08e" }, lamp: { color: 0xffe2b8, intensity: 1250, size: 1.3 },
    mirror: .5, exposure: 1.04, bloom: .26, polar: -.05, far: 500, blocks: "pixel", over: 3.2, under: 6,
    grade: { shadows: 0xf2ecff, lights: 0xfff5e4, contrast: .18, saturation: 1.06, vignette: .3 }, beams: { strength: .0022, rays: 0 },
    drift: { look: "pixel", count: 44, color: 0xffd23f, size: .15, strength: .6 },
  },
  cafe: {
    well: ["#6b4630", "#4a2e1f", "#362016"], pane: { clear: .2, ground: "#3b2417e6", ink: "#ffe6bd" }, lamp: { color: 0xffeccd, intensity: 1150, size: 1.6 },
    mirror: .5, exposure: 1.02, bloom: .16, polar: -.07, far: 700, blocks: "mallow", over: 5.2, under: 3,
    grade: { shadows: 0xfff4ea, lights: 0xfffaf0, contrast: .16, saturation: 1.06, vignette: .2 }, beams: { strength: .0024, rays: 0 },
    drift: { look: "dust", count: 80, color: 0xffe9bd, size: .14, strength: .5 },
  },
  deep: {
    well: ["#0c5f7c", "#073e5c", "#04263f"], pane: { clear: .28, ground: "#04283fe6", ink: "#bdfff2" }, lamp: { color: 0xc8fbff, intensity: 1200, size: 1 },
    mirror: .55, exposure: 1.05, bloom: .24, polar: -.04, far: 700, blocks: "pearl", over: 3.7, under: 3,
    grade: { shadows: 0xdff6ff, lights: 0xf2fffb, contrast: .2, saturation: 1.12, vignette: .34 }, beams: { strength: .0042, rays: 0 },
    drift: { look: "bubble", count: 70, color: 0xd8fff8, size: .5, strength: .7 },
  },
  lodge: {
    well: ["#2d3f5c", "#1c2a42", "#111b2e"], pane: { clear: .24, ground: "#17233ae6", ink: "#fff0cf" }, lamp: { color: 0xffe0b4, intensity: 1150, size: 1.5 },
    mirror: .5, exposure: 1.05, bloom: .26, polar: -.06, far: 700, blocks: "ice", over: 4.5, under: 3,
    grade: { shadows: 0xeef0ff, lights: 0xfff4e2, contrast: .2, saturation: 1.08, vignette: .32 }, beams: { strength: .0016, rays: 0 },
    drift: { look: "spark", count: 26, color: 0xffa050, size: .16, strength: .7 },
  },
};
