import * as THREE from "three";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import type { Setting } from "@/features/perabel/games/table/stage/places/kit";
import { finish, put, slab } from "@/features/perabel/games/table/stage/shapes";
import { grain } from "@/features/perabel/games/table/stage/textures";

/** Nothing but a wooden table in even light. */
export function plain(): Setting {
  const table = new THREE.Group(), room = new THREE.Scene();
  put(table, slab(46, 32, 1.5, 1.4, 0.3), madeOf(finish(0xffffff, 0.6, { map: grain("#c79a68", "#9c6f41", 1, 21, 260) }), "wood"));
  // A pale room without walls; the soft light from above is all there is to be mirrored.
  room.add(new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.MeshBasicMaterial({ color: 0xdcd8cf, side: THREE.BackSide })));
  return { table, room, light: { exposure: 1, lamp: { color: 0xfff6e8, intensity: 3300, at: [-10, 24, -5], angle: 0.62 }, sky: 0xffffff, ground: 0xb8a68c, ambient: 1.3, rim: 0xdfe8ff, rimStrength: 0.4, mirror: 0.3, size: 1.6 }, walls: { half: 90, high: 90 },
    sky: { name: "noon", strength: 1 },
    air: { drift: { look: "dust", count: 0, color: 0xffffff, size: 0.1, strength: 0 }, steam: [] },
    beams: { strength: 0, rays: 0 },
    grade: { shadows: 0xf8f9ff, lights: 0xfffdf6, contrast: 0.14, saturation: 1.04, vignette: 0.12 },
  };
}
