export type Meld = { type: "chi" | "pon" | "kan" | "ankan" | "kakan"; tiles: number[]; from: number; called?: number };
export type Win = { seat: number; from: number; tile: number; tiles: number[]; melds: Meld[]; points: number; score: { yaku: { name: string; han: number }[]; han: number; fu: number; yakuman: number; base: number } };
export type Result = { type: "win" | "draw" | "nine"; wins: Win[]; gains: number[]; ura: number[]; tenpai: { seat: number; tiles: number[]; waits: number[] }[]; /** Seconds until the next hand is dealt by itself. */ wait?: number };
