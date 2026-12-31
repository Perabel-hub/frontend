/** How much work the 3D picture may be. Kept apart from the 3D engine, because the menu lists the levels before it is downloaded. */
export const qualities = ["low", "medium", "high"] as const;
export type Quality = (typeof qualities)[number];
export const qualityNames: Record<Quality, string> = { low: "낮음", medium: "보통", high: "높음" };
export const isQuality = (value: unknown): value is Quality => qualities.includes(value as Quality);

export type Graphics = {
  /** The most pixels that are shaded for one picture. It shrinks by itself on a slow device. */
  pixels: number;
  /** Width of the shadow picture. */
  shadow: number;
  /** Baked grain, dents and gloss on every surface, and the HDR sky outside. */
  textures: boolean;
  /** Dust, steam, petals and sparks. They keep the picture moving while nobody plays. */
  particles: boolean;
  colorGrade: boolean;
  /** Shadows that are sharp where things touch and wide further away. */
  softShadows: boolean;
  /** Lacquer that mirrors what stands on it. */
  reflections: boolean;
  /** Light that shines a little way into shell, ivory and china. */
  subsurface: boolean;
  /** Light that can be seen in the air. */
  beams: boolean;
  /** Darker corners and fine shadows where things touch, light that is thrown back by what it falls on, patterns in the light of the lamp,
   *  scratches and dust, and a soft shine around what glows. */
  depth: boolean;
  /** What lies behind the game is out of focus, edges are smoothed once more, grain and carving have real depth, glass bends the light and cloth moves. */
  lens: boolean;
};
const low: Graphics = {
  pixels: 2.6e6, shadow: 1024, textures: false, particles: false, colorGrade: false,
  softShadows: false, reflections: false, subsurface: false, beams: false, depth: false, lens: false,
};
const medium: Graphics = { ...low, pixels: 4e6, shadow: 2048, textures: true, particles: true, colorGrade: true, depth: true };
export const graphics: Record<Quality, Graphics> = {
  low, medium,
  high: { ...medium, pixels: 5e6, softShadows: true, reflections: true, subsurface: true, beams: true, lens: true },
};
/** Phones start with the picture that spares their battery. */
export const usualQuality = (small: boolean): Quality => (small ? "low" : "high");
