import * as THREE from "three";
import { group } from "@/features/perabel/games/table/stage/shapes";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import { body, dye, fin, join } from "@/features/perabel/solo/blocks/arcade/models";

const { smoothstep, lerp } = THREE.MathUtils;
/** Back, flank and belly of a bottlenose dolphin. */
const BACK = new THREE.Color(0x3f566a), FLANK = new THREE.Color(0x8ea6b6), BELLY = new THREE.Color(0xf4ece4), DARK = new THREE.Color(0x26333f);

/** A dolphin about ten long, swimming towards x. Its colours are painted on the points of the shape. */
function shape(fine: number) {
  const skin = body([
    [5.02, -.34, 0, 0, 0], [4.96, -.33, .12, .1, .13], [4.6, -.3, .17, .15, .2], [4.2, -.27, .21, .18, .25], [3.92, -.22, .28, .22, .33], [3.66, -.12, .55, .34, .5], [3.3, -.06, .78, .5, .68],
    [2.7, 0, .95, .72, .86], [1.9, .02, 1.07, .92, .99], [1, .03, 1.13, 1.02, 1.04], [0, .04, 1.1, .99, .99], [-1.1, .06, .97, .82, .83], [-2.2, .08, .76, .58, .58], [-3.2, .08, .53, .4, .35], [-4.1, .06, .34, .28, .19], [-4.8, .04, .22, .19, .12], [-5.3, .03, .1, .09, .08], [-5.5, .02, 0, 0, 0],
  ], Math.round(84 * fine), Math.round(40 * fine));
  dye(skin, (at, { y: up }, out) => {
    // The line between back and flank sinks towards the tail; a pale brush runs up from the belly behind the eye.
    const edge = .16 + .1 * Math.sin(at.x * 1.1 + .6) + .05 * Math.sin(at.x * 3.7), low = -.36 + .07 * Math.sin(at.x * 1.7) + smoothstep(-at.x, 2.2, 4.4) * -.5;
    out.copy(BELLY).lerp(FLANK, smoothstep(up, low - .16, low + .2)).lerp(BACK, smoothstep(up, edge - .12, edge + .34));
    // The mouth: a dark line that smiles, and lips that are paler below it
    if (at.x > 3.35) {
      const mouth = -.33 + smoothstep(-at.x, -3.95, -3.35) * .1;
      out.lerp(DARK, .85 * (1 - smoothstep(Math.abs(at.y - mouth), .012, .04)) * smoothstep(at.x, 3.35, 3.5) * (1 - smoothstep(at.x, 4.86, 4.98)));
    }
    const eye = Math.hypot(at.x - 3.2, (at.y + .13) * 1.3);
    if (Math.abs(at.z) > .3) out.lerp(DARK, .6 * (1 - smoothstep(eye, .12, .32)));
    if (at.y > .5) out.lerp(DARK, .9 * (1 - smoothstep(Math.hypot(at.x - 2.95, at.z * .8), .03, .1)));
  });
  const parts = [skin], dark = (made: THREE.BufferGeometry, pale = 0) => dye(made, (at, _, out) => out.copy(BACK).lerp(DARK, .35).lerp(FLANK, pale));
  parts.push(dark(fin([[.95, .98, 0, -1.05, .92, 0, .36], [.42, 1.42, 0, -.98, 1.2, 0, .27], [-.12, 1.78, 0, -1.02, 1.56, 0, .17], [-.72, 2.02, 0, -1.2, 1.9, 0, .08], [-1.16, 2.1, 0, -1.34, 2.06, 0, .02]], 22, 20)));
  for (const s of [-1, 1]) {
    parts.push(dark(fin([[2.35, -.5, s * .7, 1.35, -.56, s * .72, .3], [2.02, -.82, s * 1.12, 1.05, -.92, s * 1.06, .22], [1.5, -1.12, s * 1.55, .72, -1.2, s * 1.42, .15], [.92, -1.36, s * 1.86, .46, -1.38, s * 1.76, .08], [.42, -1.48, s * 2.02, .28, -1.46, s * 1.98, .02]], 18, 18), .12));
    // Flukes sweep back and are notched in the middle.
    parts.push(dark(fin([[-4.55, .05, s * .02, -5.7, .02, s * .02, .24], [-4.86, .05, s * .4, -5.84, .02, s * .36, .2], [-5.3, .06, s * .92, -6.02, .03, s * .84, .13], [-5.78, .07, s * 1.38, -6.28, .05, s * 1.3, .07], [-6.28, .08, s * 1.7, -6.5, .07, s * 1.68, .02]], 18, 18), .05));
    const eye = new THREE.SphereGeometry(.075, 14, 10).translate(3.2, -.13, s * .7);
    parts.push(dye(eye, (at, _, out) => out.setHex(at.y > -.1 && at.x > 3.21 && Math.abs(at.z) > .74 ? 0xffffff : 0x0b0f14)));
  }
  return join(parts);
}

/** Lets a body along x bend like a bow by `bend`, and its tail beat by `beat`. */
export function bends(skin: THREE.Material, name: string) {
  const bend = { value: 0 }, beat = { value: 0 };
  const arch: THREE.Material["onBeforeCompile"] = shader => {
    Object.assign(shader.uniforms, { bend, beat });
    shader.vertexShader = `uniform float bend, beat;\n${shader.vertexShader}`
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        float behind = max(0.0, 1.0 - position.x) / 6.0, turned = -(bend * position.x) + beat * behind * behind; mat2 lean = mat2(cos(turned), sin(turned), -sin(turned), cos(turned));
        objectNormal.xy = lean * objectNormal.xy;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        float arc = abs(bend) < 0.001 ? 0.001 : bend;
        transformed = vec3(vec2(sin(arc * position.x) / arc, (cos(arc * position.x) - 1.0) / arc - beat * behind * behind * behind * 2.0) + lean * vec2(0.0, position.y), position.z);`);
  };
  skin.userData.first = skin.onBeforeCompile = arch;
  skin.customProgramCacheKey = () => name;
  return { bend, beat };
}
/** Foam that spreads on the water; `age` goes from 0 to 1. */
export function foam() {
  const made = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { age: { value: 0 } }, vertexShader: "varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 at; uniform float age;
      void main() {
        float r = length(at), a = atan(at.y, at.x), torn = 0.5 + 0.25 * sin(a * 9.0 + r * 14.0) + 0.25 * sin(a * 17.0 - r * 23.0 + age * 3.0);
        float ring = smoothstep(0.22, 0.0, abs(r - 0.35 - age * 0.55)) + smoothstep(0.5, 0.0, r) * (1.0 - age);
        gl_FragColor = vec4(0.94, 0.99, 1.0, ring * (0.35 + 0.65 * torn) * (1.0 - age) * smoothstep(1.0, 0.85, r));
        #include <colorspace_fragment>
      }` }));
  made.renderOrder = 1;
  made.userData.moves = true;
  return made;
}

const DROPS = 90, LEAP = 2.1, EVERY = 11, POD = 6;
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Dolphins that leap now and then, never at the same place: one, two or three of them, with the spray they throw up. The water lies at `level`. */
export function createDolphins(parent: THREE.Object3D, level: number, detailed: boolean, tell: Tell) {
  const made = shape(detailed ? 1.4 : 1), pod = group(parent, [0, 0, 0]), narrow = innerWidth < innerHeight, luck = Math.floor(Math.random() * 900);
  /** A show that the game has called for, and how near they come just now. */
  let show = { from: -99, many: 0, family: false }, round0 = -1, near = 1;
  pod.userData.moves = true;
  const divers = Array.from({ length: POD }, (_, i) => {
    const skin = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: .3, clearcoat: detailed ? .9 : 0, clearcoatRoughness: .12 }), "skin", { scatter: 0x5a7d92 });
    // The back is an arch while it flies, and the tail beats.
    const { bend, beat } = bends(skin, "dolphin"), mesh = new THREE.Mesh(made, skin);
    mesh.frustumCulled = false;
    pod.add(mesh);
    return { mesh, bend, beat, i, wet: [9, 9] };
  });
  // Spray: drops that fly up where a dolphin breaks the water, and foam that spreads there
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshPhysicalMaterial({ color: 0xf2fbff, roughness: .08, clearcoat: detailed ? 1 : 0, transparent: true, opacity: .85 }), DROPS * POD * 2);
  drops.frustumCulled = false;
  drops.userData.moves = true;
  const foams = Array.from({ length: POD * 2 }, () => { const each = foam(); pod.add(each); return each; });
  pod.add(drops);
  const matrix = new THREE.Matrix4(), at = new THREE.Vector3(), none = new THREE.Quaternion(), scale = new THREE.Vector3();
  return {
    /** So many of them leap one after another, turning in the air. A family swims by with a small one between the large ones. */
    show(from: number, many: number, family = false) { if (from - show.from > 7) show = { from, many, family }; },
    /** With `heat` they come closer to the shore. */
    step(seconds: number, heat = 0) {
      let drop = 0;
      const called = seconds >= show.from && seconds < show.from + 7.5;
      if (Math.floor((seconds + 5) / EVERY) !== round0) { round0 = Math.floor((seconds + 5) / EVERY); near = 1 - .42 * heat; }
      for (const { mesh, bend, beat, i, wet } of divers) {
        // Every while has its own moment, place, direction and number of dolphins.
        const round = Math.floor((seconds + 5) / EVERY), own = round + luck, late = round ? hash(own * 1.7) * 4.6 : 1, family = called && show.family, now = called ? seconds - show.from - i * (family ? .55 : .62) : (seconds + 5) % EVERY - late - i * (.4 + hash(own * 2.9) * .5);
        const many = called ? show.many : 1 + Math.floor(hash(own * 3.3) * 2.99), side = called && !family ? (i % 2 ? 1 : -1) : hash(own * 5.9) < .5 ? -1 : 1, way = called && !family ? -side : hash(own * 4.1) < .5 ? -1 : 1;
        const z = called ? -74 - (family ? i % 2 * 9 : Math.floor(i / 2) * 20) : (-96 - hash(own * 6.7) * 84) * near - i * 15, far = (50 - z) / 160, middle = side * (narrow ? hash(own * 7.9) * 17 : 52 + hash(own * 7.9) * 30) * far - way * i * 9, size = 2.9 * (.85 + hash(own * 9.1 + i) * .35) * Math.sqrt(far) * (family && i === 1 ? .55 : 1);
        const t = now / LEAP, long = size * 9.5, high = size * 4.6, deep = size * 2.6, here = i < many;
        mesh.visible = here && t > 0 && t < 1;
        mesh.scale.setScalar(size);
        const on = (THREE.MathUtils.clamp(t, 0, 1) - .5) * 2;
        mesh.position.set(middle + way * on * long, level - deep + (1 - on * on) * (high + deep), z);
        // It follows the curve of its way: nose up, level, nose down.
        const slope = Math.atan2(-2 * on * (high + deep), long);
        mesh.rotation.set(0, way > 0 ? 0 : Math.PI, slope * .92);
        // For a show it turns once around itself.
        if (called && !family) mesh.rotateX(Math.PI * 2 * smoothstep(t, .12, .86) * (i % 3 === 2 ? 2 : 1));
        bend.value = lerp(.02, .115, 1 - on * on);
        beat.value = Math.sin(t * 13) * .5 * (.35 + Math.abs(on));
        // Where the nose leaves the water and where it falls back
        const cross = Math.sqrt(high / (high + deep));
        [-cross, cross].forEach((side, k) => {
          const since = here ? now - (side * .5 + .5) * LEAP + (k ? .1 : .25) : -1, spread = foams[i * 2 + k], px = middle + way * side * long * (k ? 1.05 : .95);
          if (wet[k] < 0 && since >= 0 && since < .5) tell("splash", Math.sign(px) * .6);
          wet[k] = since;
          spread.visible = since > 0 && since < 2.6;
          if (spread.visible) { spread.position.set(px, level + .5, z); spread.scale.setScalar(size * (1.6 + since * 1.7)); spread.material.uniforms.age.value = since / 2.6; }
          if (since > 0 && since < 3.2) for (let n = 0; n < DROPS; n++) {
            const a = hash(n + k * 50) * 6.283, out = (1 + hash(n * 3.1) * 3.4) * size * .7, up = (2.4 + hash(n * 7.7) * 4.6) * size * (k ? 1 : .7), y = up * since - size * 4.4 * since * since;
            if (y < -.5) continue;
            matrix.compose(at.set(px + (Math.cos(a) * out + way * size * 1.3) * since, level + y, z + Math.sin(a) * out * since), none, scale.setScalar(size * (.03 + hash(n * 1.9) ** 3 * .1)));
            drops.setMatrixAt(drop++, matrix);
          }
        });
      }
      drops.count = drop;
      if (drop) drops.instanceMatrix.needsUpdate = true;
    },
  };
}
