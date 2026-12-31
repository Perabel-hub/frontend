import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { createPuffs } from "@/features/perabel/solo/blocks/arcade/puffs";

/** How long a planet glows in its cracks before it bursts, how long its pieces fly, and when it stands there again, in seconds. */
const CRACK = .42, FLY = 3.2, BACK = 5;
const METEORS = 26, METEOR_LIFE = 1.5;
const { smoothstep } = THREE.MathUtils;

/** The crust of a planet in pieces: each has its outside, and sides that go down to the core. `core` is 1 at the deep end of the sides. */
function crust(radius: number, pieces: number, detail: number, seed: number) {
  const random = seeded(seed), ball = new THREE.IcosahedronGeometry(1, detail).getAttribute("position"), v = new THREE.Vector3();
  const middles = Array.from({ length: pieces }, (_, i) => {
    const y = 1 - 2 * (i + .5) / pieces, turn = i * 2.4 + random() * .7, r = Math.sqrt(1 - y * y);
    return new THREE.Vector3(Math.cos(turn) * r + (random() - .5) * .3, y + (random() - .5) * .3, Math.sin(turn) * r).normalize();
  });
  const place: number[] = [], middle: number[] = [], core: number[] = [], up: number[] = [], owner: number[] = [];
  const add = (x: number, y: number, z: number, deep: number, own: number, n: THREE.Vector3) => { place.push(x * radius, y * radius, z * radius); middle.push(...middles[own].toArray(), own); core.push(deep); up.push(n.x, n.y, n.z); };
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

/** Planets that break apart whenever rows are cleared, while meteors fall behind the board. */
export function createRuin(space: THREE.Object3D, detailed: boolean, sun: THREE.Vector3) {
  const finish = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>";
  const light = (color: number, strength: number) => ({ value: new THREE.Color(color).multiplyScalar(strength) });
  // On an upright screen there is no room beside the board, so they stand behind its glass.
  const narrow = innerWidth < innerHeight;
  const planets = ([
    { at: narrow ? [-9, 9, -52] : [-46, 19, -66], size: 10.5, land: 0x9a4a36, low: 0x43202a, seed: 3 },
    { at: narrow ? [9, -3, -58] : [46, 14, -72], size: 8.5, land: 0x5f86a8, low: 0x223a58, seed: 8 },
  ] as const).map(({ at, size, land, low, seed }) => {
    const u = { gap: { value: 0 }, flown: { value: 0 }, heat: { value: 0 }, sun: { value: sun }, land: light(land, 1), low: light(low, 1), radius: { value: size } };
    const root = new THREE.Group();
    root.position.set(at[0], at[1], at[2]);
    const shell = new THREE.Mesh(crust(size, detailed ? 46 : 30, detailed ? 9 : 6, seed), new THREE.ShaderMaterial({
      uniforms: u, side: THREE.DoubleSide,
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
        uniform vec3 sun, land, low; uniform float heat, radius; varying vec3 own, up, there; varying float deep; ${noise}
        void main() {
          vec3 w = own / radius, n = normalize(up), eye = normalize(cameraPosition - there);
          if (dot(n, eye) < 0.0) n = -n;
          float high = fbm3(w * 3.2 + 5.0), pit = smoothstep(0.62, 0.7, noise3(w * 7.0 + 2.0));
          n = normalize(n + (vec3(noise3(w * 11.0), noise3(w * 11.0 + 7.0), noise3(w * 11.0 + 13.0)) - 0.5) * 0.55);
          vec3 color = mix(low, land, smoothstep(0.38, 0.62, high)) * (1.0 - pit * 0.4) * (0.05 + 1.25 * max(dot(n, sun), 0.0));
          color += land * pow(1.0 - max(dot(n, eye), 0.0), 3.0) * 0.35;
          // The sides glow, most of all deep down, and cool while they fly.
          float side = smoothstep(0.02, 0.12, deep);
          vec3 fire = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.72, 0.25), deep * (0.6 + 0.4 * noise3(w * 9.0))) * (0.35 + deep * 2.4);
          color = mix(color, fire * (0.12 + heat), side * 0.95);
          gl_FragColor = vec4(color, 1.0); ${finish}
        }`,
    }));
    // The molten heart, seen through the cracks and gone with the flash
    const heart = new THREE.Mesh(new THREE.SphereGeometry(size * .9, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .36, .08) }));
    const add = (color: THREE.Color) => new THREE.ShaderMaterial({
      uniforms: { color: { value: color }, strength: { value: 0 }, hollow: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: "varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec2 at; uniform vec3 color; uniform float strength, hollow; void main() {
        float r = length(at), glow = mix(pow(max(0.0, 1.0 - r), 3.0) * 3.0, smoothstep(0.72, 0.95, r) * smoothstep(1.0, 0.95, r), hollow);
        gl_FragColor = vec4(color * glow * strength, 1.0); ${finish}
      }`,
    });
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add(new THREE.Color(1, .7, .42))), ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add(new THREE.Color(.55, .8, 1)));
    ring.material.uniforms.hollow.value = 1;
    ring.rotation.set(-1.15, .28, 0);
    root.add(shell, heart, flash, ring);
    flash.visible = ring.visible = heart.visible = false;
    root.traverse(object => { object.userData.moves = true; object.frustumCulled = false; });
    space.add(root);
    return { root, shell, heart, flash, ring, u, size, home: new THREE.Vector3(at[0], at[1], at[2]), t: Infinity, burst: false };
  });

  // Meteors: a bright head and a long tail, all from the same side of the sky
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const from = new THREE.InstancedBufferAttribute(new Float32Array(METEORS * 4), 4), kind = new THREE.InstancedBufferAttribute(new Float32Array(METEORS * 4), 4);
  quad.setAttribute("from", from);
  quad.setAttribute("kind", kind);
  const rain = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    uniforms: { now: { value: 0 } }, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    // `from`: where it begins, and when. `kind`: its pace along x and y, its length and its thickness.
    vertexShader: /* glsl */ `
      attribute vec4 from, kind; uniform float now; varying vec2 at; varying float strength;
      void main() {
        float t = (now - from.w) / ${METEOR_LIFE.toFixed(2)}; at = position.xy;
        strength = t < 0.0 || t > 1.0 ? 0.0 : smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.65, t);
        vec2 way = normalize(kind.xy), side = vec2(-way.y, way.x);
        vec3 p = from.xyz + vec3(kind.xy * t * ${METEOR_LIFE.toFixed(2)} - way * position.x * kind.z * min(1.0, t * 5.0) + side * position.y * kind.w, 0.0);
        gl_Position = strength > 0.0 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 at; varying float strength;
      void main() {
        float across = abs(at.y), tail = pow(1.0 - at.x, 2.2), wide = mix(1.0, 0.25, at.x);
        float body = smoothstep(wide, 0.0, across) * tail, head = exp(-dot(vec2(at.x * 26.0, across * 1.7), vec2(at.x * 26.0, across * 1.7))) * 2.6;
        vec3 color = mix(vec3(1.0, 0.42, 0.14), vec3(0.62, 0.82, 1.0), smoothstep(0.05, 0.7, at.x)) * body * 1.5 + vec3(1.0, 0.92, 0.75) * head;
        gl_FragColor = vec4(color * strength, 1.0); ${finish}
      }`,
  }));
  rain.frustumCulled = rain.visible = false;
  rain.userData.moves = true;
  space.add(rain);
  const dust = createPuffs(space, detailed ? 90 : 44, { rise: 0, drag: .9, swirl: 3, firm: 0, light: 0xffc890, shadow: 0x4a3550 });
  let now = 0, until = 0, next = 0, turn = 0;
  for (let i = 0; i < METEORS; i++) from.setW(i, -99);

  function meteors(many: number) {
    for (let i = 0; i < many; i++) {
      const z = -34 - Math.random() * 70, deep = (z + 34) / -70, fast = 46 + Math.random() * 40, at = next++ % METEORS;
      // They cross behind the board, from the upper right to the lower left.
      from.setXYZW(at, (Math.random() - .5) * (46 + deep * 60) + 24 + deep * 14, 15 + Math.random() * 20 + deep * 14, z, now + i * .09 + Math.random() * .25);
      kind.setXYZW(at, -fast * .72, -fast * (.62 + Math.random() * .12), 13 + Math.random() * 15, .3 + Math.random() * .38);
    }
    from.needsUpdate = kind.needsUpdate = true;
    until = now + many * .09 + .3 + METEOR_LIFE;
    rain.visible = true;
  }
  return {
    call(rows: number) {
      meteors(3 + rows * 4);
      // The one that is still whole is next.
      const whole = [planets[turn % 2], planets[(turn + 1) % 2]].filter(each => each.t >= BACK).slice(0, rows > 3 ? 2 : 1);
      whole.forEach((each, i) => { each.t = -i * .3; each.burst = false; });
      if (whole.length) turn++;
    },
    step(passed: number) {
      now += passed;
      let moving = now < until;
      rain.visible = moving;
      (rain.material as THREE.ShaderMaterial).uniforms.now.value = now;
      for (const each of planets) {
        if (each.t >= BACK) continue;
        moving = true;
        each.t += passed;
        const { t, u, root, shell, heart, flash, ring, size, home } = each, flown = Math.max(0, t - CRACK), breaks = smoothstep(t, 0, CRACK);
        if (t >= BACK) { u.gap.value = u.flown.value = u.heat.value = 0; root.scale.setScalar(1); root.position.copy(home); flash.visible = ring.visible = heart.visible = false; shell.visible = true; continue; }
        // After the pieces are gone a new one comes near.
        const back = t > FLY;
        shell.visible = back || flown < 2.3;
        root.scale.setScalar(back ? Math.max(.001, smoothstep(t, FLY, BACK)) : 1);
        u.gap.value = back ? 0 : breaks * .07;
        u.flown.value = back ? 0 : 1.55 * (1 - Math.exp(-flown * 1.5)) + flown * .25;
        u.heat.value = back ? 0 : breaks * 1.5 * Math.exp(-flown * 1.1);
        const shake = flown || back ? 0 : breaks * .22;
        root.position.set(home.x + Math.sin(t * 90) * shake, home.y + Math.cos(t * 77) * shake, home.z);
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
          for (let i = 0; i < (detailed ? 44 : 22); i++) {
            const a = Math.random() * 6.283, y = Math.random() * 2 - 1, r = Math.sqrt(1 - y * y), fast = 7 + Math.random() * 15, x = Math.cos(a) * r, z = Math.sin(a) * r;
            dust.add({ x: home.x + x * size * .6, y: home.y + y * size * .6, z: home.z + z * size * .6, vx: x * fast, vy: y * fast, vz: z * fast, size: 1.8 + Math.random() * 2.6, grown: 2.6, wait: Math.random() * .08, life: 1.1 + Math.random() * 1.1, thick: .34, tone: new THREE.Color(1.5, .72 + Math.random() * .3, .42) });
          }
        }
      }
      if (dust.step(passed)) moving = true;
      return moving;
    },
  };
}
