/** Where one card of the hand is: its middle and lower edge in pixels, and how far it is turned. */
export type HandPlace = { x: number; y: number; angle: number; row: number };
export type HandLayout = { places: HandPlace[]; width: number; height: number; tall: number };

/**
 * Lays the hand out as one fan, or as two rows when the cards of one would be too narrow for a finger.
 * `gaps` are cards that stand a little apart from the one before, and `flat` things such as tiles stand side by side.
 */
export function handLayout(count: number, room: number, ratio: number, { flat = false, short = false, gaps = [] as number[] } = {}): HandLayout {
  const wide = room > 640, most = flat ? wide ? 62 : 50 : wide ? short ? 92 : 124 : short ? 66 : 88;
  const single = (w: number) => (room - 8 - w) / Math.max(1, count - 1);
  const least = flat ? 34 : most * 0.42, rows = count > 1 && single(flat ? least : most) < least && !short ? 2 : 1, perRow = Math.ceil(count / rows);
  // Tiles never cover each other, so they become narrower instead.
  const width = flat ? Math.min(most, (room - 8) / (perRow + gaps.length * 0.3) - 2) : most, height = width * ratio;
  const step = flat ? width + 2 : Math.min(width * (wide ? 0.62 : 0.78), (room - 8 - width) / Math.max(1, perRow - 1));
  const spread = flat ? 0 : Math.min(wide ? 30 : 16, perRow * (wide ? 3.4 : 2.2)), behind = height * (flat ? 1.04 : 0.5);
  const places = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow), inRow = row === rows - 1 ? count - row * perRow : perRow, at = i % perRow;
    const shifts = gaps.filter((gap) => Math.floor(gap / perRow) === row), shift = (shifts.filter((gap) => gap <= i).length - shifts.length / 2) * width * 0.3;
    const from = inRow > 1 ? at / (inRow - 1) - 0.5 : 0, angle = from * spread * Math.min(1, inRow / perRow + 0.2);
    // The outer cards sink along the same circle that they are turned on.
    const sink = step ? (1 - Math.cos(angle * Math.PI / 180)) * step * (inRow - 1) / Math.max(0.01, 2 * Math.sin(spread / 2 * Math.PI / 180)) : 0;
    return { x: (at - (inRow - 1) / 2) * step + shift, y: (rows - 1 - row) * behind - (spread ? sink : 0), angle, row };
  });
  return { places, width, height, tall: height + (rows - 1) * behind };
}
/**
 * The card under a finger or the mouse: the last one whose left edge is not beyond it, because it covers the ones before.
 * `y` counts from the top of the hand, of which only the part `shown` stands above the edge of the window.
 */
export function handIndex({ places, width, height, tall }: HandLayout, x: number, y: number, { row, shown = 1 }: { row?: number; shown?: number } = {}): number | null {
  if (!places.length) return null;
  const rows = places.at(-1)!.row + 1, line = row ?? (rows > 1 && y < (tall - height) * shown ? 0 : rows - 1);
  let found: number | null = null;
  places.forEach((place, i) => { if (place.row === line && (found === null || place.x - width / 2 <= x)) found = i; });
  // A finger that already holds a card may slide past the ends; without a row given, the empty space beside the cards is nothing.
  if (row === undefined && found !== null) {
    // The outer cards are turned, and move aside by up to 0.3 of a card while their neighbour is looked at.
    const ends = places.filter((place) => place.row === line), reach = width * 0.8;
    if (x < ends[0].x - reach || x > ends.at(-1)!.x + reach) return null;
  }
  return found;
}
