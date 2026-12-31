import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

/** Colours of the machine, so that it belongs to the place it stands in. */
export type Skin = {
  shell: number; dark: number;
  /** The two strips of light, left and right. */
  lights: [number, number];
  /** Printed art: the ground from corner to corner, and the shapes on it. */
  art: [string, string, string]; shapes: readonly string[];
  /** The back of the board, from the middle to the edge. */
  well: [string, string, string]; glow: number;
  hollow: number;
  lamp: { color: number; intensity: number };
  /** How strongly the place is mirrored in the machine. */
  mirror: number;
  exposure: number;
  /** How far bright things shine beyond their edges. */
  bloom: number;
  /** How far the player looks from above, against the slope of the screen. */
  polar: number;
  far: number;
  /** Rows are washed away by a wave instead of bursting. */
  wet: boolean;
};
export const skins: Record<Theme, Skin> = {
  arcade: {
    shell: 0x15142e, dark: 0x070817, lights: [0x22c8ff, 0xff3fa8],
    art: ["#1c1560", "#2d1470", "#0b2f69"], shapes: ["#35e6ff", "#ff4fb4", "#ffd23f", "#8d6bff", "#4dffa6"],
    well: ["#1b2c62", "#0d1437", "#0a0820"], glow: 0x0b1a48, hollow: 0x0c1236,
    lamp: { color: 0xfff0e2, intensity: 1500 }, mirror: .5, exposure: 1.08, bloom: .3, polar: -.02, far: 420, wet: false,
  },
  sea: {
    shell: 0xb5d9e6, dark: 0x0b3a52, lights: [0x35dcff, 0xff9d5c],
    art: ["#0fa3c4", "#12bfc9", "#0a6fae"], shapes: ["#ffffff", "#8df0f5", "#ffe08a", "#ff9f7a", "#5fd6ee"],
    well: ["#0f5d86", "#083a5e", "#04243f"], glow: 0x0a4b70, hollow: 0x07324f,
    lamp: { color: 0xfff3dc, intensity: 900 }, mirror: .3, exposure: .95, bloom: .1, polar: -.075, far: 1600, wet: true,
  },
};
