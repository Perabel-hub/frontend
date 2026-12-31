import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

/** Light and colours of the place in which the board stands. */
export type Skin = {
  /** The back of the board, from the middle to the edge. */
  well: [string, string, string];
  lamp: { color: number; intensity: number };
  /** How strongly the place is mirrored in lacquer and blocks. */
  mirror: number;
  exposure: number;
  /** How far bright things shine beyond their edges. */
  bloom: number;
  /** How far the player looks from above, against the slope of the board. */
  polar: number;
  far: number;
  /** Blocks of jelly that turn into water, on a frame in the sand instead of a machine. */
  wet: boolean;
};
export const skins: Record<Theme, Skin> = {
  arcade: {
    well: ["#1b2c62", "#0d1437", "#0a0820"], lamp: { color: 0xfff0e2, intensity: 1500 },
    mirror: .5, exposure: 1.08, bloom: .3, polar: -.02, far: 420, wet: false,
  },
  sea: {
    well: ["#0f6a94", "#084a70", "#053350"], lamp: { color: 0xfff3dc, intensity: 900 },
    mirror: .45, exposure: .95, bloom: .1, polar: -.07, far: 1600, wet: true,
  },
};
