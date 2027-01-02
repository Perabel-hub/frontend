/** Water made of many small drops. Drops that come too close push each other apart, those a little further away hold
 *  together, and gravity does the rest (double density relaxation, Clavet et al. 2005). It knows nothing of the picture. */
export const REACH = .78;
const DENSE = 6.4, STIFF = 7, NEAR = 11, STEP = 1 / 60, FAST = 52, RISE = 1.1, SLOTS = 4096, MOST_NEAR = 56;

/** Seconds after which a drop is gone, from its beginning and from the ground. */
export const LIFE = 2.5, DRAIN = 1.1;

export type Drop = { x: number; y: number; z: number; vx: number; vy: number; vz: number;
  color: readonly [number, number, number]; wait: number;
  /** For so many seconds it hangs where it is, held together by its own skin, and for so many it may fly upwards. */
  hold?: number; loft?: number;
};
/** Moves a drop out of whatever is solid. `fall` is its pace. Returns true when it has reached the ground. */
export type Solid = (spot: Float32Array, at: number, fall: number) => boolean;

export function createFluid(most: number, gravity: readonly [number, number, number], solid: Solid) {
  const spot = new Float32Array(most * 3), old = new Float32Array(most * 3), speed = new Float32Array(most * 3), color = new Float32Array(most * 3);
  /** Seconds since the drop appeared (below 0 it still waits), and since it met the ground. */
  const age = new Float32Array(most), wet = new Float32Array(most), hold = new Float32Array(most), loft = new Float32Array(most);
  const first = new Int32Array(SLOTS), following = new Int32Array(most), home = new Int32Array(most * 3), near = new Int32Array(MOST_NEAR), pull = new Float32Array(MOST_NEAR);
  let count = 0, left = 0;
  const slot = (x: number, y: number, z: number) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (SLOTS - 1);
  const cell = (value: number) => Math.floor(value / REACH);

  function copy(from: number, to: number) {
    for (const list of [spot, old, speed, color]) list.copyWithin(to * 3, from * 3, from * 3 + 3);
    age[to] = age[from]; hold[to] = hold[from]; loft[to] = loft[from];
    wet[to] = wet[from];
  }
  function relax() {
    first.fill(-1);
    for (let i = 0; i < count; i++) {
      if (age[i] < hold[i]) continue;
      for (let axis = i * 3; axis < i * 3 + 3; axis++) home[axis] = cell(spot[axis]);
      const at = slot(home[i * 3], home[i * 3 + 1], home[i * 3 + 2]);
      following[i] = first[at];
      first[at] = i;
    }
    for (let i = 0; i < count; i++) {
      if (age[i] < hold[i]) continue;
      const x = spot[i * 3], y = spot[i * 3 + 1], z = spot[i * 3 + 2], cx = home[i * 3], cy = home[i * 3 + 1], cz = home[i * 3 + 2];
      let found = 0, dense = 0, tight = 0;
      for (let a = cx - 1; a <= cx + 1; a++) for (let b = cy - 1; b <= cy + 1; b++) for (let c = cz - 1; c <= cz + 1; c++) {
        for (let j = first[slot(a, b, c)]; j >= 0 && found < MOST_NEAR; j = following[j]) {
          // Two places can share a slot, so the place itself is compared as well.
          if (j === i || home[j * 3] !== a || home[j * 3 + 1] !== b || home[j * 3 + 2] !== c) continue;
          const dx = spot[j * 3] - x, dy = spot[j * 3 + 1] - y, dz = spot[j * 3 + 2] - z, far = dx * dx + dy * dy + dz * dz;
          if (far >= REACH * REACH) continue;
          const q = 1 - Math.sqrt(far) / REACH;
          near[found] = j;
          pull[found++] = q;
          dense += q * q;
          tight += q * q * q;
        }
      }
      const press = STIFF * Math.max(-3.2, Math.min(6, dense - DENSE)), close = NEAR * Math.min(6, tight);
      for (let n = 0; n < found; n++) {
        const j = near[n], q = pull[n], far = Math.max(.001, (1 - q) * REACH), by = STEP * STEP * (press * q + close * q * q) / far / 2;
        for (let axis = 0; axis < 3; axis++) {
          const shift = (spot[j * 3 + axis] - spot[i * 3 + axis]) * by;
          spot[j * 3 + axis] += shift;
          spot[i * 3 + axis] -= shift;
        }
      }
    }
  }
  function once() {
    for (let i = 0; i < count; i++) {
      age[i] += STEP;
      for (let axis = i * 3; axis < i * 3 + 3; axis++) {
        old[axis] = spot[axis];
        if (age[i] < hold[i]) continue;
        speed[axis] = Math.max(-FAST, Math.min(FAST, speed[axis] + gravity[axis - i * 3] * STEP));
        spot[axis] += speed[axis] * STEP;
      }
    }
    relax();
    for (let i = 0; i < count; i++) {
      if (age[i] < hold[i]) continue;
      const fall = Math.hypot(speed[i * 3], speed[i * 3 + 1], speed[i * 3 + 2]), landed = solid(spot, i * 3, fall);
      for (let axis = i * 3; axis < i * 3 + 3; axis++) speed[axis] = (spot[axis] - old[axis]) / STEP;
      // Water is heavy: drops that were pressed together give way to the sides, never upwards.
      if (age[i] > loft[i]) speed[i * 3 + 1] = Math.min(RISE, speed[i * 3 + 1]);
      if (landed && !wet[i]) {
        // The first touch of the ground spreads the drop out; only a few jump a little.
        const turn = i * 2.4, out = fall * (.16 + (i % 5) * .05);
        speed[i * 3] += Math.cos(turn) * out;
        speed[i * 3 + 1] += i % 6 ? 0 : Math.min(5, fall * .2);
        speed[i * 3 + 2] += Math.sin(turn) * out;
      }
      if (landed) for (let axis = i * 3; axis < i * 3 + 3; axis++) speed[axis] *= wet[i] ? .93 : 1;
      if (landed || wet[i]) wet[i] += STEP;
    }
    for (let i = count - 1; i >= 0; i--) if (age[i] > LIFE || wet[i] > DRAIN) copy(--count, i);
  }
  return {
    spot, speed, color, age, wet,
    get count() { return count; },
    pour(drops: Iterable<Drop>) {
      for (const { x, y, z, vx, vy, vz, color: tone, wait, hold: held = 0, loft: free = 0 } of drops) {
        if (count === most) return;
        spot.set([x, y, z], count * 3);
        speed.set([vx, vy, vz], count * 3);
        color.set(tone, count * 3);
        age[count] = -wait; hold[count] = held; loft[count] = free;
        wet[count++] = 0;
      }
    },
    /** Returns whether any water is left. */
    step(seconds: number) {
      if (!count) { left = 0; return false; }
      // A slow device shows slower water instead of more work.
      left = Math.min(left + seconds, STEP * 3);
      for (; left >= STEP; left -= STEP) once();
      return count > 0;
    },
    dry() { count = 0; },
  };
}
export type Fluid = ReturnType<typeof createFluid>;
