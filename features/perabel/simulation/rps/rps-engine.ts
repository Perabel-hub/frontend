/** Rock, paper and scissors wandering over a field. 0 is rock, 1 is paper, 2 is scissors. */
export type Kind = 0 | 1 | 2;
export const KINDS: readonly Kind[] = [0, 1, 2];
/** What happens to the loser when two kinds meet. */
export type Rule = "convert" | "remove";
/** Chase prey and flee hunters, bounce in straight lines, drift about, or move in groups. */
export type Movement = "chase" | "bounce" | "wander" | "flock";
export type Shape = "full" | "circle";
export type Unit = {
  kind: Kind;
  x: number;
  y: number;
  heading: number;
  /** Share of the full speed. */
  pace: number;
  /** The step in which it last changed sides. */
  changed: number;
};
export type Meeting = { x: number; y: number; winner: Kind; loser: Kind };
export type Settings = { each: number; rule: Rule; movement: Movement; shape: Shape };
export type Field = Omit<Settings, "each"> & {
  width: number;
  height: number;
  radius: number;
  units: Unit[];
  steps: number;
  /** Steps since two kinds last met. */
  quiet: number;
  /** Meetings that have not been shown yet. The screen empties this list. */
  meetings: Meeting[];
};
export const STEPS_PER_SECOND = 60;
const CIRCLE_SIDE = 14;
/** After this long without a meeting everyone slowly loses patience and goes hunting. */
const PATIENCE = 6 * STEPS_PER_SECOND;

export const beats = (a: Kind, b: Kind) => (a + 2) % 3 === b;

export function circleOf(width: number, height: number) {
  // Room for the counts above the circle and the buttons below it. A low window has to share it.
  const top = Math.min(92, height * .11), bottom = Math.min(96, height * .115);
  const r = Math.max(60, Math.min(width - CIRCLE_SIDE * 2, height - top - bottom) / 2);
  return { x: width / 2, y: top + (height - top - bottom) / 2, r };
}

export function createField(width: number, height: number, { each, rule, movement, shape }: Settings, random: () => number = Math.random): Field {
  const circle = circleOf(width, height);
  const area = shape === "circle" ? Math.PI * circle.r ** 2 : width * height;
  const radius = Math.min(24, Math.max(7, Math.sqrt(area / (each * 3)) * .24));
  const place = () => {
    if (shape === "circle") {
      const angle = random() * Math.PI * 2, distance = Math.sqrt(random()) * (circle.r - radius);
      return { x: circle.x + Math.cos(angle) * distance, y: circle.y + Math.sin(angle) * distance };
    }
    return { x: radius + random() * Math.max(0, width - radius * 2), y: radius + random() * Math.max(0, height - radius * 2) };
  };
  const units = KINDS.flatMap(kind => Array.from({ length: each }, () => ({ kind, ...place(), heading: random() * Math.PI * 2, pace: 1, changed: -Infinity })));
  return { width, height, radius, rule, movement, shape, units, steps: 0, quiet: 0, meetings: [] };
}
export function tally({ units }: Field): [rock: number, paper: number, scissors: number] {
  const counts: [number, number, number] = [0, 0, 0];
  for (const unit of units) counts[unit.kind]++;
  return counts;
}
/** The only kind left, or null while the contest goes on. */
export function survivor({ units }: Field): Kind | null {
  return units.length && units.every(unit => unit.kind === units[0].kind) ? units[0].kind : null;
}
/** Everyone keeps their relative place when the window changes. */
export function resizeField(field: Field, width: number, height: number) {
  const from = circleOf(field.width, field.height), to = circleOf(width, height);
  for (const unit of field.units) {
    if (field.shape === "circle") {
      unit.x = to.x + (unit.x - from.x) * to.r / from.r;
      unit.y = to.y + (unit.y - from.y) * to.r / from.r;
    } else {
      unit.x *= width / field.width;
      unit.y *= height / field.height;
    }
  }
  field.width = width;
  field.height = height;
}

/** Reflects a heading on a wall whose inward direction is given. */
function reflect(unit: Unit, inwardX: number, inwardY: number) {
  const x = Math.cos(unit.heading), y = Math.sin(unit.heading), into = x * inwardX + y * inwardY;
  if (into < 0) unit.heading = Math.atan2(y - 2 * into * inwardY, x - 2 * into * inwardX);
}
function keepInside(field: Field, unit: Unit) {
  const { width, height, radius } = field;
  if (field.shape === "circle") {
    const circle = circleOf(width, height), dx = unit.x - circle.x, dy = unit.y - circle.y;
    const distance = Math.hypot(dx, dy), over = distance - (circle.r - radius);
    if (over <= 0) return;
    reflect(unit, -dx / distance, -dy / distance);
    // Someone far outside, after a change of map, walks in instead of jumping.
    const back = Math.min(over, radius * .6);
    unit.x -= dx / distance * back;
    unit.y -= dy / distance * back;
    return;
  }
  if (unit.x < radius) { reflect(unit, 1, 0); unit.x = radius; }
  else if (unit.x > width - radius) { reflect(unit, -1, 0); unit.x = width - radius; }
  if (unit.y < radius) { reflect(unit, 0, 1); unit.y = radius; }
  else if (unit.y > height - radius) { reflect(unit, 0, -1); unit.y = height - radius; }
}

/** How much each movement strays at random, and its usual speed. */
const STYLE: Record<Movement, { stray: number; pace: number }> = {
  chase: { stray: .7, pace: 1 }, bounce: { stray: 0, pace: 1.35 }, wander: { stray: .55, pace: .95 }, flock: { stray: .35, pace: 1 },
};

/** Turns one unit towards what its movement is after. */
function steer(field: Field, unit: Unit, impatience: number) {
  const { movement, radius, units } = field;
  if (movement !== "chase" && movement !== "flock" && !impatience) return;
  const near = (radius * 6) ** 2, group = (radius * 7) ** 2;
  let prey: Unit | undefined, hunter: Unit | undefined, preyAt = Infinity, hunterAt = near;
  let friends = 0, alongX = 0, alongY = 0, middleX = 0, middleY = 0;
  for (const other of units) {
    const dx = other.x - unit.x, dy = other.y - unit.y, distance = dx * dx + dy * dy;
    if (other.kind === unit.kind) {
      if (movement !== "flock" || other === unit || distance > group) continue;
      friends++;
      alongX += Math.cos(other.heading); alongY += Math.sin(other.heading);
      middleX += dx; middleY += dy;
    } else if (beats(unit.kind, other.kind)) { if (distance < preyAt) { preyAt = distance; prey = other; } }
    else if (distance < hunterAt) { hunterAt = distance; hunter = other; }
  }
  // Fleeing is slower than hunting, so a chase always ends.
  let goalX = 0, goalY = 0;
  const pull = (x: number, y: number, weight: number) => {
    const length = Math.hypot(x, y) || 1;
    goalX += x / length * weight;
    goalY += y / length * weight;
  };
  const pace = STYLE[movement].pace;
  unit.pace = pace;
  if (movement === "flock" && friends) {
    pull(alongX, alongY, 1);
    pull(middleX, middleY, .55);
  }
  if ((movement === "chase" || movement === "flock") && hunter && hunterAt < preyAt) {
    pull(unit.x - hunter.x, unit.y - hunter.y, 1.4);
    unit.pace = pace * .8;
  } else if (prey) {
    pull(prey.x - unit.x, prey.y - unit.y, movement === "chase" ? 1 : Math.max(movement === "flock" ? .7 : 0, impatience * 2));
    unit.pace = pace * (1 + impatience * .5);
  }
  if (goalX || goalY) {
    const gain = movement === "chase" || movement === "flock" ? .34 : .34 * impatience;
    unit.heading += Math.sin(Math.atan2(goalY, goalX) - unit.heading) * gain;
  }
}

/** Moves everyone once and settles every meeting. Changes the field in place, since it runs many times a second. */
export function step(field: Field, random: () => number = Math.random) {
  const { units, radius, rule, movement } = field;
  field.steps++;
  field.quiet++;
  const impatience = Math.min(1, Math.max(0, (field.quiet - PATIENCE) / (PATIENCE * 2)));
  const { stray, pace } = STYLE[movement];
  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    // Looking around is the slow part, so each unit does it on every third step.
    if ((i + field.steps) % 3 === 0) {
      unit.pace = pace;
      steer(field, unit, impatience);
    }
    unit.heading += (random() - .5) * (stray + impatience * .1);
    const speed = radius * .085 * unit.pace;
    unit.x += Math.cos(unit.heading) * speed;
    unit.y += Math.sin(unit.heading) * speed;
    keepInside(field, unit);
  }
  const lost = new Set<Unit>();
  const touch = (radius * 1.8) ** 2;
  for (let i = 0; i < units.length; i++) {
    const a = units[i];
    for (let j = i + 1; j < units.length; j++) {
      const b = units[j];
      const dx = b.x - a.x, dy = b.y - a.y, distance = dx * dx + dy * dy;
      if (distance >= touch || lost.has(a) || lost.has(b)) continue;
      const apart = Math.sqrt(distance) || 1;
      if (movement === "bounce") {
        reflect(a, -dx / apart, -dy / apart);
        reflect(b, dx / apart, dy / apart);
      }
      if (a.kind === b.kind) {
        // Friends make room for each other instead of piling up.
        const push = (radius * 1.8 - apart) * (movement === "bounce" ? .5 : .1) / apart;
        a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
        continue;
      }
      const [winner, loser] = beats(a.kind, b.kind) ? [a, b] : [b, a];
      field.meetings.push({ x: loser.x, y: loser.y, winner: winner.kind, loser: loser.kind });
      field.quiet = 0;
      if (rule === "convert") { loser.kind = winner.kind; loser.changed = field.steps; }
      else lost.add(loser);
    }
  }
  if (lost.size) field.units = units.filter(unit => !lost.has(unit));
}
