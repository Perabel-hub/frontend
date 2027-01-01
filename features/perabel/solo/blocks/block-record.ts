import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";

const letters: Record<BlockAction | "gravity", string> = { left: "L", right: "R", turn: "T", counter: "C", flip: "F", down: "D", drop: "X", hold: "H", gravity: "G" };
/** Writes down every move of a game with its time, so that the server can play it again. It reads this in `petris/replay.ts` of the backend. */
export function createRecord() {
  let text = "", last = 0;
  const note = (letter: string, seconds: number, count = 1) => {
    const now = Math.round(seconds * 100);
    text += letter + (now - last).toString(36) + (count > 1 ? `*${count.toString(36)}` : "");
    last = now;
  };
  return {
    get empty() { return !text; },
    clear() { text = ""; last = 0; },
    add(action: BlockAction | "gravity", count: number, seconds: number) { note(letters[action], seconds, count); },
    /** The whole game, once it is over. */
    end(seconds: number) { note("E", seconds); return text; },
  };
}
