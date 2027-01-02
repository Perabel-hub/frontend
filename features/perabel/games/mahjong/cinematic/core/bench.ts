/** What the administrators' viewer changes about a film while it looks at it. A game never touches this. */
export const bench = { /** Only what flies, only what is solid, or both. */ layer: "all" as "all" | "air" | "solid", /** How far the eye has gone round the middle of the picture and up, in radians, and how near it is. */ turn: 0, rise: 0, near: 1 };
export const resetBench = () => { bench.layer = "all"; bench.turn = bench.rise = 0; bench.near = 1; };
