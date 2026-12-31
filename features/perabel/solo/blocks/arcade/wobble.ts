/** Springs between the corners of soft cells: a push at one place runs through everything that touches it.
 *  Corners are counted like cells, from the left and from the top. Displacements point right and up, in cells. */
const REST = 250, TIE = 430, DRAG = 6.5, MOST = .3, STEP = 1 / 120;

export function createWobble(columns: number, rows: number, { fixed }: { fixed: boolean }) {
  const wide = columns + 1, count = wide * (rows + 1);
  const x = new Float32Array(count), y = new Float32Array(count), vx = new Float32Array(count), vy = new Float32Array(count), held = new Uint8Array(count);
  let awake = false, left = 0;
  const limit = (value: number) => Math.max(-MOST, Math.min(MOST, value));
  function once() {
    let most = 0;
    for (let at = 0; at < count; at++) {
      if (!held[at]) { x[at] = y[at] = vx[at] = vy[at] = 0; continue; }
      const column = at % wide, row = (at - column) / wide;
      let ax = -REST * x[at], ay = -REST * y[at];
      for (const [near, there] of [[at - 1, column > 0], [at + 1, column < columns], [at - wide, row > 0], [at + wide, row < rows]] as const) {
        if (!there || !held[near]) continue;
        ax += TIE * (x[near] - x[at]);
        ay += TIE * (y[near] - y[at]);
      }
      vx[at] += (ax - DRAG * vx[at]) * STEP;
      vy[at] += (ay - DRAG * vy[at]) * STEP;
    }
    for (let at = 0; at < count; at++) {
      const column = at % wide;
      // The floor and the walls do not give way.
      if (fixed && at >= count - wide) vx[at] = vy[at] = 0;
      if (fixed && (!column || column === columns)) vx[at] = 0;
      x[at] = limit(x[at] + vx[at] * STEP);
      y[at] = limit(y[at] + vy[at] * STEP);
      most = Math.max(most, Math.abs(x[at]), Math.abs(y[at]), Math.abs(vx[at]) * .05, Math.abs(vy[at]) * .05);
    }
    awake = most > .003;
    if (!awake) { x.fill(0); y.fill(0); vx.fill(0); vy.fill(0); }
  }
  return {
    /** Tells which cells are filled; only their corners are tied to each other. */
    fill(filled: (column: number, row: number) => boolean) {
      held.fill(0);
      for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
        if (!filled(column, row)) continue;
        const at = row * wide + column;
        held[at] = held[at + 1] = held[at + wide] = held[at + wide + 1] = 1;
      }
    },
    /** Pushes every corner by the speed that `speed` gives for it, in cells a second. */
    push(speed: (column: number, row: number) => readonly [number, number]) {
      for (let at = 0; at < count; at++) {
        const [px, py] = speed(at % wide, Math.floor(at / wide));
        vx[at] += px;
        vy[at] += py;
      }
      awake = true;
    },
    /** Returns whether anything still trembles. */
    step(seconds: number) {
      if (!awake) return false;
      for (left += seconds; left >= STEP && awake; left -= STEP) once();
      return awake;
    },
    still() { x.fill(0); y.fill(0); vx.fill(0); vy.fill(0); awake = false; },
    /** Where the corners of a cell are: left and right at the top, then left and right at the bottom. */
    corners(column: number, row: number, out: number[]) {
      const at = row * wide + column;
      [at, at + 1, at + wide, at + wide + 1].forEach((corner, i) => { out[i * 2] = x[corner]; out[i * 2 + 1] = y[corner]; });
      return out;
    },
  };
}
