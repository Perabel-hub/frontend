import * as THREE from "three";
import { createCloth } from "@/features/perabel/games/table/stage/cloth";
import { box, group, put, type Place3 } from "@/features/perabel/games/table/stage/shapes";

type Way = { x: number; y: number; z: number };
export type Banner = { at: Place3; w: number; h: number; cloth: THREE.Material; bar: THREE.Material; wind: Way; turn?: number;
  /** A flag is held along its left side instead of its upper one. */ flag?: boolean };

/** Cloth that hangs or flies in the wind. Each has a gust of its own, unless the place has a wind (`blows`) that all of them share. */
export function createBanners(parent: THREE.Object3D, banners: Banner[], blows?: (x: number, z: number) => number) {
  const made = banners.map(({ at, w, h, cloth: finish, bar, wind, turn = 0, flag }, i) => {
    const place = group(parent, at, turn);
    place.userData.moves = true;
    const cloth = createCloth({
      w, h, across: flag ? 14 : 8, down: flag ? 9 : 16, weight: 26, air: .992,
      at: (u, v, to) => { to.set((flag ? u : u - .5) * w, -v * h, Math.sin(u * 5 + v * 7) * .08); },
      held: flag ? u => u === 0 : (_, v) => v === 0,
    });
    if (!flag) put(place, box(w + .8, .34, .34), bar);
    const mesh = put(place, cloth.geometry, finish);
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    return { cloth, wind, at, phase: i * 2.3 };
  });
  let last = 0;
  return {
    /** Moves to a time in seconds. */
    step(seconds: number) {
      const passed = Math.min(.05, Math.max(0, seconds - last));
      last = seconds;
      for (const { cloth, wind, at, phase } of made) {
        const gust = blows ? blows(at[0], at[2]) * 1.25 : .55 + .45 * Math.sin(seconds * .7 + phase) + .3 * Math.sin(seconds * 1.9 + phase * 2);
        cloth.step(passed, (x, y, z, to) => {
          const flutter = Math.sin(seconds * 5 + x * .8 + y * .5 + phase);
          to.set(wind.x * gust + flutter * Math.abs(wind.z) * .2, wind.y * gust, wind.z * gust * (.6 + .4 * flutter) + flutter * Math.abs(wind.x) * .35);
        });
      }
    },
  };
}
