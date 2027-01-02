import { fallDelay, isGrounded, levelOf, type BlockState } from "@/features/perabel/solo/blocks/block-engine";

/** A block on the ground is left alone for at least this long. */
const LOOSE = 450;
/** All the time a block gets on one row, however often it is turned or slid about there. */
export const PATIENCE = 2500;

/**
 * Tells how long the falling block waits for its next row, in milliseconds. A turn gives it more time to be spun into a gap, but that
 * time runs out: only a row deeper than any before brings new time. Kicks up and steps over an edge and back do not.
 */
export function createPatience() {
  let block = "", lowest = -Infinity, touched: number | null = null;
  return (state: BlockState, round: number) => {
    const { piece, landed, canHold, elapsed } = state, now = `${round} ${landed} ${canHold}`, grounded = isGrounded(state), delay = fallDelay(levelOf(state));
    if (now !== block) { block = now; lowest = -Infinity; }
    if (piece.y > lowest) { lowest = piece.y; touched = null; }
    if (grounded) touched ??= elapsed;
    const wait = grounded ? Math.max(LOOSE, delay) : delay;
    return touched === null ? wait : Math.max(0, Math.min(wait, PATIENCE - (elapsed - touched) * 1000));
  };
}
