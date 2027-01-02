import * as THREE from "three";
import { group, lathe, put } from "@/features/perabel/games/table/stage/shapes";
import type { Layout } from "@/features/perabel/solo/blocks/arcade/layout";
import { createGusts } from "@/features/perabel/solo/blocks/arcade/life/gusts";
import { plume } from "@/features/perabel/solo/blocks/arcade/traffic";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

/** So many cells lie in each side of the frame, and so many clears in a row fill them all. */
const CELLS = 9, FULL = 6;

/** What keeps the satellite with the board in its place: small engines that answer every push, a thin orbit that follows a turn, and cells in its sides that fill up while rows are cleared one after the other. */
export function createEngine(face: THREE.Group, { w, h }: Layout, nozzle: THREE.Material) {
  const half = w / 2, top = h / 2, made: { side: number; flames: THREE.ShaderMaterial[]; push: number }[] = [];
  for (const side of [-1, 1, 0]) {
    const flames: THREE.ShaderMaterial[] = [];
    for (const k of [-1, 1]) {
      const it = group(face, side ? [side * (half + 1.3), k * (top - 1.2), -1.1] : [k * (half + .7), -top - 1.6, -1.1]);
      // A flame points to -x by itself.
      it.rotation.z = side > 0 ? Math.PI : side ? 0 : Math.PI / 2;
      if (side) put(it, lathe([[.2, 0], [.26, .3], [.46, .85], [.4, .85]], 20).rotateZ(Math.PI / 2), nozzle);
      const flame = plume(it, [-.7, 0, 0], .36, side ? 4.2 : 3.4, 0x6fc8ff);
      flame.uniforms.strength.value = 0; flames.push(flame);
    }
    made.push({ side, flames, push: 0 });
  }
  const uniforms = { full: { value: 0 }, run: { value: new THREE.Vector2(0, 0) }, time: { value: 0 } };
  const cells = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "varying vec2 vOn; void main() { vOn = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    // The fourth channel is how far something shines beyond its edges.
    fragmentShader: /* glsl */ `varying vec2 vOn; uniform float full, time; uniform vec2 run;
      void main() {
        float at = vOn.y * ${CELLS}.0, cell = floor(at), y = fract(at), inside = smoothstep(0.1, 0.14, y) * smoothstep(0.9, 0.86, y) * smoothstep(0.06, 0.14, vOn.x) * smoothstep(0.94, 0.86, vOn.x);
        float lit = clamp(full * ${CELLS}.0 - cell, 0.0, 1.0), passing = run.y * exp(-pow((vOn.y - run.x) * 7.0, 2.0)), beat = 0.86 + 0.14 * sin(time * (3.0 + 5.0 * full) - cell * 0.8);
        vec3 tone = mix(vec3(0.12, 0.62, 1.0), vec3(0.62, 0.95, 1.0), full), color = mix(vec3(0.006, 0.01, 0.018), tone * (0.045 + 1.25 * lit * beat + 1.1 * passing), inside);
        gl_FragColor = vec4(color, inside * (lit * beat * 0.4 + passing * 0.35));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  for (const side of [-1, 1]) { const strip = new THREE.Mesh(new THREE.PlaneGeometry(.46, h * .8), cells); strip.position.set(side * (half + .74), 0, -.27); strip.userData.moves = strip.userData.unlit = true; face.add(strip); }
  const orbits = createGusts(face, { color: 0x4fb4ff, r: half + 3.6, z: -1, flat: .5 });
  let goal = 0, hold = 0;
  return {
    feel({ kind, side, force, rows, combo, level }: Moment) {
      // To go to the right it must blow to the left.
      if (kind === "move") for (const one of made) if (one.side === -side) one.push = 1;
      if (kind === "turn") orbits.blow(side, .5);
      if (kind === "drop") made[2].push = .5 + force;
      if (rows || level > 2) { goal = Math.max(goal, Math.min(1, Math.max(combo, rows > 3 ? 3 : level === 5 ? FULL : 1) / FULL)); hold = 3.5; uniforms.run.value.set(-.15, Math.min(1, .45 + rows * .18)); }
      if (kind === "start" || kind === "over") { goal = 0; if (kind === "start") uniforms.run.value.set(-.15, .7); }
    },
    step(seconds: number) {
      let moving = orbits.step(seconds);
      for (const one of made) {
        if (!one.push) continue;
        one.push *= Math.exp(-seconds * 11); if (one.push < .02) one.push = 0;
        for (const { uniforms: { strength, time } } of one.flames) { strength.value = Math.min(1.5, one.push * 1.5); time.value += seconds; }
        moving = true;
      }
      hold -= seconds; if (hold < 0) goal = Math.max(0, goal - seconds * .12);
      const { full, run, time } = uniforms, left = goal - full.value;
      full.value = Math.abs(left) < .002 ? goal : full.value + left * (1 - Math.exp(-seconds * 4));
      if (full.value) { time.value += seconds; moving = true; }
      if (run.value.y) { run.value.x += seconds * 1.9; if (run.value.x > 1.2) run.value.y = 0; moving = true; }
      return moving;
    },
  };
}
