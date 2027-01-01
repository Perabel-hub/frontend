import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { box, group, lathe, put, rod, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { dent, lump } from "@/features/perabel/solo/blocks/arcade/models";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

const finish = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>";
/** What fills the sky once the player looks from farther away: a belt of rocks, a gate to somewhere else, colonies on asteroids, satellites, a galaxy and gas. */
export function createOutpost(space: THREE.Object3D, stuff: Stuff, stone: THREE.Material, detailed: boolean) {
  const time = { value: 0 }, random = seeded(907), hull = stuff("brushed", 0xd5dce5, .38, { metalness: .4 }, { fine: .5 }), dark = stuff("plastic", 0x2b3340, .5), gold = stuff("brushed", 0xe0a83c, .35, { metalness: .7 }, { fine: 1.6 }), warm = stuff("glaze", 0xffdc9c, .2, { emissive: 0xffbe63, emissiveIntensity: 2 }), blue = stuff("glaze", 0x9fe8ff, .2, { emissive: 0x58d0ff, emissiveIntensity: 2.2 }), red = stuff("glaze", 0xff5a44, .3, { emissive: 0xff2a18, emissiveIntensity: 2 });
  const cells = stuff("glaze", 0xffffff, .22, { map: picture(256, 128, c => { c.fillStyle = "#b9c4d4"; c.fillRect(0, 0, 256, 128); for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) { const shine = c.createLinearGradient(x * 32, y * 32, x * 32 + 32, y * 32 + 32); shine.addColorStop(0, "#3a63c0"); shine.addColorStop(1, "#0f2262"); c.fillStyle = shine; c.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); } }) });

  // Far light: a galaxy, and clouds of gas in two colours
  const glow = (at: Place3, size: number, turn: Place3, code: string) => {
    const made = put(space, new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time }, vertexShader: "varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `varying vec2 at; uniform float time; ${noise} void main() { ${code} ${finish} }` }), at);
    made.scale.setScalar(size); made.rotation.set(...turn); made.renderOrder = -2; made.userData.moves = true;
  };
  glow([-300, 205, -760], 130, [-.95, .35, .3], `float r = length(at), a = atan(at.y, at.x), arm = pow(0.5 + 0.5 * cos(2.0 * (a + log(r + 0.03) * 3.1)), 2.2), dust = fbm3(vec3(at * 9.0, 2.0));
    vec3 color = mix(vec3(1.0, 0.78, 0.5), vec3(0.42, 0.6, 1.0), smoothstep(0.05, 0.6, r)) * (arm * (0.35 + dust) * smoothstep(1.0, 0.25, r) * 0.55 + exp(-r * r * 46.0) * 1.5 + exp(-r * 5.0) * 0.3);
    color += vec3(1.0, 0.5, 0.6) * step(0.965, hash13(floor(vec3(at * 70.0, 1.0)))) * arm * smoothstep(0.95, 0.3, r) * 0.5; gl_FragColor = vec4(color * smoothstep(1.0, 0.8, r), 1.0);`);
  for (const [at, size, one, two, own] of [[[-420, 30, -820], 330, "0.10, 0.20, 0.52", "0.45, 0.10, 0.42", 3], [[430, 190, -820], 300, "0.42, 0.12, 0.34", "0.08, 0.30, 0.42", 19]] as const)
    glow([...at], size, [0, 0, 0], `float r = length(at); vec3 p = vec3(at * 1.7 + ${own.toFixed(1)}, ${own.toFixed(1)} + time * 0.004); float w = fbm3(p * 1.5), gas = fbm3(p * 1.6 + w * 2.4), fine = fbm3(p * 5.0 + w * 3.0);
      gl_FragColor = vec4(mix(vec3(${one}), vec3(${two}), smoothstep(0.35, 0.65, w)) * pow(smoothstep(0.34, 0.8, gas), 1.5) * (0.5 + fine) * smoothstep(1.0, 0.25, r) * 0.95, 1.0);`);

  // A belt of rocks that crosses the sky and turns slowly
  const belt = new THREE.InstancedMesh(dent(lump(1, detailed ? 3 : 2), at => 1 + .3 * Math.sin(at.x * 3.1 + 1) * Math.sin(at.y * 3.7) * Math.sin(at.z * 3.3 + 2) + .12 * Math.sin(at.x * 7) * Math.sin(at.z * 8 + at.y * 5)), stone, detailed ? 420 : 220), ring = group(space, [0, 24, -60]);
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), tilt = new THREE.Euler();
  for (let i = 0; i < belt.count; i++) { const a = random() * 6.283, r = 250 + random() ** 1.4 * 110, size = .7 + random() ** 4 * 7; belt.setMatrixAt(i, matrix.compose(new THREE.Vector3(Math.cos(a) * r, (random() - .5) * (10 + random() * 26), Math.sin(a) * r), turn.setFromEuler(tilt.set(random() * 6, random() * 6, random() * 6)), new THREE.Vector3(size * 1.3, size * .8, size))); }
  belt.frustumCulled = false;
  ring.rotation.set(.13, 0, -.2);
  ring.add(belt);
  ring.userData.moves = true;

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
      belt.rotation.y = seconds * .006;
      frame.rotation.z = seconds * .05;
      islands.forEach((it, i) => { it.position.y = -19.5 + Math.sin(seconds * .23 + i * 2) * 1.1; it.rotation.set(Math.sin(seconds * .1 + i) * .05 + .1, Math.sin(seconds * .06 + i) * .22, Math.sin(seconds * .13 + i) * .05); });
      satellites.forEach((it, i) => { it.rotation.set(.3 + Math.sin(seconds * .1 + i) * .3, seconds * .07 * (i % 2 ? -1 : 1) + i * 1.4, .25 + i * .3); });
    },
  };
}
