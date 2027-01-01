import * as THREE from "three";
import { NOISE } from "@/features/perabel/games/table-game/scene/cloth";
import { STRIKE_HIT, STRIKE_MS, type Burst, type Strike } from "@/features/perabel/games/table-game/things";
import { leaf } from "@/features/perabel/games/table/stage/shapes";

type Blow = Exclude<Strike["look"], "siren" | "swallow">;
/** How long the net, the cuts or the water are seen on whoever was caught, and how long it reels. */
const SEEN_MS = 1700, REEL_MS = 520;
const Y = new THREE.Vector3(0, 1, 0), axis = new THREE.Vector3(), pivot = new THREE.Vector3(), moved = new THREE.Vector3(), turned = new THREE.Quaternion();
const smooth = (t: number) => t * t * (3 - 2 * t), part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));

/** `p` runs over the card with its middle at 0 and its near edge at -0.7, `t` from 0 to 1. Each sets `color` and `a`. */
const LOOKS: Record<Blow, string> = {
  // It falls from above, is pulled tight and lies there.
  net: `
  float fall = 1.0 - exp(-t * 16.0); vec2 q = p * mix(0.5, 1.0, fall) + (smoke(p * 2.5 + 3.0) - 0.5) * 0.12; q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * q * 5.2;
  vec2 cell = abs(fract(q) - 0.5), near = 0.5 - cell; float rope = min(near.x, near.y), knot = length(near);
  float body = max(1.0 - smoothstep(0.055, 0.085, rope), 1.0 - smoothstep(0.13, 0.17, knot)), twist = 0.72 + 0.28 * sin((q.x + q.y) * 26.0);
  float edge = max(abs(p.x) / 0.72, abs(p.y) / 0.92), rim = smoothstep(0.07, 0.03, abs(edge - 0.95));
  color = mix(vec3(0.3, 0.17, 0.06), vec3(0.98, 0.8, 0.47), twist * (1.0 - smoothstep(0.0, 0.085, min(rope, knot * 0.5)) * 0.6));
  a = max(body * step(edge, 0.96), rim) * fall * (1.0 - smoothstep(0.78, 1.0, t));`,
  // Three cuts, one after the other, that glow and cool down.
  claw: `
  a = 0.0; color = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float n = float(i), on = clamp((t - n * 0.045) * 14.0, 0.0, 1.0); vec2 q = mat2(0.829, 0.559, -0.559, 0.829) * (p - vec2((n - 1.0) * 0.34, (n - 1.0) * -0.05));
    float along = (q.y + 0.78) / 1.56, thin = 0.075 * sin(3.1416 * clamp(along, 0.0, 1.0)) + 0.002, off = abs(q.x + (smoke(vec2(q.y * 5.0, n)) - 0.5) * 0.06);
    float cut = (1.0 - smoothstep(thin * 0.6, thin, off)) * step(1.0 - on, along) * step(along, 1.0), heat = exp(-off * 11.0) * step(1.0 - on, along) * smoothstep(0.0, 0.15, along) * smoothstep(1.0, 0.85, along);
    float cool = exp(-max(0.0, t - 0.1) * 4.5);
    color += vec3(1.0, 0.16, 0.05) * heat * cool * 1.5 + mix(vec3(0.07, 0.0, 0.0), vec3(1.5, 1.15, 0.6), cool) * cut; a = max(a, max(cut, heat * cool));
  }
  a *= 1.0 - smoothstep(0.72, 1.0, t);`,
  // Water that turns around the card and closes over it.
  swirl: `
  float r = length(p * vec2(1.0, 0.85)), way = atan(p.y, p.x), come = smoothstep(0.0, 0.2, t), turn = t * 15.0;
  float arms = 0.5 + 0.5 * sin(way * 3.0 + r * 11.0 + turn), froth = smoke(vec2(way * 1.3 + turn * 0.3, r * 5.0 - turn * 0.4)), hole = smoothstep(0.02, 0.34, r + froth * 0.1);
  float body = come * smoothstep(1.05, 0.72, r + froth * 0.2);
  color = mix(vec3(0.0, 0.22, 0.34), vec3(0.16, 0.72, 0.86), arms) + vec3(0.85, 1.0, 1.0) * pow(arms * froth * 1.5, 3.0);
  color = mix(color, vec3(0.9, 1.0, 1.0), smoothstep(0.62, 0.9, r + froth * 0.16) * 0.7) * mix(0.35, 1.0, hole);
  a = body * (0.5 + 0.45 * arms) * (1.0 - smoothstep(0.62, 1.0, t));`,
};

export function createCatch(look: Blow, on: THREE.Object3D, w: number) {
  const t = { value: 0 }, wide = w * 2, deep = w * 2.4;
  const material = new THREE.ShaderMaterial({
    uniforms: { t }, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 spot; void main() { spot = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float t; varying vec2 spot;\n${NOISE}\nvoid main() { vec2 p = (spot - 0.5) * vec2(2.0, 2.4); vec3 color; float a;${LOOKS[look]}\n if (a < 0.01) discard; gl_FragColor = vec4(color, clamp(a, 0.0, 1.0));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  });
  material.userData.own = true;
  const mesh = new THREE.Mesh(leaf(wide, deep, 0.05), material);
  mesh.renderOrder = 3;
  on.add(mesh);
  return { mesh, t, dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); material.dispose(); } };
}

export type Fighter = { holder: THREE.Object3D; w: number };
/** A frame around each of these cards, so that they can be moved while every card keeps its own place. */
export function createFrames(fighters: Fighter[]) {
  const frames = new Map<Fighter, THREE.Group>();
  for (const one of fighters) { const frame = new THREE.Group(); one.holder.parent?.add(frame); frame.add(one.holder); frames.set(one, frame); }
  return {
    /** Moves a card by so much, and turns it around itself. */
    shift(one: Fighter, by: THREE.Vector3, turn: THREE.Quaternion) {
      const frame = frames.get(one)!;
      frame.quaternion.copy(turn);
      frame.position.copy(one.holder.position).sub(pivot.copy(one.holder.position).applyQuaternion(turn)).add(by);
    },
    rest(one: Fighter) { const frame = frames.get(one)!; frame.position.set(0, 0, 0); frame.quaternion.identity(); },
    involves: (holder: THREE.Object3D) => fighters.some((one) => one.holder === holder),
    dispose() { for (const [{ holder }, frame] of frames) { if (holder.parent === frame) frame.parent?.add(holder); frame.removeFromParent(); } },
  };
}
export type Fight = Pick<ReturnType<typeof createStrike>, "step" | "shake" | "involves" | "dispose">;
const BURSTS: Record<Blow, (at: { x: number; z: number }) => Omit<Burst, "id">[]> = {
  net: (at) => [{ ...at, look: "smoke", much: 0.35 }],
  claw: (at) => [{ ...at, look: "sparks", tone: "#ff3a1c", much: 1.1 }],
  swirl: (at) => [{ ...at, look: "splash", much: 1 }],
};

/** One card leaps at others, one after the other, and comes back. */
export function createStrike(look: Blow, on: THREE.Object3D, by: Fighter, prey: Fighter[], start: number, burst: (burst: Omit<Burst, "id">) => void, land: () => void) {
  const { shift, rest, ...frames } = createFrames([by, ...prey]), caught: (ReturnType<typeof createCatch> | null)[] = prey.map(() => null);
  return {
    /** Returns whether it still goes on. */
    step(now: number) {
      const at = (now - start) / STRIKE_MS, hop = Math.floor(at);
      if (at < 0) return true;
      const foe = prey[hop];
      if (foe) {
        const t = at - hop, far = axis.subVectors(foe.holder.position, by.holder.position).setY(0).length() || 1, x = axis.x / far, z = axis.z / far, reach = Math.max(0.2, far - by.w * 0.62);
        // A step back, the leap, and the way home.
        const along = t < 0.26 ? -0.32 * smooth(t / 0.26) : t < STRIKE_HIT ? -0.32 + (reach + 0.32) * part(t, 0.26, STRIKE_HIT) ** 2 : reach * (1 - smooth(part(t, 0.58, 1)));
        const up = 0.75 * smooth(part(t, 0, 0.3)) * (1 - 0.45 * part(t, 0.34, STRIKE_HIT)) * (1 - smooth(part(t, 0.7, 1))), lean = t < 0.26 ? 0.3 * smooth(t / 0.26) : t < STRIKE_HIT ? 0.3 - 0.75 * part(t, 0.26, STRIKE_HIT) : -0.45 * (1 - smooth(part(t, STRIKE_HIT, 0.85)));
        turned.setFromAxisAngle(axis.set(-z, 0, x), lean);
        moved.set(x * along, up, z * along);
        shift(by, moved, turned);
      } else rest(by);
      let seen = false;
      prey.forEach((one, i) => {
        const since = now - start - (i + STRIKE_HIT) * STRIKE_MS, { position } = one.holder;
        if (since < 0) { seen = true; return; }
        if (!caught[i]) { caught[i] = createCatch(look, on, one.w); land(); for (const each of BURSTS[look]({ x: position.x, z: position.z })) burst(each); caught[i]!.mesh.userData.at = position.clone(); }
        const t = Math.min(1, since / REEL_MS), away = axis.subVectors(position, by.holder.position).setY(0).normalize(), push = Math.sin(Math.PI * Math.min(1, t * 1.4)) * 0.3;
        moved.set(away.x * push, 0, away.z * push);
        shift(one, moved, turned.setFromAxisAngle(Y, Math.sin(t * 19) * 0.2 * (1 - t)));
        const { mesh, t: age } = caught[i]!, gone = Math.hypot(position.x - mesh.userData.at.x, position.z - mesh.userData.at.z) > 0.2;
        mesh.position.set(position.x + moved.x, position.y + 0.035, position.z + moved.z);
        age.value = Math.min(1, since / SEEN_MS);
        // Whoever is taken away leaves it behind.
        mesh.visible = age.value < 1 && !gone;
        if (mesh.visible || t < 1) seen = true;
      });
      return !!foe || seen;
    },
    /** How far the table jumps now. */
    shake(now: number) {
      const since = now - start - (Math.min(prey.length - 1, Math.max(0, Math.floor((now - start) / STRIKE_MS - STRIKE_HIT))) + STRIKE_HIT) * STRIKE_MS;
      return since < 0 ? 0 : Math.exp(-since / 110) * Math.cos(since / 15) * 0.05;
    },
    involves: frames.involves,
    dispose() {
      frames.dispose();
      for (const one of caught) one?.dispose();
    },
  };
}
