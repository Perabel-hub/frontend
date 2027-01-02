import * as THREE from "three";
import { group, lathe, put } from "@/features/perabel/games/table/stage/shapes";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { added } from "@/features/perabel/solo/blocks/arcade/heavens";
import { dent, join, stem } from "@/features/perabel/solo/blocks/arcade/models";

/** Large jellyfish that beat slowly through the water, and a swarm of small ones of pure light that seldom rises from the floor */
export function createJellies(deep: THREE.Object3D, floor: number, detailed: boolean) {
  // Clear in the middle and bright at the rim, as a thin skin of jelly is
  const glass = (color: number) => { const made = new THREE.MeshStandardMaterial({ color, roughness: .2, transparent: true, opacity: .62, emissive: color, emissiveIntensity: .5, side: THREE.DoubleSide, depthWrite: false }); made.userData.own = true; made.customProgramCacheKey = () => "jelly"; made.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "{ float edge_ = 1.0 - abs(dot(normal, normalize(vViewPosition))); diffuseColor.a *= 0.22 + 0.95 * edge_ * edge_; outgoingLight *= 0.7 + 0.8 * edge_; }\n#include <opaque_fragment>"); }; return made; };
  const jellies = ([[-23, 9, -20, 1.9, 0xff9fd0], [26, 12, -24, 1.6, 0xa9bcff], [-36, 17, -44, 3, 0x8ff0e4], [40, 1, -40, 2.4, 0xffcfb4]] as const).map(([x, y, z, big, color], i) => {
    const jelly = group(deep, [x, y, z]), clear = glass(color), bell = put(jelly, dent(lathe([[0, 1], [.3, .97], [.62, .82], [.86, .52], [.98, .2], [1, .04], [.93, .02], [.86, .18], [.7, .46], [.4, .7], [0, .78]], 64), at => 1 + (at.y < .3 ? .035 : .012) * Math.cos(Math.atan2(at.z, at.x) * 16)), clear);
    // Four rings inside the bell, frilled arms in the middle and fine threads around them
    for (let k = 0; k < 4; k++) put(jelly, new THREE.TorusGeometry(.17, .05, 8, 24).rotateX(Math.PI / 2), clear, [Math.cos(k * 1.57) * .28, .72, Math.sin(k * 1.57) * .28]);
    const arms = group(jelly, [0, 0, 0]);
    for (let k = 0; k < 5; k++) { const a = k * 1.257; put(arms, stem([[Math.cos(a) * .18, .6, Math.sin(a) * .18], [Math.cos(a + .4) * .26, -.4, Math.sin(a + .4) * .26], [Math.cos(a + 1) * .2, -1.4, Math.sin(a + 1) * .24], [Math.cos(a + 1.6) * .34, -2.4, Math.sin(a + 1.6) * .3]], (t, b) => (.02 + .15 * (1 - t) * Math.abs(Math.cos(b))) * (1 + .35 * Math.sin(t * 60)), 70, 8), clear); }
    for (let k = 0; k < 18; k++) { const a = k * .349, long = 2.4 + k * 7 % 5 * .4; put(arms, stem([[Math.cos(a) * .92, .06, Math.sin(a) * .92], [Math.cos(a + .1) * .8, -long * .33, Math.sin(a + .1) * .84], [Math.cos(a + .35) * .92, -long * .66, Math.sin(a + .35) * .84], [Math.cos(a + .2) * .7, -long, Math.sin(a + .2) * .7]], t => .016 * (1.2 - t), 18, 5), clear); }
    jelly.scale.setScalar(big); jelly.userData.moves = true;
    return { jelly, bell, arms, clear, x, y, i, lift: 0, rise: 0, tight: 0 };
  });
  // The swarm: one drawing for all, whose beat and way are worked out in the shader
  const MANY = detailed ? 26 : 12, random = seeded(8), swarm = { value: 99 }, small = new THREE.InstancedBufferGeometry(), drawn = join([new THREE.SphereGeometry(1, 20, 10, 0, 6.283, 0, 1.62).scale(1, .86, 1), ...Array.from({ length: 7 }, (_, k) => stem([[Math.cos(k * .898) * .8, 0, Math.sin(k * .898) * .8], [Math.cos(k * .898 + .3) * .6, -1.1, Math.sin(k * .898 + .3) * .6], [Math.cos(k * .898) * .5, -2.6, Math.sin(k * .898) * .5]], t => .05 * (1.1 - t), 14, 5))]);
  small.index = drawn.index; for (const name of ["position", "normal"]) small.setAttribute(name, drawn.getAttribute(name)); small.instanceCount = MANY;
  const seeds = new Float32Array(MANY * 4); for (let i = 0; i < MANY; i++) { const s = i % 2 ? 1 : -1; seeds.set([s * (20 + random() * 42), -10 - random() * 42, .55 + random() * 1.1, random()], i * 4); } small.setAttribute("own", new THREE.InstancedBufferAttribute(seeds, 4));
  const lights = new THREE.Mesh(small, new THREE.ShaderMaterial({ ...added, uniforms: { swarm }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 own; uniform float swarm; varying vec3 n, here; varying float shown, seed, low; void main() { float t = max(0.0, swarm - own.w * 2.0), beat = sin(t * 3.1 + own.w * 40.0), hem = smoothstep(0.9, -0.1, position.y); vec3 p = position; p.xz *= 1.0 - 0.2 * beat * hem; p.y += 0.16 * beat * (1.0 - hem); p.x += sin(t * 2.0 + p.y * 1.6 + own.w * 9.0) * 0.2 * max(0.0, -p.y);
      here = p * own.z + vec3(own.x + sin(t * 0.5 + own.w * 20.0) * 2.4, ${floor.toFixed(1)} + t * (4.0 + own.w * 1.6) + beat * 0.25, own.y); n = normal; seed = own.w; low = -position.y; shown = smoothstep(0.0, 1.5, t) * smoothstep(12.5, 9.0, swarm); gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.0); }`,
    fragmentShader: `varying vec3 n, here; varying float shown, seed, low; void main() { float edge = 1.0 - abs(dot(normalize(n), normalize(cameraPosition - here))); vec3 tone = mix(vec3(0.25, 0.85, 1.0), vec3(0.72, 0.42, 1.0), smoothstep(0.35, 0.65, seed)); gl_FragColor = vec4(tone * (0.10 + 0.95 * pow(edge, 2.2)) * shown * smoothstep(2.9, 0.4, low) * 1.1, 0.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  lights.frustumCulled = false; lights.renderOrder = 4; lights.userData.moves = lights.userData.unlit = true; deep.add(lights);
  let beatAt = 0, shownFor = 0;
  return {
    /** The large ones draw themselves together and shoot up. */
    squeeze(much: number) { for (const one of jellies) { one.tight = Math.max(one.tight, much); one.rise = Math.max(one.rise, 7 * much); } },
    swarm() { if (swarm.value > 13) swarm.value = 0; },
    /** `seconds` is the clock, `passed` what has gone by since the last picture, `glow` how late it is in the sea. */
    step(seconds: number, passed: number, glow: number) {
      beatAt += passed; if (swarm.value < 13) swarm.value += passed; lights.visible = swarm.value < 12.5 || shownFor++ < 4;
      for (const one of jellies) {
        const { jelly, bell, arms, clear, x, y, i } = one; one.tight *= Math.exp(-passed * 2.1); one.rise *= Math.exp(-passed * 1.2); one.lift = (one.lift + one.rise * passed) * Math.exp(-passed * .07);
        // Quick together, slowly open again
        const turn = (beatAt * .24 + i * .31) % 1, pull = turn < .3 ? Math.sin(turn / .3 * Math.PI / 2) : Math.cos((turn - .3) / .7 * Math.PI / 2), beat = Math.min(1.25, pull * .75 + one.tight);
        bell.scale.set(1.12 - beat * .28, .86 + beat * .24, 1.12 - beat * .28); arms.scale.set(1.02 - beat * .18, 1 + beat * .1, 1.02 - beat * .18);
        jelly.position.set(x + Math.sin(seconds * .11 + i) * 2, y + Math.sin(seconds * .24 + i) * 3 + pull * .5 + one.lift, jelly.position.z); jelly.rotation.z = Math.sin(seconds * .3 + i * 2) * .16; clear.emissiveIntensity = .5 + glow * .9 + one.tight * .5;
      }
    },
  };
}
export type Jellies = ReturnType<typeof createJellies>;
