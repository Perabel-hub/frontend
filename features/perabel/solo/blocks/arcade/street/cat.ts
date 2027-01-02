import * as THREE from "three";
import { group } from "@/features/perabel/games/table/stage/shapes";
import { body, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { createBatch } from "@/features/perabel/solo/blocks/arcade/outdoors/batch";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";

const PACE = 6.5;
/** A ginger cat that sometimes comes along the ledge before the window, stops, looks in, and walks on. */
export function createCat(parent: THREE.Object3D, outdoors: Outdoors, { from, to, rest, y, z }: { from: number; to: number; /** Where it stops and looks in */ rest: number; y: number; z: number }) {
  const fur = outdoors.paint("fur", { tinted: true, grained: true, clear: true, look: "float fine = noise3(vec3(vGrain.x * 9.0, vGrain.yz * 9.0)), band = smoothstep(0.35, 0.75, 0.5 + 0.5 * sin(vGrain.x * 5.2 + 1.5 * noise3(vGrain.xyz * 1.3))); tone *= (0.78 + 0.4 * fine) * mix(1.0, 0.62, band); bumps = fine * 0.05; through = 0.1;" }), plain = outdoors.paint("cat face", { tinted: true, clear: true, look: "rough = 0.2;" });
  const cat = group(parent, [from, y, z]); cat.scale.setScalar(.92); cat.visible = false;
  const ginger = { tint: 0xd98a42, along: "x" as const }, pale = { tint: 0xf4e2c8, along: "x" as const }, part = (at: [number, number, number], build: (batch: ReturnType<typeof createBatch>) => void) => { const it = group(cat, at), batch = createBatch(it); build(batch); for (const mesh of batch.close()) { mesh.userData.clear = true; mesh.userData.mirrored = 0; } return it; };
  part([0, 0, 0], b => { b.add(fur, body([[-3.6, 4.5, .1, .1, .1], [-3.2, 4.5, 1.1, 1.2, .95], [-1.6, 4.3, 1.15, 1.35, 1.1], [.6, 4.2, 1.05, 1.25, 1.05], [2.2, 4.5, 1.15, 1.3, 1], [3.1, 5, .9, .9, .75], [3.7, 5.4, .1, .1, .1]], 30, 22), [0, 0, 0], ginger); b.add(fur, new THREE.SphereGeometry(1, 16, 12).scale(1.2, .5, .7), [1.6, 3.35, 0], pale); });
  const head = part([3.7, 6, 0], b => {
    b.add(fur, new THREE.SphereGeometry(1.3, 24, 18).scale(1, .92, 1.06), [.3, 0, 0], ginger); b.add(fur, new THREE.SphereGeometry(.62, 16, 12).scale(1, .72, 1.15), [1.3, -.35, 0], pale); b.add(plain, new THREE.SphereGeometry(.16, 8, 6), [1.9, -.12, 0], { tint: 0xd8707a });
    for (const s of [-1, 1]) { b.add(fur, new THREE.ConeGeometry(.55, 1.15, 12).scale(.55, 1, 1), [.15, 1.35, s * .78], { ...ginger, turn: [s * .3, 0, 0] }); b.add(plain, new THREE.ConeGeometry(.32, .8, 8).scale(.4, 1, 1), [.34, 1.28, s * .76], { tint: 0xe8a0a0, turn: [s * .3, 0, 0] }); b.add(plain, new THREE.SphereGeometry(.25, 12, 9), [1.24, .2, s * .58], { tint: 0xb9c84a }); b.add(plain, new THREE.SphereGeometry(.14, 8, 7).scale(.6, 1.3, .6), [1.44, .2, s * .64], { tint: 0x14100c }); for (const k of [-.15, .1]) b.add(plain, stem([[1.5, -.4, s * .4], [1.7, -.35 + k, s * 1.5], [1.6, -.4 + k * 2, s * 2.3]], () => .02, 6, 4), [0, 0, 0], { tint: 0xffffff }); }
  });
  const legs = ([[2.3, .55], [2.1, -.55], [-2.5, .6], [-2.7, -.6]] as const).map(([x, s]) => part([x, 3.9, s], b => { b.add(fur, stem([[0, .2, 0], [x < 0 ? -.35 : .1, -1.7, 0], [0, -3.2, 0], [.1, -3.6, 0]], t => x < 0 ? .62 - .36 * t : .46 - .16 * t, 14, 12), [0, 0, 0], ginger); b.add(fur, new THREE.SphereGeometry(.42, 12, 9).scale(1.35, .62, 1), [.3, -3.64, 0], pale); }));
  const tail = part([-3.4, 5, 0], b => b.add(fur, stem([[0, 0, 0], [-1.6, .4, 0], [-2.7, 2, 0], [-2.5, 4, 0], [-3.1, 5]].map(([x, y]) => [x, y, 0]) as [number, number, number][], t => .36 - .12 * t, 26, 10), [0, 0, 0], ginger));
  const until = Math.abs(rest - from) / PACE, whole = Math.abs(to - from) / PACE, LOOK = 3.4; let t = Infinity;
  return {
    call() { if (t === Infinity) t = 0; },
    step(seconds: number) {
      if (t === Infinity) return false;
      t += seconds;
      const rests = t > until && t < until + LOOK, walked = Math.min(t, until) + Math.max(0, t - until - LOOK), look = Math.max(0, Math.min(1, (t - until) * 2, (until + LOOK - t) * 2)), swing = rests ? 0 : 1, a = walked * 6.2;
      if (walked > whole) { t = Infinity; cat.visible = false; return false; }
      cat.visible = true; cat.position.x = from + Math.sign(to - from) * walked * PACE; cat.position.y = y + .08 * Math.abs(Math.sin(a)) * swing; cat.rotation.y = to > from ? 0 : Math.PI;
      head.rotation.y = -1.35 * look * (to > from ? 1 : -1); head.rotation.z = .1 * Math.sin(t * 1.7) * look + .05 * Math.sin(a * 2) * swing; head.rotation.x = .16 * Math.sin(t * .9) * look;
      legs.forEach((leg, i) => { leg.rotation.z = Math.sin(a + [0, Math.PI, Math.PI * .9, -.1 * Math.PI][i]) * .5 * swing; }); tail.rotation.x = Math.sin(t * 2.1) * .35; tail.rotation.z = .16 * Math.sin(t * 1.3);
      return true;
    },
  };
}
