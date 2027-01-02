import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { added } from "@/features/perabel/solo/blocks/arcade/heavens";
import { createPuffs } from "@/features/perabel/solo/blocks/arcade/puffs";

/** How long a planet glows in its cracks before it bursts, how long its pieces fly, and when another one has come near, in seconds. */
const CRACK = .42, FLY = 3.2, BACK = 6.4;
const { smoothstep } = THREE.MathUtils;

/** The crust of a planet or of a lumpy rock in pieces: each has its outside, and sides that go down to the core. `core` is 1 at the deep end of the sides. */
function crust(radius: number, pieces: number, detail: number, seed: number, lumpy: number) {
  const random = seeded(seed), ball = new THREE.IcosahedronGeometry(1, detail).getAttribute("position"), v = new THREE.Vector3();
  const middles = Array.from({ length: pieces }, (_, i) => {
    const y = 1 - 2 * (i + .5) / pieces, turn = i * 2.4 + random() * .7, r = Math.sqrt(1 - y * y);
    return new THREE.Vector3(Math.cos(turn) * r + (random() - .5) * .3, y + (random() - .5) * .3, Math.sin(turn) * r).normalize();
  });
  const place: number[] = [], middle: number[] = [], core: number[] = [], up: number[] = [], owner: number[] = [];
  const shape = (x: number, y: number, z: number) => radius * (1 + lumpy * (.3 * Math.sin(x * 2.7 + seed) * Math.sin(y * 3.1 + seed * 2) + .2 * Math.sin(z * 3.3 + seed * 3) + .1 * Math.sin(x * 7 + seed) * Math.sin(z * 6 + y * 4)));
  const add = (x: number, y: number, z: number, deep: number, own: number, n: THREE.Vector3) => { const r = shape(x, y, z); place.push(x * r * (1 + lumpy * .25), y * r * (1 - lumpy * .2), z * r); middle.push(...middles[own].toArray(), own); core.push(deep); up.push(n.x, n.y, n.z); };
  const faces = ball.count / 3, key = (i: number) => [ball.getX(i), ball.getY(i), ball.getZ(i)].map(n => Math.round(n * 1e4)).join(), sides = new Map<string, number>();
  for (let f = 0; f < faces; f++) {
    v.set(0, 0, 0);
    for (let k = 0; k < 3; k++) v.add(new THREE.Vector3().fromBufferAttribute(ball, f * 3 + k));
    v.normalize();
    let best = 0;
    middles.forEach((each, i) => { if (each.dot(v) > middles[best].dot(v)) best = i; });
    owner.push(best);
    for (let k = 0; k < 3; k++) sides.set(key(f * 3 + k) + "|" + key(f * 3 + (k + 1) % 3), f);
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  for (let f = 0; f < faces; f++) for (let k = 0; k < 3; k++) {
    a.fromBufferAttribute(ball, f * 3 + k);
    add(a.x, a.y, a.z, 0, owner[f], a);
  }
  for (let f = 0; f < faces; f++) for (let k = 0; k < 3; k++) {
    const i = f * 3 + k, j = f * 3 + (k + 1) % 3, beside = sides.get(key(j) + "|" + key(i));
    if (beside === undefined || owner[beside] === owner[f]) continue;
    a.fromBufferAttribute(ball, i); b.fromBufferAttribute(ball, j);
    n.crossVectors(a, b).normalize().negate();
    const deep = .45;
    for (const [p, scale] of [[b, 1], [a, 1], [a, deep], [b, 1], [a, deep], [b, deep]] as const) add(p.x * scale, p.y * scale, p.z * scale, scale < 1 ? 1 : 0, owner[f], n);
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute("position", new THREE.Float32BufferAttribute(place, 3));
  made.setAttribute("normal", new THREE.Float32BufferAttribute(up, 3));
  made.setAttribute("middle", new THREE.Float32BufferAttribute(middle, 4));
  made.setAttribute("core", new THREE.Float32BufferAttribute(core, 1));
  return made;
}

/** What a planet can look like: its colours, and whether it has craters (0), belts of cloud (1), ice and caps (2) or glowing rifts (3). */
const looks = [
  { land: 0xb5643c, low: 0x5a2d20, kind: 0 }, { land: 0xd9c39a, low: 0x8a5f3e, kind: 1 }, { land: 0xa8c8dc, low: 0x3f6a8c, kind: 2 }, { land: 0x54433f, low: 0x1c1517, kind: 3 },
  { land: 0x6f8fd0, low: 0x2c3f86, kind: 1 }, { land: 0x9a948a, low: 0x55504b, kind: 0 }, { land: 0xc9a25a, low: 0x6d4a24, kind: 0 },
], stones = [{ land: 0x9b8f84, low: 0x544c47, kind: 0 }, { land: 0x8a6f5a, low: 0x43342b, kind: 0 }, { land: 0x7c8188, low: 0x3c4047, kind: 0 }];
const between = (from: number, to: number) => from + Math.random() * (to - from), pick = <T,>(all: readonly T[], not?: T) => { const left = all.filter(each => each !== not); return left[Math.floor(Math.random() * left.length)]; };

/** Planets and asteroids behind the board that break apart: an asteroid for every row, a planet for four rows at once or an empty board.
 *  For each one that is gone another one comes near, somewhere else and of another kind. */
export function createRuin(space: THREE.Object3D, detailed: boolean, sun: THREE.Vector3, craters: string) {
  const finish = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>";
  // On an upright screen there is no room beside the board, so they stand behind its glass.
  const narrow = innerWidth < innerHeight;
  const bodies = ([["planet", 10.5, 3], ["planet", 10.5, 8], ["rock", 3, 5], ["rock", 3, 12], ["rock", 3, 21], ["rock", 3, 30]] as const).map(([sort, size, seed], i) => {
    const big = sort === "planet", u = { gap: { value: 0 }, flown: { value: 0 }, heat: { value: 0 }, sun: { value: sun }, land: { value: new THREE.Color() }, low: { value: new THREE.Color() }, radius: { value: size }, kind: { value: 0 }, own0: { value: 0 } };
    const root = new THREE.Group();
    const shell = new THREE.Mesh(crust(size, big ? detailed ? 46 : 30 : detailed ? 18 : 12, big ? detailed ? 9 : 6 : 6, seed, big ? 0 : 1), new THREE.ShaderMaterial({
      uniforms: u, side: THREE.DoubleSide, defines: big ? {} : { ROCK: "" },
      vertexShader: /* glsl */ `
        attribute vec4 middle; attribute float core; uniform float gap, flown, radius; varying vec3 own, up, there; varying float deep;
        vec3 turned(vec3 p, vec3 axis, float by) { return p * cos(by) + cross(axis, p) * sin(by) + axis * dot(axis, p) * (1.0 - cos(by)); }
        void main() {
          own = position; deep = core;
          float luck = fract(sin(middle.w * 12.9898) * 43758.5453), other = fract(luck * 91.7);
          vec3 axis = normalize(vec3(luck - 0.5, other - 0.5, 0.35)), heart = middle.xyz * radius * 0.75;
          // Fast at first, and small pieces of it fly on for ever.
          float far = gap + flown * (0.55 + luck * 1.5), by = flown * (0.7 + other * 2.4), small = 1.0 - smoothstep(0.5 + luck * 0.8, 2.2, flown) ;
          vec3 p = turned((position - heart) * small, axis, by) + heart + middle.xyz * radius * far;
          up = normalize(mat3(modelMatrix) * turned(normal, axis, by));
          vec4 w = modelMatrix * vec4(p, 1.0); there = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 sun, land, low; uniform float heat, radius, kind, own0; varying vec3 own, up, there; varying float deep; ${noise} ${craters}
        void main() {
          vec3 w = own / radius, q = w + own0, n = normalize(up), eye = normalize(cameraPosition - there), color; float glow = 0.0;
          if (dot(n, eye) < 0.0) n = -n;
          float side = smoothstep(0.02, 0.12, deep);
          #ifdef ROCK
          vec3 flat_ = normalize(cross(dFdx(there), dFdy(there))); if (dot(flat_, eye) < 0.0) flat_ = -flat_;
          n = bumped(normalize(mix(n, flat_, 0.55)), there, (craterAt(q * 1.6) * 1.4 + fbm3(q * 4.0) * 0.8) * 0.3 * radius * (1.0 - side));
          color = mix(low, land, smoothstep(0.3, 0.7, fbm3(q * 3.0))) * (0.75 + 0.5 * fbm3(q * 20.0));
          #else
          float high = fbm3(q * 2.6);
          if (kind < 0.5) { n = bumped(n, there, (craterAt(q * 2.6) * 1.2 + craterAt(q * 6.5) * 0.5 + fbm3(q * 7.0) * 0.5) * 0.14 * radius * (1.0 - side)); color = mix(low, land, smoothstep(0.36, 0.64, high)) * (0.78 + 0.45 * fbm3(q * 12.0)); }
          else if (kind < 1.5) { float belt = w.y * 7.0 + (fbm3(vec3(q.xz * 2.0, w.y * 9.0)) - 0.5) * 1.5; color = mix(low, land, smoothstep(0.2, 0.8, noise3(vec3(own0, 3.0, belt)))) * (0.85 + 0.3 * noise3(vec3(q.xz * 1.5, belt * 5.0))); }
          else if (kind < 2.5) { float crack = 1.0 - abs(noise3(q * 5.0 + fbm3(q * 3.0) * 2.0) * 2.0 - 1.0); n = bumped(n, there, (fbm3(q * 5.0) * 0.5 - pow(crack, 12.0) * 0.12) * 0.14 * radius * (1.0 - side)); color = mix(land, low, pow(crack, 9.0) * 0.8 + 0.5 * smoothstep(0.45, 0.7, high)); color = mix(color, vec3(0.86, 0.92, 0.97), smoothstep(0.62, 0.78, abs(w.y) + high * 0.2)); }
          else { float rift = 1.0 - abs(noise3(q * 3.4 + fbm3(q * 4.0) * 1.6) * 2.0 - 1.0); glow = pow(rift, 14.0); n = bumped(n, there, (fbm3(q * 6.0) * 0.7 - glow * 0.2) * 0.14 * radius * (1.0 - side)); color = mix(low, land, high); }
          #endif
          float day = dot(n, sun);
          color *= 0.012 + 1.45 * pow(max(day, 0.0), 0.9);
          color += vec3(1.9, 0.42, 0.06) * glow * (0.7 + 0.3 * fbm3(q * 20.0));
          #ifndef ROCK
          // A thin edge of air on the side of the sun
          if (kind > 0.5) color += land * pow(1.0 - max(dot(normalize(up), eye), 0.0), 3.5) * smoothstep(-0.1, 0.5, dot(normalize(up), sun)) * 0.5;
          #endif
          // The sides glow, most of all deep down, and cool while they fly.
          vec3 fire = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.72, 0.25), deep * (0.6 + 0.4 * noise3(w * 9.0))) * (0.35 + deep * 2.4);
          color = mix(color, fire * (0.05 + heat), side * 0.95 * smoothstep(0.0, 0.04, heat));
          gl_FragColor = vec4(color, 1.0); ${finish}
        }`,
    }));
    // The molten heart, seen through the cracks and gone with the flash
    const heart = new THREE.Mesh(new THREE.SphereGeometry(size * .9, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .36, .08) }));
    const add = (color: THREE.Color) => new THREE.ShaderMaterial({
      uniforms: { color: { value: color }, strength: { value: 0 }, hollow: { value: 0 } }, ...added, side: THREE.DoubleSide,
      vertexShader: "varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec2 at; uniform vec3 color; uniform float strength, hollow; void main() {
        float r = length(at), glow = mix(pow(max(0.0, 1.0 - r), 3.0) * 3.0, smoothstep(0.72, 0.95, r) * smoothstep(1.0, 0.95, r), hollow);
        gl_FragColor = vec4(color * glow * strength, min(0.7, glow * strength * 0.3)); ${finish}
      }`,
    });
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add(new THREE.Color(1, .7, .42))), ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add(new THREE.Color(.55, .8, 1)));
    ring.material.uniforms.hollow.value = 1;
    ring.rotation.set(-1.15, .28, 0);
    root.add(shell, heart, flash, ring);
    flash.visible = ring.visible = heart.visible = false;
    root.traverse(object => { object.userData.moves = true; object.frustumCulled = false; });
    space.add(root);
    return { big, root, shell, heart, flash, ring, u, size, scale: 1, side: i % 2 ? 1 : -1, home: new THREE.Vector3(), from: new THREE.Vector3(), spin: new THREE.Vector3(), look: looks[0] as (typeof looks)[number], t: Infinity, burst: false };
  });
  type Body = (typeof bodies)[number];
  /** Gives a body another place, size and kind, away from the others. */
  function renew(body: Body) {
    const { big, u, home, from, spin, size } = body, others = bodies.filter(each => each !== body && each.big === big && each.home.z);
    body.scale = big ? between(.72, 1.25) : between(.7, 1.35);
    if (narrow) body.scale *= big ? .85 : .6;
    for (let tries = 0; tries < 12; tries++) {
      const side = Math.random() < .5 ? -1 : 1;
      if (narrow) home.set(big ? between(-11, 11) : between(-10, 10), between(-7, 15), big ? between(-66, -50) : between(-40, -28));
      else home.set(side * (big ? between(38, 66) : between(24, 46)), big ? between(2, 32) : between(-12, 26), big ? between(-98, -62) : between(-48, -24));
      if (others.every(each => each.home.distanceTo(home) > (size * 2.4) * (narrow ? .7 : 1.3))) break;
    }
    from.set(Math.sign(home.x || 1) * between(.4, 1), between(-.5, .9), -between(.3, 1)).multiplyScalar(big ? 90 : 46);
    spin.set(between(-1, 1), between(-1, 1), between(-.4, .4)).multiplyScalar(big ? .05 : .32);
    body.look = pick(big ? looks : stones, body.look);
    u.land.value.set(body.look.land); u.low.value.set(body.look.low); u.kind.value = body.look.kind; u.own0.value = between(0, 40);
    u.radius.value = size;
  }
  for (const body of bodies) { renew(body); body.root.position.copy(body.home); body.root.scale.setScalar(body.scale); }

  const dust = createPuffs(space, detailed ? 90 : 44, { rise: 0, drag: .9, swirl: 3, firm: 0, light: 0xffc890, shadow: 0x4a3550 });
  let now = 0;
  const off = new THREE.Vector3(), wander = ({ big, spin, side }: Body) => off.set(Math.sin(now * .07 + spin.x * 90) * (big ? 2.2 : 1.5), Math.sin(now * .09 + spin.y * 70) * (big ? 1.5 : 1.8), side * Math.sin(now * .05) * 2);
  return {
    call(rows: number, perfect: boolean) {
      const great = rows > 3 || perfect, whole = bodies.filter(each => each.big === great && each.t >= BACK).sort(() => Math.random() - .5).slice(0, great ? rows > 3 && perfect ? 2 : 1 : rows);
      whole.forEach((each, i) => { each.t = -i * .22; each.burst = false; });
    },
    /** All of them turn and wander a little, at a time in seconds. */
    drift(seconds: number) {
      now = seconds;
      bodies.forEach(({ shell, spin, t }, i) => { if (t >= BACK || t < 0 || t > FLY) shell.rotation.set(spin.x * seconds + i, spin.y * seconds + i * 2, spin.z * seconds); });
      for (const each of bodies) if (each.t >= BACK) each.root.position.copy(each.home).add(wander(each));
    },
    step(passed: number) {
      let moving = false;
      for (const each of bodies) {
        if (each.t >= BACK) continue;
        moving = true;
        each.t += passed;
        const { t, u, root, shell, heart, flash, ring, size, home, from, scale } = each, flown = Math.max(0, t - CRACK), breaks = smoothstep(t, 0, CRACK);
        if (t >= BACK) { u.gap.value = u.flown.value = u.heat.value = 0; root.scale.setScalar(scale); root.position.copy(home).add(wander(each)); flash.visible = ring.visible = heart.visible = false; shell.visible = true; continue; }
        // After the pieces are gone another one comes near, out of the dark.
        const back = t > FLY;
        if (back && t - passed <= FLY) renew(each);
        shell.visible = back || flown < 2.3;
        root.scale.setScalar(each.scale * (back ? Math.max(.001, smoothstep(t, FLY, BACK - .6)) : 1));
        u.gap.value = back ? 0 : breaks * .07;
        u.flown.value = back ? 0 : 1.55 * (1 - Math.exp(-flown * 1.5)) + flown * .25;
        u.heat.value = back ? 0 : breaks * 1.5 * Math.exp(-flown * 1.1);
        const shake = flown || back ? 0 : breaks * .22;
        root.position.copy(home).add(wander(each)).addScaledVector(from, back ? (1 - smoothstep(t, FLY, BACK)) ** 2 : 0);
        root.position.x += Math.sin(t * 90) * shake; root.position.y += Math.cos(t * 77) * shake;
        heart.visible = t > 0 && flown < .22;
        heart.scale.setScalar(1 + flown * 2);
        heart.material.color.setRGB(2.2, .8, .2).multiplyScalar(breaks);
        flash.visible = t > 0 && flown < 1;
        flash.scale.setScalar(size * (1.6 + flown * 6));
        flash.material.uniforms.strength.value = flown ? 2.6 * Math.exp(-flown * 4.5) : breaks * .5;
        ring.visible = flown > 0 && flown < 1.4;
        ring.scale.setScalar(size * (1 + 6.5 * (1 - Math.exp(-flown * 2.2))));
        ring.material.uniforms.strength.value = .6 * Math.max(0, 1 - flown / 1.4) ** 1.6;
        if (flown && !each.burst) {
          each.burst = true;
          const reach = size * scale, { x: hx, y: hy, z: hz } = root.position;
          for (let i = 0; i < (detailed ? 44 : 22) * (each.big ? 1 : .4); i++) {
            const a = Math.random() * 6.283, y = Math.random() * 2 - 1, r = Math.sqrt(1 - y * y), fast = (7 + Math.random() * 15) * (each.big ? 1 : .5), x = Math.cos(a) * r, z = Math.sin(a) * r;
            dust.add({ x: hx + x * reach * .6, y: hy + y * reach * .6, z: hz + z * reach * .6, vx: x * fast, vy: y * fast, vz: z * fast, size: (1.8 + Math.random() * 2.6) * (each.big ? 1 : .45), grown: 2.6, wait: Math.random() * .08, life: 1.1 + Math.random() * 1.1, thick: .34, tone: new THREE.Color(1.5, .72 + Math.random() * .3, .42) });
          }
        }
      }
      if (dust.step(passed)) moving = true;
      return moving;
    },
  };
}
