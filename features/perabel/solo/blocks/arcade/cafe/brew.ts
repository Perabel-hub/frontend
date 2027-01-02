import * as THREE from "three";
import { createSpring } from "@/features/perabel/shared/effects/spring";
import { group, rod, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import type { Indoors } from "@/features/perabel/solo/blocks/arcade/cafe/finish";
import { createBatch } from "@/features/perabel/solo/blocks/arcade/outdoors/batch";

/** The parts of the machine that work: two needles, small lamps beside the buttons, and coffee that runs into the cups. */
export function createBrew(parent: THREE.Object3D, f: Indoors, at: Place3, turn: number) {
  const place = group(parent, at, turn), home = [.9, -.5], shape = () => { const made = new THREE.BufferGeometry(); made.setAttribute("position", new THREE.Float32BufferAttribute([-.056, -.3, 0, .056, -.3, 0, 0, .98, 0], 3)); made.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); return made; };
  const needles = [-6.3, 6.3].map((x, i) => { const it = group(place, [x, 12.5, 5.43]), batch = createBatch(it); batch.add(f.iron, shape(), [0, 0, 0], { tint: 0xa82a20 }); batch.close(); it.rotation.z = home[i]; return { it, spring: createSpring(60, 2.6) }; });
  const lamps = [0xffb040, 0x7dff8a].map((color, i) => { const made = f.make(`signal ${i}`, "glaze", { color, rough: .3, emissive: color, emissiveIntensity: 0, plain: true }) as THREE.MeshStandardMaterial; for (const x of [-3.85, 1.65]) { const bulb = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 9), made); bulb.position.set(x + i * 2.2, 12.35, 5.28); bulb.userData.moves = true; place.add(bulb); } return made; });
  const liquid = f.make("stream", "glaze", { color: 0x6a3212, rough: .12, plain: true }), streams = [-4.7, 4.7].flatMap(x => [-.7, .7].map(s => { const it = new THREE.Mesh(rod(.1, 1, .07, 8).translate(0, -.5, 0), liquid); it.position.set(x + s, 5.42, 2.3); it.visible = false; it.userData.moves = true; place.add(it); return it; }));
  let signal = 0, runs = Infinity, press = 0, clock = 0;
  return {
    /** The needles jump, and the lamps beside the buttons light up. */
    press(much: number) { press = Math.max(press, much); signal = Math.max(signal, 1.6); needles.forEach(({ spring }, i) => { spring.hit((i ? -7 : -10) * much); }); },
    /** Coffee runs for about two seconds. */
    brew() { runs = 0; signal = 2.8; press = Math.max(press, .7); },
    step(seconds: number) {
      let any = false; clock += seconds;
      if (signal > 0) { signal = Math.max(0, signal - seconds); any = true; } lamps.forEach((lamp, i) => { lamp.emissiveIntensity = signal > 0 ? 1.5 * (Math.sin(clock * 9 + i * 3.1) > 0 ? 1 : .15) : 0; });
      press *= Math.exp(-seconds * .9); if (press > .004) any = true;
      needles.forEach(({ it, spring }, i) => { spring.goal = -press * (i ? .5 : .95); if (spring.step(seconds)) any = true; it.rotation.z = home[i] + Math.max(-2, Math.min(.5, spring.at)) + press * .05 * Math.sin(clock * 31 + i); });
      if (runs < 2.4) { runs += seconds; any = true; }
      // The stream falls first and breaks off from above at the end.
      const head = Math.min(1, runs / .16), tail = Math.max(0, (runs - 2.1) / .2);
      for (const [i, it] of streams.entries()) { it.visible = runs < 2.3; it.scale.set(1 + .14 * Math.sin(clock * 23 + i * 2), Math.max(.01, head - Math.min(head, tail)) * 1.1, 1 + .14 * Math.cos(clock * 19 + i)); it.position.y = 5.42 - Math.min(1, tail) * 1.1; }
      return any;
    },
  };
}
export type Brew = ReturnType<typeof createBrew>;
