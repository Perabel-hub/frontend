import * as THREE from "three";
import { box, group, put } from "@/features/perabel/games/table/stage/shapes";
import type { Layout } from "@/features/perabel/solo/blocks/arcade/layout";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";
import { createSpring } from "@/features/perabel/shared/effects/spring";

/** The small lights of the player's own machine: two rows of lamps along which every move runs, a tube up each side that a cleared row climbs, and a lock that closes around what is held. */
export function createLeds(face: THREE.Group, layout: Layout, chrome: THREE.Material) {
  const { w, h, hold } = layout, run = { value: new THREE.Vector4(0, 0, 1, 0) }, rise = { value: new THREE.Vector2(0, 0) }, lock = { value: new THREE.Vector4(hold.x, hold.y, 0, 0) }, calls = { value: 0 }, uniforms = { run, rise, lock, calls };
  const code = (color: string, body: string) => ({ uniforms, head: "uniform vec4 run, lock; uniform vec2 rise; uniform float calls;", air: `{ float lit = 0.0; ${body} gl_FragColor.rgb *= ${color}; gl_FragColor.a += clamp(lit * 0.5, 0.0, 1.0); }` });
  // run: where the light is, how strong, which way it goes. rise: how high it has climbed and how strong it is.
  const lamps = patched(new THREE.MeshBasicMaterial({ color: 0x59dcff }), "led row", code("0.16 + lit * vec3(1.9)", "float off = (vPlace.x - run.x) * run.z; lit = run.y * (off > 0.0 ? exp(-off * off * 1.4) : exp(off * 0.55)) + calls * (0.5 + 0.5 * sin(vPlace.x * 1.1 - calls * 14.0));"));
  const row = new THREE.Group();
  for (const y of [h / 2 - .36, .34 - h / 2]) for (let x = 1 - w / 2; x <= w / 2 - .9; x += .62) put(row, box(.34, .2, .16), lamps, [x, y, .3]).castShadow = false;
  face.add(row);
  // Two bolts of chrome slide over the edge of the hold and a light runs once around it.
  const ring = patched(new THREE.MeshBasicMaterial({ color: 0xff7cc4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), "hold ring", { uniforms, head: "uniform vec4 lock;", air: "{ float a = atan(vPlace.y - lock.y, vPlace.x - lock.x) / 6.2832 + 0.5, off = fract(a - lock.z); gl_FragColor.a = lock.w * (exp(-off * 7.0) + 0.25); gl_FragColor.rgb *= 2.0; }" });
  const a = hold.w / 2 + .15, b = hold.h / 2 + .15, glow = group(face, [hold.x, hold.y, .42]);
  glow.userData.moves = true;
  for (const side of [-1, 1]) { put(glow, box(.14, b * 2, .05), ring, [side * a, 0, 0]).castShadow = false; put(glow, box(a * 2, .14, .05), ring, [0, side * b, 0]).castShadow = false; }
  glow.visible = false;
  const bolts = [-1, 1].map(side => { const bolt = group(face, [hold.x + side * (a + .1), hold.y, .34]); bolt.userData.moves = true; put(bolt, box(.5, .9, .34), chrome); put(bolt, box(.16, .5, .42), chrome, [-side * .3, 0, 0]); return { bolt, side, home: bolt.position.x, spring: createSpring(900, 26) }; });
  return {
    /** A tube that the light of cleared rows climbs, and its usual strength */
    side: (material: THREE.MeshBasicMaterial, glow: number) => patched(material, `led side ${glow}`, { uniforms, head: "uniform vec2 rise;", air: `{ float off = vPlace.y - rise.x, lit = rise.y * (off > 0.0 ? exp(-off * off * 0.3) : exp(off * 0.16)); gl_FragColor.rgb = gl_FragColor.rgb * (1.0 + lit * 1.6) + vec3(0.5) * lit * lit; gl_FragColor.a += ${glow.toFixed(2)}; }` }),
    feel({ kind, side, rows, level }: Moment) {
      if (kind === "move") run.value.set(-side * w * .34, .85, side, side * 46);
      if (kind === "turn") run.value.set(0, .6, side, side * 34);
      if (kind === "hold") { lock.value.z = 0; lock.value.w = 1; glow.visible = true; for (const { spring } of bolts) { spring.set(-.34); spring.goal = 0; } }
      if (rows) rise.value.set(-h / 2 - 9, Math.min(1.5, .7 + rows * .2));
      if (level > 3) calls.value = 1.4;
      if (kind === "count") run.value.set(-w / 2, .7, 1, 40);
      if (kind === "start") rise.value.set(-h / 2 - 9, .8);
    },
    step(seconds: number) {
      let moving = false;
      if (run.value.y) { run.value.x += run.value.w * seconds; run.value.y *= Math.exp(-seconds * 4.2); if (run.value.y < .02) run.value.y = 0; moving = true; }
      if (rise.value.y) { rise.value.x += seconds * 66; rise.value.y *= Math.exp(-seconds * 1.7); if (rise.value.y < .02 || rise.value.x > h) rise.value.y = 0; moving = true; }
      if (lock.value.w) { lock.value.z += seconds * 2.6; lock.value.w *= Math.exp(-seconds * 3.4); if (lock.value.w < .02) { lock.value.w = 0; glow.visible = false; } moving = true; }
      if (calls.value) { calls.value = Math.max(0, calls.value - seconds * .8); moving = true; }
      for (const { bolt, side, home, spring } of bolts) { if (spring.step(seconds)) moving = true; bolt.position.x = home - side * spring.at; }
      return moving;
    },
  };
}
