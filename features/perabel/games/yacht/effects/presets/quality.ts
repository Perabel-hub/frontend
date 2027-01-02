import type { Graphics } from "@/features/perabel/games/table/graphics";

/** How rich a show may be on this device. */
export type Level = {
  /** Takes the number for a computer and the one for a phone, and returns how many things fly here. */
  much: (computer: number, phone: number) => number;
  /** The picture is finished in a last pass, which can bend it and lets light shine beyond its edges. */
  post: boolean;
  /** Light in the air, a second lamp and everything else that is only beautiful. */
  rich: boolean;
  /** How many pixels high the letters are drawn. */
  letters: number;
  /** Takes the time between two pictures that followed each other at once. */
  note: (gap: number) => void;
};
/** A picture that takes longer than this is too much for the device. */
const SLOW_MS = 26, SAMPLES = 20, LEAST = 0.4;
/** What has been learned about the device stays for the whole visit. */
let crowd = 1;

/** The numbers of a phone also serve a computer that draws in the simplest way. Slow pictures lower them further, and the shape of a show stays as it is. */
export function createLevel(graphics: Pick<Graphics, "colorGrade" | "depth" | "lens">, compact: boolean): Level {
  const small = compact || !graphics.colorGrade;
  let slow = 0, seen = 0;
  return {
    much: (computer, phone) => Math.max(1, Math.round((small ? phone : graphics.lens ? computer : (computer + phone) / 2) * crowd)),
    post: graphics.colorGrade, rich: !small, letters: small ? 96 : 150,
    note(gap) {
      if (gap > 250) return;
      seen++;
      if (gap > SLOW_MS) slow++;
      if (seen < SAMPLES) return;
      if (slow > SAMPLES / 2) crowd = Math.max(LEAST, crowd * 0.8);
      seen = slow = 0;
    },
  };
}
