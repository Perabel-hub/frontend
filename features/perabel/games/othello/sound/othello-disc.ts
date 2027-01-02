import { dice, filter, finish, near, PLACED_LOUD, push, ring, type Mode } from "@/features/perabel/games/go/sound/go-stone";

/** The sounds of a disc, worked out sample by sample on this device. So many are made of each kind and heard in turn. */
export const PLACED = 6, TURNED = 5;
/** A hard, light disc with two faces. No mode is a multiple of another, so no note is heard. */
const disc: Mode[] = [[1270, 0.55, 0.022], [1790, 0.5, 0.017], [2530, 0.28, 0.011]], contact: Mode[] = [[2140, 0.4, 0.008], [3310, 0.28, 0.006]];
/** The board under its cloth: short and without depth. */
const board: Mode[] = [[468, 0.5, 0.046], [611, 0.52, 0.038], [853, 0.36, 0.028]];

/** A disc that is put down: one firm, dry "tok". */
export function placedDisc(rate: number, variant: number): Float32Array<ArrayBuffer> {
  const random = dice(variant + 811), out = new Float32Array(Math.floor(rate * 0.12)), blow = push(new Float32Array(out.length), rate, 0.0006 * near(random, 0.1)), pitch = near(random, 0.018);
  ring(out, blow, rate, contact, 0.7, pitch, 1, random);
  ring(out, blow, rate, disc, 0.75, pitch, near(random, 0.06), random);
  ring(out, push(new Float32Array(out.length), rate, 0.0011), rate, board, 0.62, pitch, 1, random);
  filter(filter(out, rate, "high", 400), rate, "low", 5000);
  return finish(out, rate, PLACED_LOUD, 0.03);
}
/** Discs that come down after they were turned: lighter and higher. More of them touch the board one after the other within a few thousandths of a second. */
export function turnedDiscs(rate: number, variant: number, many: boolean): Float32Array<ArrayBuffer> {
  const random = dice(variant + (many ? 911 : 861)), out = new Float32Array(Math.floor(rate * 0.09)), blow = new Float32Array(out.length);
  for (let k = 0, at = 0; k < (many ? 3 : 1); k++) { push(blow, rate, 0.00055, at, 1 - k * 0.28); at += 0.004 + random() * 0.005; }
  const pitch = 1.16 * near(random, 0.03);
  ring(out, blow, rate, contact, 0.5, pitch, 1, random);
  ring(out, blow, rate, disc, 0.9, pitch, 0.85, random);
  ring(out, blow, rate, board, 0.24, pitch, 0.7, random);
  filter(filter(out, rate, "high", 480), rate, "low", 5200);
  return finish(out, rate, PLACED_LOUD, 0.03);
}
