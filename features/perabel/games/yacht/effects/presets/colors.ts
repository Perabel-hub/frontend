/** The colours of each line: the one it is known by, a deeper one for shadows and trails, and a pale one for the heart of its light. */
export type Palette = { main: string; deep: string; pale: string };
export const PALETTES: Record<string, Palette> = {
  ones: { main: "#cfe6ff", deep: "#7fa6d8", pale: "#ffffff" },
  twos: { main: "#4db4ff", deep: "#1a5fd0", pale: "#d9f1ff" },
  threes: { main: "#58f0c0", deep: "#12a582", pale: "#dcfff3" },
  fours: { main: "#25d07c", deep: "#067a4c", pale: "#c9ffe2" },
  fives: { main: "#a874ff", deep: "#5b2bd6", pale: "#f6e4ff" },
  sixes: { main: "#ffa02e", deep: "#c4540a", pale: "#fff0c4" },
  choice: { main: "#c9d2e2", deep: "#7c8aa6", pale: "#ffffff" },
  fourKind: { main: "#ff5a1f", deep: "#b3140a", pale: "#ffe3b0" },
  fullHouse: { main: "#a061ff", deep: "#4a2bd0", pale: "#f4e6ff" },
  smallStraight: { main: "#22d3ff", deep: "#0a63d8", pale: "#eaffff" },
  largeStraight: { main: "#9fb4ff", deep: "#5a48d8", pale: "#ffffff" },
  yacht: { main: "#ffcf6a", deep: "#b8740f", pale: "#fff6dc" },
  bonus: { main: "#ffb83a", deep: "#a85f08", pale: "#fff1c9" },
  zero: { main: "#9a9ca4", deep: "#4b4d55", pale: "#d8d9de" },
};
export const paletteOf = (category: string) => PALETTES[category] ?? PALETTES.choice;
/** The three and the two of a full house. */
export const THREE_BLUE = "#3c8cff", PAIR_PINK = "#ff5fa8";
/** What the light of a large straight runs through. They are the colours of glass, not of paint. */
export const PRISM = ["#4d86ff", "#35cfe8", "#34d98e", "#f5c65a", "#e86ad0"];
export const LAVENDER = ["#a874ff", "#cbb0ff", "#ffc4e8", "#ffffff"];
export const FIRE = ["#fff3cf", "#ffb347", "#ff6a1f", "#d6260d"];
export const GOLD = ["#fff6dc", "#ffdf96", "#ffc04d", "#e08f1e"];
