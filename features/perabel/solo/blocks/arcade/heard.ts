/** What a place lets be heard when something happens in it by itself, and on which side, from -1 to 1. */
export type Heard = "splash" | "breach" | "crash" | "ship" | "saucer" | "alien";
export type Tell = (what: Heard, side: number) => void;
