import { Body, Box, ContactMaterial, Cylinder, Material, Plane, Quaternion, Vec3, World } from "cannon-es";
import * as THREE from "three";
import type { Tray } from "@/features/perabel/games/table-game/things";

/** One die or stick that is thrown. */
export type Thrown = {
  /** Half of its width, height and depth. */
  half: [x: number, y: number, z: number];
  /** Where a stick lies before the throw. Without a place on the mat it is dropped onto it. Dice for a tray come from the near side. */
  from?: { x: number; z: number };
  /** How it has to be turned at the end for the wanted side to be on top. Its other directions are free. */
  side: THREE.Quaternion;
  /** A stick only shows one of its two large sides; a die may end on any of its six. */
  wide?: boolean;
  /** How far its own origin is above its middle. */
  above?: number;
};
/** A round piece on the table that a stick can fall on. */
export type Bump = { x: number; z: number; r: number; high: number };
export type Tumble = {
  /** Places and turns of everything at each picture, seven numbers for each. */
  frames: Float32Array;
  count: number;
  /** In milliseconds. */
  length: number;
  end: { at: THREE.Vector3; turn: THREE.Quaternion }[];
  /** When something knocked against the table or another die. */
  knocks: number[];
};

const STEP = 1 / 240, EVERY = 4, FRAME_MS = STEP * EVERY * 1000, COARSE = 2, LONGEST = 2.1, TRIES = 30;
/** Dice for a tray are picked up and each leaves the hand at about this moment. The whole throw may take a little longer. */
const HELD = 0.24, HURLED = 2.7;
/** As long as there are tries left, dice that came to lie close together are thrown again. */
const APART = 1.3, PICKY = 6;
const SHAKE = 0.5, SWING = 0.24, KICK = 0.1;
/** How far the mat under the sticks is pushed aside, some seconds after somebody took hold of it. */
export const shakenBy = (time: number) => time <= 0 || time >= SHAKE ? 0 : Math.sin(time / SHAKE * Math.PI * 5) * SWING * Math.sin(time / SHAKE * Math.PI);

const up = new THREE.Vector3(0, 1, 0);
/** The nearest of the six directions of a box. */
function nearest({ x, y, z }: THREE.Vector3) {
  const most = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  return Math.abs(y) === most ? new THREE.Vector3(0, Math.sign(y), 0) : Math.abs(x) === most ? new THREE.Vector3(Math.sign(x), 0, 0) : new THREE.Vector3(0, 0, Math.sign(z));
}
function seeded(seed: number) {
  let now = seed * 48271 % 2147483647 || 7;
  return () => (now = now * 16807 % 2147483647) / 2147483647;
}

/** Shakes the tray and lets everything in it tumble. Returns null when something did not come to lie flat. */
function attempt(things: Thrown[], tray: Tray, seed: number, bumps: Bump[], apart = 0): Tumble | null {
  const hurled = !!tray.rim, random = seeded(seed), world = new World({ gravity: new Vec3(0, hurled ? -62 : -36, 0), allowSleep: false });
  (world.solver as unknown as { iterations: number }).iterations = hurled ? 10 : 14;
  const hard = new Material("hard");
  world.addContactMaterial(new ContactMaterial(hard, hard, hurled ? { friction: 0.2, restitution: 0.38 } : { friction: 0.22, restitution: 0.42 }));
  // The rim throws dice back into the middle.
  const rim = new Material("rim");
  world.addContactMaterial(new ContactMaterial(rim, hard, { friction: hurled ? 0.1 : 0.22, restitution: hurled ? 0.72 : 0.42 }));
  // The floor and the four walls move with the tray. The walls are higher than they look, so that nothing jumps out.
  const moving: Body[] = [];
  const wall = (x: number, z: number, turn: number) => {
    const body = new Body({ mass: 0, type: Body.KINEMATIC, material: rim, shape: new Plane() });
    body.position.set(x, 0, z);
    body.quaternion.setFromEuler(0, turn, 0);
    world.addBody(body);
    moving.push(body);
  };
  const floor = new Body({ mass: 0, type: Body.KINEMATIC, material: hard, shape: new Plane() });
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floor);
  moving.push(floor);
  wall(tray.x - tray.w / 2, 0, Math.PI / 2);
  wall(tray.x + tray.w / 2, 0, -Math.PI / 2);
  wall(0, tray.z - tray.d / 2, 0);
  wall(0, tray.z + tray.d / 2, Math.PI);
  for (const { x, z, r, high } of bumps) {
    const body = new Body({ mass: 0, material: hard, shape: new Cylinder(r, r, high, 12) });
    body.position.set(x, high / 2, z);
    world.addBody(body);
  }

  // Dice are simple enough for longer steps, which spares a phone half of the work.
  const pace = STEP * (hurled ? COARSE : 1), every = EVERY / (hurled ? COARSE : 1);
  let time = 0;
  const knocks: number[] = [];
  const bodies = things.map(({ half, from }, i) => {
    const body = new Body({ mass: 1, material: hard, shape: new Box(new Vec3(...half)), linearDamping: 0.12, angularDamping: 0.16 }), long = Math.max(...half);
    const inside = from && Math.abs(from.x - tray.x) < tray.w / 2 - half[0] && Math.abs(from.z - tray.z) < tray.d / 2 - half[2];
    if (inside) body.position.set(from.x, half[1] + 0.02, from.z);
    else body.position.set(tray.x + (random() - 0.5) * (tray.w - long * 2.6), 1.3 + i * half[1] * 2.1, tray.z + (random() - 0.5) * (tray.d - long * 2.6));
    body.addEventListener("collide", ({ contact }: { contact: { getImpactVelocityAlongNormal: () => number } }) => {
      if (Math.abs(contact.getImpactVelocityAlongNormal()) > 3.2 && time - (knocks.at(-1) ?? -1) > 0.07) knocks.push(time);
    });
    world.addBody(body);
    return body;
  });

  const poses: number[] = [];
  const note = () => { for (const { position: p, quaternion: q } of bodies) poses.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w); };
  let calm = 0, kicked = false;
  // Each die of its own comes from another place at the near side and flies its own way through the tray, turning the way it
  // will roll. Where it lay before makes no difference.
  const size = Math.max(...things.map(({ half }) => half[0])) * 2, slots = things.map((_, i) => i);
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  const gap = (tray.w - size * 1.8) / things.length;
  const flights = !hurled ? [] : slots.map((slot) => {
    const from = new Vec3(
      tray.x + (slot + 0.5 - things.length / 2) * gap + (random() - 0.5) * Math.max(0, gap - size) * 0.8,
      size * (1.5 + random() * 0.5 + (gap < size * 1.3 ? slot % 3 * 1.5 : 0)),
      tray.z + tray.d / 2 - size * (0.95 + random() * 1.4),
    );
    const to = [tray.x + (random() - 0.5) * tray.w * 0.95, tray.z + tray.d * (random() * 0.9 - 0.5)], way = Math.atan2(to[1] - from.z, to[0] - from.x), speed = (0.8 + random() * 2.6) * tray.d;
    const velocity = new Vec3(Math.cos(way) * speed, random() * 3 - 1, Math.sin(way) * speed), roll = (0.7 + random() * 0.5) / (size / 2);
    const spin = new Vec3(velocity.z * roll + (random() - 0.5) * 7, (random() - 0.5) * 9, -velocity.x * roll + (random() - 0.5) * 7);
    const turn = new Quaternion().setFromEuler(random() * 6, random() * 6, random() * 6);
    return { from, velocity, spin, turn, at: HELD + random() * 0.14 };
  });
  /** Before it is let go a die already moves as it will fly, so that nothing starts with a jerk. */
  function carry(body: Body, { from, velocity, spin, turn, at }: (typeof flights)[number]) {
    const left = time - at, much = spin.length();
    body.position.set(from.x + velocity.x * left * 0.6, from.y + velocity.y * left * 0.6, from.z + velocity.z * left * 0.6);
    body.quaternion.setFromAxisAngle(spin.unit(), much * left).mult(turn, body.quaternion);
    body.velocity.copy(velocity);
    body.angularVelocity.copy(spin);
  }
  for (let step = 0; time < (hurled ? HURLED : LONGEST) && calm < 0.12; step++) {
    if (hurled) {
      kicked = flights.every(({ at }) => time >= at);
      bodies.forEach((body, i) => { if (time < flights[i].at) carry(body, flights[i]); });
    }
    if (step % every === 0) note();
    if (!hurled && !kicked && time >= KICK) {
      kicked = true;
      // The jolt of the tray throws everything into the air, each a little differently and rather towards the middle.
      for (const [i, body] of bodies.entries()) {
        const spin = things[i].wide ? 9 : 17;
        body.velocity.set((tray.x - body.position.x) * 1.5 + (random() - 0.5) * 9, 9 + random() * 4, (tray.z - body.position.z) * 1.2 + (random() - 0.5) * 9);
        body.angularVelocity.set((random() - 0.5) * 2 * spin, (random() - 0.5) * spin, (random() - 0.5) * 2 * spin);
      }
    }
    const speed = hurled ? 0 : (shakenBy(time + pace) - shakenBy(time)) / pace;
    for (const body of moving) body.velocity.x = speed;
    world.step(pace);
    time += pace;
    calm = kicked && time > SHAKE && bodies.every(({ velocity, angularVelocity }) => velocity.lengthSquared() < 0.02 && angularVelocity.lengthSquared() < 0.03) ? calm + pace : 0;
  }
  if (!calm) return null;
  if (apart && bodies.some((one, i) => bodies.slice(i + 1).some((other) => one.position.distanceTo(other.position) < size * apart))) return null;

  const end: Tumble["end"] = [], turns: THREE.Quaternion[] = [];
  for (const [i, { position: p, quaternion: q }] of bodies.entries()) {
    const { half, side, wide } = things[i], turn = new THREE.Quaternion(q.x, q.y, q.z, q.w), top = up.clone().applyQuaternion(turn.clone().invert()), axis = nearest(top);
    // Leaning against a wall or lying on another one does not count for a die. Sticks may lie across each other.
    if (wide ? !axis.y || top.dot(axis) < 0.8 : top.dot(axis) < 0.995 || Math.abs(p.y - half[1]) > 0.05) return null;
    // A die has the same shape on all sides, so it can be turned within itself before the throw to end as it should.
    const wanted = nearest(up.clone().applyQuaternion(side.clone().invert())), within = new THREE.Quaternion().setFromUnitVectors(wanted, axis);
    turns.push(within);
    const last = turn.clone().multiply(within), flat = wide ? new THREE.Quaternion() : new THREE.Quaternion().setFromUnitVectors(axis.clone().applyQuaternion(turn), up);
    const lies = flat.clone().multiply(last);
    end.push({ at: new THREE.Vector3(0, things[i].above ?? 0, 0).applyQuaternion(lies).add(new THREE.Vector3(p.x, wide ? p.y : half[1], p.z)), turn: lies });
  }
  const frames = Float32Array.from(poses), count = frames.length / 7 / things.length, turn = new THREE.Quaternion();
  for (let at = 0; at < frames.length; at += 7) {
    const i = at / 7 % things.length;
    turn.fromArray(frames, at + 3).multiply(turns[i]).toArray(frames, at + 3);
    if (things[i].above) origin.set(0, things[i].above!, 0).applyQuaternion(turn).add(ahead.fromArray(frames, at)).toArray(frames, at);
  }
  return { frames, count, length: (count - 1) * FRAME_MS, end, knocks: knocks.map((at) => at * 1000) };
}

/** Throws everything together. The same seed always falls the same way, so all players see the same throw. */
export function tumble(things: Thrown[], tray: Tray, seed: number, bumps: Bump[] = []): Tumble | null {
  if (!things.length) return null;
  for (let i = 0; i < TRIES; i++) {
    const made = attempt(things, tray, seed * 31 + i * 977 + 1, bumps, tray.rim && i < PICKY ? APART : 0);
    if (made) return made;
  }
  return null;
}
/** Where one of them is at a moment of the throw. */
export function poseAt({ frames, count, end }: Tumble, one: number, ms: number, at: THREE.Vector3, turn: THREE.Quaternion) {
  const place = Math.min(count - 1, Math.max(0, ms / FRAME_MS)), first = Math.floor(place), next = Math.min(count - 1, first + 1), part = place - first;
  const from = (first * end.length + one) * 7, to = (next * end.length + one) * 7;
  at.fromArray(frames, from).lerp(ahead.fromArray(frames, to), part);
  turn.fromArray(frames, from + 3).slerp(later.fromArray(frames, to + 3), part);
  // The last bit of leaning goes away while it comes to rest.
  const rest = Math.max(0, 1 - (count - 1 - place) / 10);
  if (rest) { at.lerp(end[one].at, rest); turn.slerp(end[one].turn, rest); }
}
const ahead = new THREE.Vector3(), origin = new THREE.Vector3(), later = new THREE.Quaternion();
