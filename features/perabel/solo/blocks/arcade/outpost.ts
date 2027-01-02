import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { box, group, lathe, put, rod, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { dent, lump } from "@/features/perabel/solo/blocks/arcade/models";
import { plates, solar } from "@/features/perabel/solo/blocks/arcade/hulls";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

const finish = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>";
/** What fills the sky once the player looks from farther away: a gate to somewhere else, colonies on asteroids, and satellites. */
export function createOutpost(space: THREE.Object3D, stuff: Stuff, stone: THREE.Material, detailed: boolean) {
  const time = { value: 0 }, random = seeded(907), hull = stuff("brushed", 0xe2e8ef, .4, { metalness: .4, map: plates(23) }, { fine: .5 }), dark = stuff("plastic", 0x2b3340, .5), gold = stuff("brushed", 0xe0a83c, .35, { metalness: .7 }, { fine: 1.6 }), warm = stuff("glaze", 0xffdc9c, .2, { emissive: 0xffbe63, emissiveIntensity: 2 }), blue = stuff("glaze", 0x9fe8ff, .2, { emissive: 0x58d0ff, emissiveIntensity: 2.2 }), red = stuff("glaze", 0xff5a44, .3, { emissive: 0xff2a18, emissiveIntensity: 2 });
  const cells = stuff("glaze", 0xffffff, .18, { map: solar(6, 2), metalness: .35 });

  // A gate: a ring of machines round a whirl of light
  const gate = group(space, [-104, 47, -190], .5);
  gate.userData.moves = true;
  gate.scale.setScalar(.95);
  const frame = group(gate, [0, 0, 0]);
  put(frame, new THREE.TorusGeometry(17, 1.7, 16, 90), hull);
  put(frame, new THREE.TorusGeometry(14.9, .35, 10, 90), blue);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, arm = group(frame, [Math.cos(a) * 17, Math.sin(a) * 17, 0]); arm.rotation.z = a; put(arm, box(5, 3.4, 5), i % 3 ? dark : gold); put(arm, box(1.1, 1.5, 5.3), i % 3 ? blue : warm, [1.4, 0, 0]); if (i % 3 === 0) { put(arm, rod(.5, 9, .2, 10).rotateZ(-Math.PI / 2), hull, [6, 0, 0]); put(arm, new THREE.SphereGeometry(.7, 12, 10), red, [10.8, 0, 0]); } }
  weld(frame);
  frame.userData.moves = true;
  const whirl = put(gate, new THREE.CircleGeometry(15, 60), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time }, vertexShader: "varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 at; uniform float time; ${noise} void main() { float r = length(at), a = atan(at.y, at.x) + 1.6 / (r + 0.25) - time * 0.5; vec2 s = vec2(cos(a), sin(a)); float w = fbm3(vec3(s * r * 3.2, time * 0.16)), thread = pow(0.5 + 0.5 * sin(a * 5.0 + w * 9.0), 3.0);
      vec3 color = mix(vec3(0.03, 0.10, 0.42), vec3(0.24, 0.78, 1.0), w * 0.75 + thread * 0.35) * (0.35 + thread * 0.8) + vec3(0.8, 0.95, 1.0) * exp(-r * r * 15.0) * 1.3 + vec3(0.3, 0.8, 1.0) * smoothstep(0.82, 1.0, r) * 0.9; gl_FragColor = vec4(color, 0.94); ${finish} }` }));
  whirl.userData.moves = true;

  // Two asteroids on which somebody lives
  const island = (at: Place3, size: number, seed: number) => { const it = group(space, at); it.userData.moves = true; it.scale.setScalar(size); put(it, dent(lump(10, detailed ? 22 : 10), p => (1 + .2 * Math.sin(p.x * .31 + seed) * Math.sin(p.z * .37 + seed) + .09 * Math.sin(p.x * .9 + seed) * Math.sin(p.y * .8) * Math.sin(p.z * .7) + .02 * Math.sin(p.x * 2.6) * Math.sin(p.z * 2.9 + p.y)) * (p.y > 0 ? .62 : 1.05)).scale(1.35, 1, .9), stone); return it; };
  const colony = island([-54, -20, -30], .78, 2), garden = new THREE.MeshPhysicalMaterial({ color: 0xbfe9ff, roughness: .05, transparent: true, opacity: .26, clearcoat: 1, depthWrite: false }), green = stuff("foliage", 0x4fae57, .8, {}, { fine: .5, scatter: 0xa8f08a });
  for (const [x, z, r] of [[-4.5, 1, 3.3], [3.4, 2.6, 2.5]]) {
    put(colony, rod(r * 1.06, 1, r * 1.02, 40), hull, [x, 5.9, z]); put(colony, new THREE.TorusGeometry(r * 1.02, .12, 8, 50).rotateX(Math.PI / 2), blue, [x, 6.4, z]);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, k = r * .62 * Math.sqrt(i / 7); put(colony, dent(lump(r * .25, 3), at => 1 + .2 * Math.sin(at.x * 8 + i) * Math.sin(at.y * 9)), green, [x + Math.cos(a) * k, 7.1 + i % 3 * .3, z + Math.sin(a) * k]); }
    const dome = put(colony, new THREE.SphereGeometry(r, 36, 18, 0, 7, 0, Math.PI / 2), garden, [x, 6.4, z]); dome.userData.moves = true;
  }
  put(colony, rod(.55, 4.6, .55, 14).rotateZ(Math.PI / 2), hull, [-.5, 6.1, 1.8]);
  for (const [x, z, high] of [[8, -1, 5.5], [9.6, .8, 3.8], [7.2, 1.6, 3]]) { put(colony, rod(.95, high, .85, 18), hull, [x, 4.6 + high / 2, z]); put(colony, new THREE.SphereGeometry(.85, 18, 10), dark, [x, 4.6 + high, z]); for (let y = 1; y < high - .4; y += .8) for (let k = 0; k < 3; k++) put(colony, box(.3, .26, .12), warm, [x + Math.sin(k * .7 - .5) * .92, 4.6 + y, z + Math.cos(k * .7 - .5) * .92], { y: k * .7 - .5 }); }
  put(colony, rod(.12, 7, .05, 8), hull, [1, 8.6, -2.6]); put(colony, new THREE.SphereGeometry(.24, 10, 8), red, [1, 12.2, -2.6]);
  const mine = island([58, -19, -34], .72, 7);
  const crystal = [stuff("glaze", 0xff7ad9, .12, { emissive: 0xe02fb4, emissiveIntensity: 1.2 }), stuff("glaze", 0x8f6bff, .12, { emissive: 0x6a36ff, emissiveIntensity: 1.3 })];
  // Crystals that glow from within, and a crane that digs for them
  for (let i = 0; i < 17; i++) { const a = i * 2.4, k = 3.6 * Math.sqrt(i / 17), high = 5.4 - k + random() * 1.6; put(mine, new THREE.CylinderGeometry(0, .62, high, 6).translate(0, high / 2, 0), crystal[i % 3 && 1], [-5 + Math.cos(a) * k, 5, .6 + Math.sin(a) * k], { x: Math.sin(a) * k * .13, z: -Math.cos(a) * k * .13 }); }
  put(mine, box(3.2, 1.6, 2.6), gold, [5, 6.7, .6]); put(mine, box(1.5, 1.5, 2), hull, [5.8, 8.2, .6]); put(mine, box(.1, .8, 1.4), blue, [5.02, 8.3, .6]);
  for (const s of [-1, 1]) put(mine, rod(.7, 4, .7, 20).rotateZ(Math.PI / 2), dark, [5, 5.9, .6 + s * 1.3]);
  put(mine, tube([[4.6, 7.6, .6], [2.6, 11.4, .6], [-.2, 10.6, .6]], .34), gold); put(mine, tube([[-.2, 10.6, .6], [-.9, 9, .6], [-1, 7.8, .6]], .24), gold); put(mine, lathe([[0, 0], [.9, .5], [1, 1.2], [.8, 1.2], [.7, .6], [0, .2]], 20), dark, [-1, 6.8, .6]);
  for (const [x, z] of [[9.4, -1], [10, 2]]) { put(mine, rod(.1, 2.8, .1, 8), hull, [x, 6, z]); put(mine, new THREE.SphereGeometry(.34, 12, 10), warm, [x, 7.5, z]); }

  // Satellites with golden foil
  const satellites = ([[-66, 6, -62, 1.1], [44, -5, -20, .62], [74, 46, -84, 1.5], [-36, -6, -14, .5]] as const).map(([x, y, z, size], n) => {
    const it = group(space, [x, y, z]);
    it.scale.setScalar(size);
    put(it, dent(box(2.6, 3.4, 2.6).toNonIndexed(), at => 1 + .01 * Math.sin(at.x * 9 + at.y * 7)), gold); put(it, box(2.8, .3, 2.8), hull, [0, 1.7, 0]); put(it, box(2.8, .3, 2.8), hull, [0, -1.7, 0]);
    for (const s of [-1, 1]) { put(it, rod(.14, 2, .14, 8).rotateZ(Math.PI / 2), hull, [s * 2.2, 0, 0]); put(it, box(7, 2.6, .14), cells, [s * 6.6, 0, 0]); }
    put(it, lathe([[0, 0], [.9, .15], [1.8, .7], [2.1, 1.2], [2.02, 1.2], [1.7, .8], [0, .14]], 34), hull, [0, 2, 0], { x: .6 }); put(it, rod(.06, 1.8, .06, 6), dark, [0, 2.8, .5], { x: .6 });
    put(it, new THREE.SphereGeometry(.2, 10, 8), n % 2 ? red : blue, [1.1, -2, 1.1]);
    weld(it);
    it.userData.moves = true;
    return it;
  });
  const islands = [colony, mine];
  for (const it of islands) { it.userData.moves = false; weld(it); it.userData.moves = true; }
  return {
    step(seconds: number) {
      time.value = seconds;
      frame.rotation.z = seconds * .05;
      islands.forEach((it, i) => { it.position.y = -19.5 + Math.sin(seconds * .23 + i * 2) * 1.1; it.rotation.set(Math.sin(seconds * .1 + i) * .05 + .1, Math.sin(seconds * .06 + i) * .22, Math.sin(seconds * .13 + i) * .05); });
      satellites.forEach((it, i) => { it.rotation.set(.3 + Math.sin(seconds * .1 + i) * .3, seconds * .07 * (i % 2 ? -1 : 1) + i * 1.4, .25 + i * .3); });
    },
  };
}
