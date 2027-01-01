import * as THREE from "three";
import { createPool } from "@/features/perabel/games/table-game/scene/beasts";
import type { Arrival } from "@/features/perabel/games/table-game/scene/entry";
import { createCatch, createFrames, type Fighter } from "@/features/perabel/games/table-game/scene/strike";
import { NOISE } from "@/features/perabel/games/table-game/scene/cloth";
import { ACROSS, CARD_TABLE, ENTRY_MS, SIREN_HIT, SIREN_MS, type Burst } from "@/features/perabel/games/table-game/things";

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), turned = new THREE.Quaternion(), more = new THREE.Quaternion(), moved = new THREE.Vector3();
const smooth = (t: number) => t * t * (3 - 2 * t), part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
/** Wide enough to reach every corner of the table from any place on it. */
const ALL = 19;
/** Keeps a picture that is larger than the table on its cloth. */
const onTable = (x: number, z: number) => `\n  vec2 cloth = vec2(${(ACROSS / 2 - 0.06).toFixed(2)}, ${(CARD_TABLE.deep / 2 - 0.06).toFixed(2)}) - abs(vec2(p.x + ${x.toFixed(3)}, ${z.toFixed(3)} - p.y)); a *= smoothstep(0.0, 0.12, min(cloth.x, cloth.y));`;

/** Night falls over a black sea, two eyes glow up through it, and it is torn open where he comes down. */
const ABYSS = `
  float rag = (smoke(p * 0.9 + time * 0.25) - 0.5) * 1.8, edge = grow * 11.0 - r + rag, swell = smoke(p * 0.8 + vec2(time * 0.35, -time * 0.5)), fine = smoke(p * 2.6 + vec2(-time * 0.7, time * 0.4) + swell * 2.0);
  float crest = pow(1.0 - abs(fine * 2.0 - 1.0), 7.0) * smoothstep(0.35, 0.75, swell), ring = sin(r * 7.0 - time * 7.0) * exp(-r * 0.9) * smoothstep(0.1, 0.5, grow);
  color = mix(vec3(0.0, 0.002, 0.006), vec3(0.004, 0.028, 0.05), swell) + vec3(0.1, 0.3, 0.36) * crest * 0.55 + vec3(0.06, 0.2, 0.24) * max(0.0, ring);
  vec2 eye = vec2(abs(p.x) - 0.3, p.y - 0.1 - abs(p.x) * 0.25) * vec2(1.0, 1.7); float stare = smoothstep(0.1, 0.45, grow) * (1.0 - smoothstep(0.75, 0.95, grow));
  color += (vec3(1.0, 0.12, 0.02) * exp(-dot(eye, eye) * 26.0) * 1.6 + vec3(1.0, 0.75, 0.3) * exp(-dot(eye, eye) * 150.0) * 1.6 + vec3(0.35, 0.02, 0.0) * exp(-r * r * 1.5)) * stare;
  float front = (1.0 - exp(-hit * 4.5)) * 8.5, blast = exp(-pow((r - front) * 1.7, 2.0)) * step(0.001, hit) * (1.0 - hit);
  color += (vec3(1.0, 0.22, 0.04) * (0.5 + fine) + vec3(1.0, 0.8, 0.5) * pow(blast, 4.0)) * blast;
  a = smoothstep(0.0, 1.1, edge) * 0.95 * mix(1.0, smoothstep(-0.3, 0.9, r - front * 0.92 + rag * 0.5), step(0.001, hit)); a = max(a, blast);`;

/** The Skull King rises slowly out of the dark sea, hangs there dripping, and comes down with all his weight. */
export function createAbyss(on: THREE.Object3D, to: THREE.Vector3, turnTo: THREE.Quaternion, start: number, burst: (burst: Omit<Burst, "id">) => void): Arrival {
  const sea = createPool(on, to.x, to.z, ALL, ABYSS + onTable(to.x, to.z)), long = ENTRY_MS.abyss, AFTER = 1100;
  let landed = false, drops = 0;
  return {
    get lies() { return landed; },
    step(now, card) {
      const ms = now - start, t = Math.min(1, Math.max(0, ms / long)), end = part(ms, long, long + AFTER), time = Math.max(0, ms) / 1000;
      sea.time.value = time;
      sea.grow.value = smooth(part(t, 0, 0.42));
      sea.hit.value = end;
      sea.fade.value = 1 - smooth(part(end, 0.6, 1));
      if (landed) return end < 1 ? "after" : "over";
      // First the crown breaks through, then water runs off him while he goes on rising.
      if (drops < 5 && t > 0.38 + drops * 0.085) { burst({ x: to.x, z: to.z, y: 0.15, look: "splash", much: drops ? 0.35 : 1.5 }); drops++; }
      const up = smooth(part(t, 0.3, 0.78)), fall = part(t, 0.87, 1) ** 2.2, shiver = Math.sin(time * 75) * 0.025 * part(t, 0.7, 0.85) * (1 - fall);
      card.position.copy(to);
      card.position.y = to.y - 2 + 4.3 * up - (2.3 - 2 * (1 - up)) * fall + (t < 0.3 ? -1 : 0);
      card.quaternion.copy(turnTo).premultiply(turned.setFromAxisAngle(X, (1.05 - 0.35 * up + shiver) * (1 - fall))).multiply(turned.setFromAxisAngle(Y, Math.sin(time * 2.6) * 0.16 * (1 - fall)));
      card.scale.setScalar(1 + 0.6 * up * (1 - fall));
      if (t < 1) return "way";
      landed = true;
      card.scale.setScalar(1);
      burst({ x: to.x, z: to.z, y: 0.15, look: "splash", much: 1.2 });
      burst({ x: to.x, z: to.z, look: "sparks", tone: "#ff2414", much: 1.6 });
      return "land";
    },
    shake(now) {
      const t = (now - start - long) / 1000, rise = part((now - start) / long, 0.1, 0.5);
      return landed ? Math.exp(-t * 7) * Math.cos(t * 60) * 0.15 : rise > 0 && rise < 1 ? Math.sin(now / 17) * 0.012 * rise : 0;
    },
    dispose() { sea.dispose(); },
  };
}

/** Rings of a song that run out from the siren, and then a wave that breaks over the whole table. */
const SONG = `
  float sing = smoothstep(0.0, 0.15, grow) * (1.0 - smoothstep(0.0, 0.25, hit)), wobble = (smoke(p * 1.2 + time * 0.5) - 0.5) * 0.5;
  float rings = pow(0.5 + 0.5 * cos((r + wobble * 0.5) * 5.2 - time * 9.0), 9.0) * smoothstep(grow * 9.0, grow * 9.0 - 1.5, r) * exp(-r * 0.16);
  float glitter = step(0.985, speck(floor(p * 9.0) + floor(time * 7.0))) * rings, water = smoke(p * 1.8 + vec2(time * 0.6, -time * 0.4));
  color = mix(vec3(0.0, 0.16, 0.24), mix(vec3(0.15, 0.85, 0.9), vec3(1.0, 0.86, 0.45), smoothstep(0.35, 0.7, water)), rings) + glitter * 2.0;
  a = sing * max(rings * 0.85, 0.45 * smoothstep(grow * 9.0, grow * 9.0 - 3.0, r));
  float front = hit * 9.5, d = r + wobble * 1.4, crest = exp(-pow((d - front) * 2.2, 2.0)) * step(0.001, hit), tail = smoothstep(front - 3.2, front, d) * step(d, front);
  float froth = smoke(p * 5.0 + time * 2.0), body = max(crest, tail * 0.75) * (1.0 - smoothstep(0.55, 1.0, hit));
  color = mix(color, mix(vec3(0.02, 0.36, 0.5), vec3(0.95, 1.0, 1.0), clamp(crest * 1.1 + pow(froth, 2.0) * tail * 1.6, 0.0, 1.0)), step(0.001, body) * clamp(body * 2.0, 0.0, 1.0));
  a = max(a, body);`;

/** A column of water that carries her, from the table up to `high`. */
function createSpout(on: THREE.Object3D, x: number, z: number) {
  const high = { value: 0.001 }, time = { value: 0 }, shape = new THREE.CylinderGeometry(1, 1, 1, 28, 20, true).translate(0, 0.5, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { high, time }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float high, time; varying vec2 spot; varying float rim;
void main() {
  spot = uv; float s = position.y, a = uv.x * 6.2831853, wide = mix(0.95, 0.42, smoothstep(0.0, 0.45, s)) + 0.16 * smoothstep(0.75, 1.0, s) + sin(a * 3.0 + s * 9.0 - time * 12.0) * 0.045;
  vec3 at = vec3(position.x * wide, s * high, position.z * wide); vec4 seen = modelViewMatrix * vec4(at, 1.0); rim = abs(normalize((modelViewMatrix * vec4(position.x, 0.0, position.z, 0.0)).xyz).z); gl_Position = projectionMatrix * seen;
}`,
    fragmentShader: `uniform float high, time; varying vec2 spot; varying float rim;\n${NOISE}
void main() {
  float a = spot.x * 6.2831853, flow = smoke(vec2(sin(a + spot.y * 3.0) * 1.6 + spot.y * 2.0, cos(a + spot.y * 3.0) * 1.6 - spot.y * 5.0 + time * 4.0)), foam = smoothstep(0.55, 0.8, flow) + smoothstep(0.2, 0.0, spot.y) * 0.6 + smoothstep(0.85, 1.0, spot.y) * 0.7;
  gl_FragColor = vec4(mix(vec3(0.03, 0.42, 0.56), vec3(0.92, 1.0, 1.0), clamp(foam, 0.0, 1.0)), clamp(0.5 + foam * 0.4 + (1.0 - rim) * 0.35, 0.0, 0.95) * smoothstep(0.02, 0.3, high));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  material.userData.own = true;
  const mesh = new THREE.Mesh(shape, material);
  mesh.position.set(x, 0.01, z);
  mesh.frustumCulled = false;
  on.add(mesh);
  return { mesh, high, time, dispose() { mesh.removeFromParent(); shape.dispose(); material.dispose(); } };
}

/** The mermaid is carried up by the water and sings. The others are drawn to her as in a dream, until her wave breaks over all of them. */
export function createSiren(on: THREE.Object3D, by: Fighter, prey: Fighter[], start: number, burst: (burst: Omit<Burst, "id">) => void, land: () => void) {
  const { shift, rest, ...frames } = createFrames([by, ...prey]), whirls: (ReturnType<typeof createCatch> & { x: number; z: number })[] = [];
  /** Where she lies is only known once she has come down. */
  function begin({ x, z }: THREE.Vector3) {
    burst({ x, z, y: 0.15, look: "splash", much: 1.2 });
    return { x, z, song: createPool(on, x, z, ALL, SONG + onTable(x, z)), spout: createSpout(on, x, z) };
  }
  let water: ReturnType<typeof begin> | null = null;
  return {
    step(now: number) {
      const ms = now - start, time = ms / 1000, after = ms - SIREN_HIT;
      const up = smooth(part(ms, 0, 480)) * (1 - smooth(part(ms, SIREN_HIT + 250, SIREN_MS - 50))), high = 1.5 * up;
      if (ms < 0) return true;
      const { x, z, song, spout } = water ??= begin(by.holder.position);
      song.time.value = spout.time.value = time;
      song.grow.value = part(ms, 0, SIREN_HIT);
      song.hit.value = part(after, 0, SIREN_MS - SIREN_HIT);
      spout.high.value = Math.max(0.001, high);
      spout.mesh.visible = high > 0.02;
      // She leans back towards the player and sways with her song.
      if (ms < SIREN_MS) shift(by, moved.set(Math.sin(time * 5) * 0.07 * up, high, 0), turned.setFromAxisAngle(X, 0.62 * up).multiply(more.setFromAxisAngle(Z, Math.sin(time * 5) * 0.09 * up)));
      else rest(by);
      if (after >= 0 && !whirls.length) {
        land();
        for (const { holder: { position: at }, w } of prey) { whirls.push({ ...createCatch("swirl", on, w), x: at.x, z: at.z }); burst({ x: at.x, z: at.z, look: "splash", much: 0.9 }); }
      }
      prey.forEach((one, i) => {
        const { position } = one.holder, dx = x - position.x, dz = z - position.z, far = Math.hypot(dx, dz) || 1;
        const drawn = smooth(part(ms, 260 + i * 90, SIREN_HIT - 80)), back = after < 0 ? 0 : 1 - (1 - part(after, 0, 420)) ** 3, near = Math.min(0.55, far * 0.25) * drawn * (1 - back) - Math.sin(Math.PI * part(after, 0, 620)) * 0.28;
        const lift = (0.4 + Math.sin(time * 4 + i * 2) * 0.08) * drawn * (1 - part(after, 0, 160)), sway = Math.sin(time * 6 + i * 2.1) * 0.16 * drawn * (1 - back) + Math.sin(part(after, 0, 620) * 19) * 0.22 * (1 - part(after, 0, 620)) * Number(after > 0);
        if (ms < SIREN_MS) shift(one, moved.set(dx / far * near, lift, dz / far * near), turned.setFromAxisAngle(Y, sway).multiply(more.setFromAxisAngle(Z, Math.sin(time * 4.4 + i) * 0.12 * drawn * (1 - back))));
        else rest(one);
        const whirl = whirls[i];
        if (!whirl) return;
        whirl.mesh.position.set(position.x + moved.x, position.y + 0.035, position.z + moved.z);
        whirl.t.value = part(after, 0, 1500);
        // Whoever is taken away leaves it behind.
        whirl.mesh.visible = after < 1500 && Math.hypot(position.x - whirl.x, position.z - whirl.z) < 0.2;
      });
      return after < 1500;
    },
    shake(now: number) { const since = now - start - SIREN_HIT; return since < 0 ? 0 : Math.exp(-since / 190) * Math.cos(since / 20) * 0.1; },
    involves: frames.involves,
    dispose() { frames.dispose(); water?.song.dispose(); water?.spout.dispose(); for (const one of whirls) one.dispose(); },
  };
}
