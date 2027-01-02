import * as THREE from "three";
import { carve, NOBI, STAR } from "@/features/perabel/solo/blocks/arcade/den/sprites";

type Spot = readonly [number, number, number];
/** Seconds of one hop */
const HOP = .36, TICK = 1 / 14;

/** Nobi and a few stars, made of small cubes, who come out of the television, hop over the desk and go into the other screen. They move in steps, like in their game. */
export function createGuests(room: THREE.Object3D) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, emissive: 0xffffff, emissiveIntensity: .16 });
  material.emissiveMap = null;
  const stars = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, emissive: 0xffc21a, emissiveIntensity: .7 }), gold = new THREE.MeshStandardMaterial({ color: 0xffc93a, roughness: .25, metalness: .6, emissive: 0xff9d12, emissiveIntensity: .45 });
  const shapes = { stand: carve(NOBI.stand), step: carve(NOBI.step), leap: carve(NOBI.leap) }, star = carve(STAR, 2);
  const each = Array.from({ length: 5 }, (_, i) => {
    const it = new THREE.Mesh(i < 2 ? shapes.leap : star, i < 2 ? material : stars);
    it.visible = false; it.userData.moves = true; it.castShadow = false; room.add(it);
    return { it, star: i > 1, way: [] as Spot[], t: Infinity, size: 1, gold: false };
  });
  return {
    /** Sends one of them along these places. */
    send(at: number, way: Spot[], wait = 0, golden = false) { const one = each[at]; if (one.t < (one.way.length - 1) * HOP) return; one.way = way; one.t = -wait; one.gold = golden; one.size = one.star ? .2 : .3; },
    get many() { return each.length; },
    clear() { for (const one of each) { one.t = Infinity; one.it.visible = false; } },
    step(seconds: number) {
      let any = false;
      for (const one of each) {
        const { it, way } = one, whole = (way.length - 1) * HOP;
        if (!(one.t < whole)) { it.visible = false; continue; }
        one.t += seconds; any = true;
        const t = Math.floor(one.t / TICK) * TICK;
        it.visible = t >= 0 && t < whole;
        if (!it.visible) continue;
        const leg = Math.min(way.length - 2, Math.floor(t / HOP)), k = t / HOP - leg, [ax, ay, az] = way[leg], [bx, by, bz] = way[leg + 1], high = one.star ? 3.2 : 2.4 + Math.abs(by - ay) * .25;
        it.position.set(ax + (bx - ax) * k, ay + (by - ay) * k + high * 4 * k * (1 - k), az + (bz - az) * k);
        // They are small when they leave the glass and when they go back into it.
        it.scale.setScalar(one.size * Math.min(1, .25 + t * 2.4, .25 + (whole - t) * 2.4));
        it.rotation.y = one.star ? t * 7 : bx < ax ? Math.PI - .35 : .35;
        if (!one.star) { it.geometry = k > .12 && k < .88 ? shapes.leap : leg % 2 ? shapes.step : shapes.stand; it.material = one.gold ? gold : material; }
      }
      return any;
    },
    dispose() { for (const made of [...Object.values(shapes), star]) made.dispose(); },
  };
}
export type Guests = ReturnType<typeof createGuests>;
