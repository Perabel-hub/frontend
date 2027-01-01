import * as THREE from "three";
import { NOISE } from "@/features/perabel/games/table-game/scene/cloth";
import type { Arrival } from "@/features/perabel/games/table-game/scene/entry";
import { ENTRY_MS, SWALLOW_MS, type Burst } from "@/features/perabel/games/table-game/things";
import { leaf } from "@/features/perabel/games/table/stage/shapes";

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), turned = new THREE.Quaternion();
const smooth = (t: number) => t * t * (3 - 2 * t), part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const OUT = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";

/** A flat picture on the table, drawn by a formula of the place `p`, its distance `r` from the middle, `grow`, `time` and `hit`. */
export function createPool(on: THREE.Object3D, x: number, z: number, wide: number, look: string) {
  const grow = { value: 0 }, time = { value: 0 }, fade = { value: 1 }, hit = { value: 0 };
  const material = new THREE.ShaderMaterial({
    uniforms: { grow, time, fade, hit }, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 spot; void main() { spot = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float grow, time, fade, hit; varying vec2 spot;\n${NOISE}\nvoid main() { vec2 p = (spot - 0.5) * ${wide.toFixed(1)}; float r = length(p), way = atan(p.y, p.x), a = 0.0; vec3 color = vec3(0.0);${look}\n if (a * fade < 0.01) discard; gl_FragColor = vec4(color, clamp(a * fade, 0.0, 1.0));${OUT}}`,
  });
  material.userData.own = true;
  const mesh = new THREE.Mesh(leaf(wide, wide, wide / 2 - 0.01), material);
  mesh.position.set(x, 0.012, z);
  // Plates are see-through at their edges, and the ones at the far side would vanish below a picture that is painted later.
  mesh.renderOrder = -1;
  on.add(mesh);
  return { grow, time, fade, hit, dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); material.dispose(); } };
}
/** Black water that turns into a hole. */
const MAELSTROM = `
  float wide = 2.3 * grow, rag = (smoke(p * 1.6 + time * 0.3) - 0.5) * 0.6, edge = wide - r + rag, turn = time * 4.5;
  float arms = 0.5 + 0.5 * sin(way * 4.0 + 9.0 / (r + 0.35) + turn + smoke(p * 2.0) * 3.0), foam = pow(arms * smoke(vec2(way * 2.0 + turn * 0.5, r * 4.0 + time)), 2.0) * 2.4;
  color = mix(vec3(0.0, 0.004, 0.008), vec3(0.004, 0.05, 0.07), smoothstep(0.1, 1.9, r)) + vec3(0.12, 0.42, 0.45) * foam * smoothstep(0.3, 1.6, r) * 0.45;
  color = mix(color, vec3(0.45, 0.72, 0.75), smoothstep(0.3, 0.0, edge) * 0.45);
  a = smoothstep(0.0, 0.2, edge) * 0.96;`;
/** Waves that run out over the whole table, and a pool where the whale went down. */
const SURF = `
  float front = grow * 5.6, rag = (smoke(p * 1.3 + time * 0.4) - 0.5) * 0.7, d = r + rag;
  for (int i = 0; i < 3; i++) { float one = front - float(i) * 0.95, w = exp(-pow((d - one) * (3.4 - float(i) * 0.5), 2.0)) * step(0.05, one); a = max(a, w * (1.0 - float(i) * 0.25)); }
  float froth = smoke(p * 6.0 + time), pool = smoothstep(0.0, 0.3, 1.9 * smoothstep(0.0, 0.25, grow) - d) * 0.75, wave = 0.5 + 0.5 * sin(r * 9.0 - time * 10.0);
  color = mix(vec3(0.05, 0.42, 0.6), vec3(0.95, 1.0, 1.0), clamp(a * (0.5 + froth) + wave * froth * 0.5, 0.0, 1.0));
  a = max(a * (0.55 + froth * 0.5), pool);`;

/** Arms of a kraken that stand in a ring, grow out of the table and curl inwards. */
function createArms(on: THREE.Object3D, x: number, z: number, count: number, ring: number, tall: number) {
  const grow = { value: 0 }, curl = { value: 0.4 }, time = { value: 0 }, shape = new THREE.CylinderGeometry(1, 1, 1, 12, 36, true).translate(0, 0.5, 0), all = new THREE.Group();
  const material = new THREE.ShaderMaterial({
    uniforms: { grow, curl, time },
    vertexShader: `uniform float grow, curl, time; varying vec3 side; varying vec2 along; varying float inner;
void main() {
  float s = position.y, seed = modelMatrix[3][0] * 3.1 + modelMatrix[3][2] * 5.7, far = ${tall.toFixed(2)} * grow * (0.85 + 0.25 * sin(seed * 2.0));
  float bend = curl * (0.85 + 0.3 * sin(seed)) + 0.35 * sin(time * 3.2 + seed), b = abs(bend) < 0.01 ? 0.01 : bend, turn = b * s * s, mean = b * s * s / 3.0;
  // The middle of the arm leans more and more towards the x axis, which points to the card.
  vec3 mid = vec3(sin(mean) * s, cos(mean) * s, 0.0) * far; mid.z += sin(s * 7.0 - time * 5.0 + seed) * 0.13 * s * grow;
  vec3 front = vec3(cos(turn), -sin(turn), 0.0); float thick = (0.2 * pow(1.0 - s, 0.75) + 0.018) * smoothstep(0.0, 0.3, grow);
  vec3 out1 = front * position.x + vec3(0.0, 0.0, 1.0) * position.z;
  side = normalize((modelMatrix * vec4(out1, 0.0)).xyz); inner = position.x; along = vec2(s, atan(position.z, position.x));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(mid + out1 * thick, 1.0);
}`,
    fragmentShader: `varying vec3 side; varying vec2 along; varying float inner;\n${NOISE}
void main() {
  float light = 0.42 + 0.58 * clamp(dot(normalize(side), normalize(vec3(0.35, 0.9, 0.45))), 0.0, 1.0), belly = smoothstep(0.35, 0.75, inner);
  vec3 skin = mix(vec3(0.1, 0.008, 0.035), vec3(0.3, 0.035, 0.06), smoke(vec2(along.x * 16.0, along.y * 2.5)));
  vec2 cup = vec2(fract(along.x * 15.0) - 0.5, (abs(along.y) - 0.34) * 1.9); float ring = length(cup);
  vec3 under = mix(vec3(0.72, 0.36, 0.28), vec3(0.16, 0.03, 0.04), smoothstep(0.24, 0.17, ring)); under = mix(under, vec3(0.9, 0.62, 0.5), smoothstep(0.36, 0.3, ring) * smoothstep(0.18, 0.25, ring));
  float wet = pow(clamp(dot(normalize(side), normalize(vec3(0.1, 0.8, 0.6))), 0.0, 1.0), 24.0);
  gl_FragColor = vec4(mix(skin, under, belly) * light * 1.15 + wet * 0.45, 1.0);${OUT}}`,
  });
  material.userData.own = true;
  for (let i = 0; i < count; i++) {
    const a = (i + 0.35) / count * Math.PI * 2, arm = new THREE.Mesh(shape, material);
    arm.position.set(Math.cos(a) * ring, 0, Math.sin(a) * ring);
    arm.rotation.y = Math.PI - a;
    arm.frustumCulled = false;
    all.add(arm);
  }
  all.position.set(x, 0, z);
  on.add(all);
  return { grow, curl, time, all, dispose() { all.removeFromParent(); shape.dispose(); material.dispose(); } };
}

/** The kraken reaches out of black water around its card, lifts it up and beats it down onto the table. */
export function createKraken(on: THREE.Object3D, to: THREE.Vector3, turnTo: THREE.Quaternion, start: number, burst: (burst: Omit<Burst, "id">) => void): Arrival {
  const pool = createPool(on, to.x, to.z, 6.4, MAELSTROM), arms = createArms(on, to.x, to.z, 7, 1.12, 2.5), long = ENTRY_MS.kraken, AFTER = 1300;
  let landed = false, wet = false;
  return {
    get lies() { return landed; },
    step(now, card) {
      const ms = now - start, t = Math.min(1, Math.max(0, ms / long)), end = part(ms, long, long + AFTER), time = Math.max(0, ms) / 1000;
      const back = 1 - smooth(part(end, 0.4, 1));
      pool.time.value = arms.time.value = time;
      pool.grow.value = smooth(part(t, 0, 0.35)) * (0.35 + 0.65 * back);
      pool.fade.value = 1 - part(end, 0.8, 1);
      arms.grow.value = Math.max(0.001, smooth(part(t, 0.1, 0.5)) * back);
      arms.all.visible = arms.grow.value > 0.01;
      // They open wide, and strike inwards together.
      arms.curl.value = 0.5 - 0.9 * smooth(part(t, 0.4, 0.72)) + 2.9 * part(t, 0.78, 1) ** 3 - 1.3 * smooth(end);
      if (landed) return end < 1 ? "after" : "over";
      if (!wet && t > 0.14) { wet = true; burst({ x: to.x, z: to.z, y: 0.15, look: "splash", much: 1 }); }
      const up = smooth(part(t, 0.18, 0.6)), fall = part(t, 0.8, 1) ** 2.2;
      card.position.copy(to);
      card.position.y = to.y - 1.8 * (1 - up) + 2.1 * up * (1 - fall) + (t < 0.18 ? -1 : 0);
      card.quaternion.copy(turnTo).premultiply(turned.setFromAxisAngle(X, 0.7 * up * (1 - fall))).multiply(turned.setFromAxisAngle(Y, Math.sin(time * 7) * 0.22 * (1 - fall)));
      card.scale.setScalar(1 + 0.3 * up * (1 - fall));
      if (t < 1) return "way";
      landed = true;
      card.scale.setScalar(1);
      burst({ x: to.x, z: to.z, y: 0.15, look: "splash", much: 1.3 });
      return "land";
    },
    shake(now) { const t = (now - start - long) / 1000; return !landed ? 0 : Math.exp(-t * 7) * Math.cos(t * 58) * 0.12; },
    dispose() { pool.dispose(); arms.dispose(); },
  };
}

/** At the end of its trick the kraken drags all these cards down: each one turns into the hole and is gone. */
export function createSwallow(on: THREE.Object3D, cards: THREE.Object3D[], at: { x: number; z: number }, start: number, burst: (burst: Omit<Burst, "id">) => void) {
  const pool = createPool(on, at.x, at.z, 6.4, MAELSTROM), arms = createArms(on, at.x, at.z, 8, 1.35, 2.9), sides = cards.map(({ position }) => ({ a: Math.atan2(position.z - at.z, position.x - at.x), r: Math.hypot(position.x - at.x, position.z - at.z) }));
  let wet = false;
  return {
    step(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / SWALLOW_MS)), time = Math.max(0, now - start) / 1000;
      pool.time.value = arms.time.value = time + 2;
      pool.grow.value = smooth(part(t, 0, 0.25)) * (1 - smooth(part(t, 0.82, 1)));
      arms.grow.value = Math.max(0.001, smooth(part(t, 0.05, 0.3)) * (1 - smooth(part(t, 0.72, 0.95))));
      arms.all.visible = arms.grow.value > 0.01;
      arms.curl.value = -0.6 + 3 * smooth(part(t, 0.25, 0.7));
      cards.forEach((card, i) => {
        const gone = smooth(part(t, 0.12 + i * 0.03, 0.66 + i * 0.03)), { a, r } = sides[i], way = a + gone * gone * 4.4, far = r * (1 - gone);
        card.position.x = at.x + Math.cos(way) * far;
        card.position.z = at.z + Math.sin(way) * far;
        card.position.y += (0.25 + i * 0.02 - gone * gone * 0.5 - card.position.y) * part(t, 0.05, 0.25);
        card.rotation.y += 0.02 + gone * 0.16;
        card.scale.setScalar(Math.max(0.001, 1 - part(gone, 0.55, 1)));
      });
      if (!wet && t > 0.68) { wet = true; burst({ x: at.x, z: at.z, y: 0.15, look: "splash", much: 1.4 }); }
      return t < 1;
    },
    shake: (now: number) => { const t = (now - start) / SWALLOW_MS; return t > 0.2 && t < 0.8 ? Math.sin(now / 21) * 0.016 : 0; },
    involves: (holder: THREE.Object3D) => cards.includes(holder),
    dispose() { pool.dispose(); arms.dispose(); },
  };
}

/** How thick the whale is, from its blunt head to its tail. */
const BODY = [0, 0.3, 0.42, 0.49, 0.52, 0.52, 0.49, 0.44, 0.37, 0.29, 0.21, 0.14, 0.09, 0.06];
const LONG = 3.3;
function createWhaleBody() {
  const time = { value: 0 }, all = new THREE.Group();
  const material = new THREE.ShaderMaterial({
    uniforms: { time }, side: THREE.DoubleSide,
    // The head is at x = 0 and the tail at x = -LONG, and the tail beats up and down.
    vertexShader: `uniform float time; varying vec3 side, place;
void main() { vec3 at = position; float s = clamp(-at.x / ${LONG.toFixed(1)}, 0.0, 1.2); at.y += sin(time * 6.0 - s * 2.6) * 0.34 * s * s - s * s * 0.35; place = position; side = normalize((modelMatrix * vec4(normal, 0.0)).xyz); gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0); }`,
    fragmentShader: `varying vec3 side, place;\n${NOISE}
void main() {
  vec3 n = normalize(side); if (!gl_FrontFacing) n = -n;
  float s = -place.x / ${LONG.toFixed(1)}, light = 0.34 + 0.62 * clamp(dot(n, normalize(vec3(0.3, 0.9, 0.5))), 0.0, 1.0), low = smoothstep(0.02, -0.16, place.y);
  vec3 skin = mix(vec3(0.5, 0.66, 0.8), vec3(0.92, 0.97, 1.0), smoke(place.xy * 2.6 + place.z));
  float folds = smoothstep(0.3, 0.75, abs(fract(atan(place.z, -place.y) * 5.2) - 0.5) * 2.0) * low * smoothstep(0.62, 0.5, s) * smoothstep(0.02, 0.1, s);
  skin = mix(skin, vec3(0.16, 0.3, 0.42), folds * 0.8);
  float mouth = smoothstep(0.022, 0.008, abs(place.y + 0.06 + s * 0.35)) * step(s, 0.3) * step(0.02, s); skin = mix(skin, vec3(0.2, 0.3, 0.38), mouth);
  float eye = length(vec2(place.x + 0.98, place.y - 0.03)); skin = mix(skin, vec3(0.04, 0.06, 0.09), smoothstep(0.07, 0.05, eye)); skin = mix(skin, vec3(1.0), smoothstep(0.02, 0.012, length(vec2(place.x + 0.96, place.y - 0.05))));
  gl_FragColor = vec4(skin * light + pow(clamp(dot(n, normalize(vec3(0.0, 0.85, 0.5))), 0.0, 1.0), 20.0) * 0.25, 1.0);${OUT}}`,
  });
  material.userData.own = true;
  const smoothBody = new THREE.CatmullRomCurve3(BODY.map((r, i) => new THREE.Vector3(r, i / (BODY.length - 1) * LONG, 0))).getPoints(40).map(({ x, y }) => new THREE.Vector2(Math.max(0, x), y));
  const body = new THREE.LatheGeometry(smoothBody, 28).rotateZ(Math.PI / 2);
  const lobe = new THREE.Shape();
  lobe.moveTo(0.1, 0); lobe.quadraticCurveTo(-0.1, 0.5, -0.62, 0.86); lobe.quadraticCurveTo(-0.5, 0.4, -0.34, 0);
  lobe.quadraticCurveTo(-0.5, -0.4, -0.62, -0.86); lobe.quadraticCurveTo(-0.1, -0.5, 0.1, 0);
  const tail = new THREE.ShapeGeometry(lobe, 10).rotateX(-Math.PI / 2).translate(-LONG + 0.02, 0, 0);
  const fin = (side: number) => new THREE.SphereGeometry(1, 16, 10).scale(0.2, 0.035, 0.5).rotateY(side * 0.7).rotateX(side * 0.45).translate(-1.3, -0.24, side * 0.72);
  const back = new THREE.ConeGeometry(0.13, 0.26, 12).scale(1.3, 1, 0.3).rotateZ(0.5).translate(-2.25, 0.34, 0);
  const shapes = [body, tail, fin(1), fin(-1), back];
  for (const shape of shapes) { const mesh = new THREE.Mesh(shape, material); mesh.frustumCulled = false; all.add(mesh); }
  return { all, time, dispose() { all.removeFromParent(); for (const shape of shapes) shape.dispose(); material.dispose(); } };
}

/** The white whale leaps over the table and dives. Its wave runs over every card, and its own card is thrown down by the splash. */
export function createWhale(on: THREE.Object3D, to: THREE.Vector3, turnTo: THREE.Quaternion, start: number, burst: (burst: Omit<Burst, "id">) => void): Arrival {
  const whale = createWhaleBody(), surf = createPool(on, to.x, to.z, 11, SURF), long = ENTRY_MS.whale, AFTER = 1300;
  // It leaps towards the side that has more room.
  const side = to.x > 0.2 ? -1 : 1, from = to.x - side * 2.7, far = 4.9;
  let landed = false, out = false;
  on.add(whale.all);
  whale.all.scale.setScalar(1.3);
  return {
    get lies() { return landed; },
    step(now, card) {
      const ms = now - start, t = Math.min(1, Math.max(0, ms / long)), end = part(ms, long, long + AFTER), a = part(ms / long, 0, 1.3), time = Math.max(0, ms) / 1000;
      // Along an arc, nose first, until the tail is under the table as well.
      const way = -0.16 + a * 1.62, x = from + side * far * way, y = 2.9 * (1 - (2 * way - 1) ** 2) - 0.25, slope = Math.atan2(2.9 * -4 * (2 * way - 1), far);
      whale.all.position.set(x, y, to.z - 0.55);
      whale.all.quaternion.copy(turned.setFromAxisAngle(Y, side > 0 ? 0 : Math.PI)).multiply(turned.setFromAxisAngle(Z, slope));
      whale.time.value = time;
      whale.all.visible = a > 0 && a < 1;
      surf.time.value = time;
      surf.grow.value = part(ms, long * 0.8, long + AFTER) ** 0.8;
      surf.fade.value = 1 - smooth(part(end, 0.45, 1));
      if (landed) return end < 1 ? "after" : "over";
      if (!out && t > 0.1) { out = true; burst({ x: from, z: to.z - 0.5, y: 0.15, look: "splash", much: 1.5 }); }
      const fall = part(t, 0.5, 1);
      card.position.copy(to);
      card.position.y = fall ? to.y + 2.6 * (1 - fall * fall) + Math.sin(Math.PI * fall) * 0.7 : -3;
      card.quaternion.copy(turnTo).premultiply(turned.setFromAxisAngle(X, (1 - fall) * 2.2)).multiply(turned.setFromAxisAngle(Y, (1 - fall) * 1.1));
      card.scale.setScalar(0.5 + 0.5 * part(t, 0.5, 0.7));
      if (t < 1) return "way";
      landed = true;
      card.scale.setScalar(1);
      burst({ x: to.x, z: to.z, y: 0.15, look: "splash", much: 1.3 });
      burst({ x: from + side * far, z: to.z - 0.5, y: 0.15, look: "splash", much: 1.5 });
      return "land";
    },
    shake(now) { const t = (now - start - long) / 1000; return !landed ? 0 : Math.exp(-t * 5) * Math.cos(t * 40) * 0.1; },
    dispose() { whale.dispose(); surf.dispose(); },
  };
}
