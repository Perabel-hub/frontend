/** Rock, paper and scissors wandering over a field. 0 is rock, 1 is paper, 2 is scissors. */
export type Kind = 0 | 1 | 2;
export const KINDS: readonly Kind[] = [0, 1, 2];
/** What happens to the loser when two kinds meet. */
export type Rule = "convert" | "remove";
export type Unit = { kind: Kind; x: number; y: number; heading: number; /** Share of the full speed. */ pace: number };
export type Field = { width: number; height: number; radius: number; rule: Rule; units: Unit[]; steps: number };
export const STEPS_PER_SECOND = 60;

export const beats = (a: Kind, b: Kind) => (a + 2) % 3 === b;

export function createField(width: number, height: number, each: number, rule: Rule, random: () => number = Math.random): Field {
  const radius = Math.min(17, Math.max(6, Math.sqrt((width * height) / (each * 3)) * .24));
  const inside = (size: number) => radius + random() * Math.max(0, size - radius * 2);
  const units = KINDS.flatMap(kind => Array.from({ length: each }, () => ({ kind, x: inside(width), y: inside(height), heading: random() * Math.PI * 2, pace: 1 })));
  return { width, height, radius, rule, units, steps: 0 };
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
export function resizeField(field: Field, width: number, height: number) {
  for (const unit of field.units) {
    unit.x *= width / field.width;
    unit.y *= height / field.height;
  }
  field.width = width;
  field.height = height;
}

/** Moves everyone once and settles every meeting. Changes the field in place, since it runs many times a second. */
export function step(field: Field, random: () => number = Math.random) {
  const { units, radius, width, height, rule } = field;
  field.steps++;
  const near = (radius * 6) ** 2;
  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    let prey: Unit | undefined, hunter: Unit | undefined, preyAt = Infinity, hunterAt = near;
    // Looking around is the slow part, so each unit does it on every third step.
    if ((i + field.steps) % 3 === 0) for (const other of units) {
      if (other.kind === unit.kind) continue;
      const distance = (other.x - unit.x) ** 2 + (other.y - unit.y) ** 2;
      if (beats(unit.kind, other.kind)) { if (distance < preyAt) { preyAt = distance; prey = other; } }
      else if (distance < hunterAt) { hunterAt = distance; hunter = other; }
    }
    // A hunter close by matters more than prey. Fleeing is slower than hunting, so every contest ends.
    let goal: number | undefined;
    if (hunter && hunterAt < preyAt) { goal = Math.atan2(unit.y - hunter.y, unit.x - hunter.x); unit.pace = .8; }
    else if (prey) { unit.pace = 1; goal = Math.atan2(prey.y - unit.y, prey.x - unit.x); }
    unit.heading += (random() - .5) * .7;
    if (goal !== undefined) unit.heading += Math.sin(goal - unit.heading) * .34;
    const speed = radius * .085 * unit.pace;
    unit.x += Math.cos(unit.heading) * speed;
    unit.y += Math.sin(unit.heading) * speed;
    if (unit.x < radius || unit.x > width - radius) { unit.heading = Math.PI - unit.heading; unit.x = Math.min(width - radius, Math.max(radius, unit.x)); }
    if (unit.y < radius || unit.y > height - radius) { unit.heading = -unit.heading; unit.y = Math.min(height - radius, Math.max(radius, unit.y)); }
  }
  const lost = new Set<Unit>();
  const touch = (radius * 1.8) ** 2;
  for (let i = 0; i < units.length; i++) {
    for (let j = i + 1; j < units.length; j++) {
      const a = units[i], b = units[j];
      const dx = b.x - a.x, dy = b.y - a.y, distance = dx * dx + dy * dy;
      if (distance >= touch || lost.has(a) || lost.has(b)) continue;
      if (a.kind === b.kind) {
        // Friends make room for each other instead of piling up.
        const apart = Math.sqrt(distance) || 1, push = (radius * 1.8 - apart) * .1 / apart;
        a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
        continue;
      }
      const [winner, loser] = beats(a.kind, b.kind) ? [a, b] : [b, a];
      if (rule === "convert") loser.kind = winner.kind;
      else lost.add(loser);
    }
  }
  if (lost.size) field.units = units.filter(unit => !lost.has(unit));
}
