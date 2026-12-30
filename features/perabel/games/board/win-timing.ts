/** How five in a row is shown, on the flat board and in 3D. All times are milliseconds after the last stone was played. */
export const winTiming = {
  /** The first stone answers when the last one has landed; the others follow one after another. */
  start: 300,
  step: 150,
  /** One stone leaves the board and lands again. */
  hop: 420,
  /** The line is drawn once all stones have answered. */
  line: 560,
  /** The result waits until the line has been seen for a moment. */
  result: 2800,
};
/** When the line through this many stones begins. */
export const winLineAt = (stones: number) => winTiming.start + stones * winTiming.step + 120;
/** Little pieces of gold that jump off a stone: the direction, how far they get (in cells) and how much they turn.
    Every other one is dark, so that some of them stand out on any wood. */
export function goldFlecks(stone: number, count = 7) {
  return Array.from({ length: count }, (_, i) => {
    const n = stone * 17 + i * 7, angle = (i / count + (n % 5) * 0.03) * 2 * Math.PI, far = 0.75 + (n % 7) * 0.09;
    return { x: Math.cos(angle) * far, y: Math.sin(angle) * far, turn: 140 + (n % 9) * 45, size: 0.13 + (n % 4) * 0.025, dark: i % 2 === 1 };
  });
}
