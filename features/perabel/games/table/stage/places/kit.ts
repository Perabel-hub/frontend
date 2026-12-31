import * as THREE from "three";
import type { Cookie } from "@/features/perabel/games/table/stage/effects/cookies";
import type { Air } from "@/features/perabel/games/table/stage/effects/particles";
import type { Beams, Grade } from "@/features/perabel/games/table/stage/effects/post";
import type { SkyName } from "@/features/perabel/games/table/stage/effects/sky";
import { createCloth } from "@/features/perabel/games/table/stage/cloth";
import { type Place3, box, group, lathe, matte, put, rod, slab, tube } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";

/**
 * One unit is about 4.5 cm. The top of the table is at y = 0, the game lies in the middle 12 by 11 units,
 * and the nearest player sits at +z.
 */
export type Setting = {
  /** What stands on the table. It is drawn sharply, with shadows. */
  table: THREE.Group;
  /** Everything further away. It is drawn a little out of focus, and only again when the view turns. */
  room: THREE.Scene;
  light: {
    exposure: number;
    lamp: { color: number; intensity: number; at: [number, number, number]; angle: number };
    sky: number; ground: number; ambient: number;
    rim: number; rimStrength: number;
    /** How strongly the room is mirrored in lacquer and stone. */
    mirror: number;
    /** How large the lamp is. A large one gives softer shadows. */
    size: number;
    /** What its light passes on the way to the table. */
    cookie?: Cookie;
  };
  /** Half the width of the room and its height over the table, on whose walls reflections lie. */
  walls: { half: number; high: number };
  /** What is outside, and how bright it is in this room. */
  sky: { name: SkyName; strength: number };
  air: Air;
  beams: Beams;
  grade: Grade;
};

let blot: THREE.CanvasTexture | undefined;
/** The soft dark patch under furniture. The room has no real shadows. */
export function shade(parent: THREE.Object3D, x: number, y: number, z: number, w: number, d: number, strength = 0.5) {
  blot ??= picture(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    fade.addColorStop(0, "#000f"); fade.addColorStop(0.55, "#0009"); fade.addColorStop(1, "#0000");
    c.fillStyle = fade;
    c.fillRect(0, 0, 128, 128);
  });
  const patch = put(parent, new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blot, transparent: true, opacity: strength, depthWrite: false }), [x, y, z], { x: -Math.PI / 2 });
  patch.renderOrder = 1;
}

/** Floor and four walls. `floor` is the height of the floor below the top of the table. */
export function shell(room: THREE.Scene, half: number, floor: number, high: number, ground: THREE.Material, wall: THREE.Material) {
  put(room, new THREE.PlaneGeometry(half * 2, half * 2), ground, [0, -floor, 0], { x: -Math.PI / 2 });
  for (let side = 0; side < 4; side++) put(onWall(room, side, half, -floor), new THREE.PlaneGeometry(half * 2, high), wall, [0, high / 2, 0]);
}
/** A group standing at the foot of one wall and facing the table: 0 is opposite the player, 1 left, 2 behind, 3 right. */
export function onWall(room: THREE.Object3D, side: number, half: number, floor: number) {
  const turn = side * Math.PI / 2;
  return group(room, [-Math.sin(turn) * half, floor, -Math.cos(turn) * half], turn);
}

export function chair(room: THREE.Object3D, at: Place3, turn: number, frame: THREE.Material, seat: THREE.Material, high = 10) {
  const made = group(room, at, turn);
  shade(made, 0, 0.12, 0, 17, 17, 0.55);
  put(made, slab(9.4, 9, 0.9, 2.4), seat, [0, high + 0.5, 0]);
  for (const x of [-3.9, 3.9]) for (const z of [-3.7, 3.7]) put(made, rod(0.36, high, 0.46, 10), frame, [x, high / 2, z]);
  put(made, tube([[-4, high, -4], [-4.4, high + 7, -4.9], [-2.6, high + 9.4, -5.3], [2.6, high + 9.4, -5.3], [4.4, high + 7, -4.9], [4, high, -4]], 0.42), frame);
  put(made, tube([[-3.9, high + 5, -4.7], [0, high + 5.2, -5.6], [3.9, high + 5, -4.7]], 0.75), seat);
  return made;
}
export function roundTable(room: THREE.Object3D, at: Place3, radius: number, high: number, top: THREE.Material, leg: THREE.Material) {
  const made = group(room, at);
  shade(made, 0, 0.1, 0, radius * 3, radius * 3, 0.6);
  put(made, rod(radius, 0.9, radius, 40), top, [0, high - 0.45, 0]);
  put(made, rod(0.7, high - 1), leg, [0, high / 2, 0]);
  put(made, lathe([[0, 0], [radius * 0.55, 0], [radius * 0.5, 0.4], [0.8, 1], [0, 1]], 28), leg);
  return made;
}
export function plant(parent: THREE.Object3D, at: Place3, size: number, pot: THREE.Material, leaf: THREE.Material, seed = 3) {
  const made = group(parent, at), random = seeded(seed);
  put(made, lathe([[0, 0], [0.62, 0], [0.9, 1.5], [1, 1.6], [0.9, 1.6], [0.8, 1.4], [0, 1.4]], 28), pot).scale.setScalar(size);
  const blade = new THREE.SphereGeometry(1, 10, 8).scale(0.3, 1, 0.07).translate(0, 1, 0);
  for (let i = 0; i < 26; i++) {
    const lean = 0.25 + random() * 0.95, mesh = put(made, blade, leaf, [0, size * 1.4, 0]);
    mesh.rotation.set(lean, i * 2.4, 0, "YXZ");
    mesh.scale.setScalar(size * (1 + random() * 0.65));
  }
  return made;
}
/** A cup, bowl or glass: outside, rim and inside, with something in it. */
export function cup(parent: THREE.Object3D, at: Place3, r: number, h: number, body: THREE.Material, drink: THREE.Material, foot = 0.62, fill = 0.78) {
  const made = group(parent, at);
  body.side = THREE.DoubleSide;
  put(made, lathe([[0, 0], [r * foot, 0], [r * (foot + 0.2), h * 0.18], [r * 0.95, h * 0.62], [r, h], [r * 0.93, h], [r * 0.87, h * 0.62], [r * foot * 0.9, h * 0.14], [0, h * 0.1]]), body);
  put(made, new THREE.CircleGeometry(r * 0.905, 36), drink, [0, h * fill, 0], { x: -Math.PI / 2 });
  return made;
}
/** A square of cloth that has fallen over a round or a square thing, and lies in folds on the table around it. */
export function draped(parent: THREE.Object3D, [x, y, z]: Place3, side: number, half: number, high: number, round: boolean, cloth: THREE.Material, turn = 0) {
  const lift = 0.05, made = createCloth({
    w: side, h: side, across: 40, down: 40, weight: 60, air: 0.96,
    at: (u, v, to) => { to.set((u - 0.5) * side, high + 0.3 + Math.sin(u * 9 + v * 4) * 0.05, (v - 0.5) * side); },
    push(p) {
      let rub = 0;
      const out = round ? Math.hypot(p.x, p.z) : Math.max(Math.abs(p.x), Math.abs(p.z)), reach = half + lift;
      if (out < reach && p.y < high + lift) {
        // Whatever is nearer: the top or the side
        if (reach - out < high + lift - p.y) {
          if (round) { p.x *= reach / out; p.z *= reach / out; } else if (Math.abs(p.x) > Math.abs(p.z)) p.x = Math.sign(p.x) * reach; else p.z = Math.sign(p.z) * reach;
        } else p.y = high + lift;
        rub = 0.6;
      }
      if (p.y < lift) { p.y = lift; rub = 0.7; }
      return rub;
    },
  });
  cloth.side = THREE.DoubleSide;
  return put(parent, made.rest(), cloth, [x, y, z], { y: turn });
}
/** Books side by side, or one on another when laid flat by the caller. */
export function books(parent: THREE.Object3D, width: number, rows: number, step: number, colors: number[], seed = 9) {
  const random = seeded(seed), spots: THREE.Matrix4[] = [], tones: THREE.Color[] = [];
  for (let row = 0; row < rows; row++) {
    for (let x = -width / 2; x < width / 2 - 1.3;) {
      const thick = 0.6 + random() * 0.8, high = step * (0.58 + random() * 0.24);
      if (random() > 0.07) {
        spots.push(new THREE.Matrix4().compose(new THREE.Vector3(x + thick / 2, row * step + high / 2, random() * 0.5), new THREE.Quaternion(), new THREE.Vector3(thick * 0.94, high, 4)));
        tones.push(new THREE.Color(colors[Math.floor(random() * colors.length)]).multiplyScalar(0.7 + random() * 0.6));
      }
      x += thick;
    }
  }
  const mesh = new THREE.InstancedMesh(box(1, 1, 1), matte(0xffffff), spots.length);
  spots.forEach((spot, i) => { mesh.setMatrixAt(i, spot); mesh.setColorAt(i, tones[i]); });
  parent.add(mesh);
}
export function glowLight(room: THREE.Scene, color: number, intensity: number, at: Place3) {
  const light = new THREE.PointLight(color, intensity, 0, 1.6);
  light.position.set(...at);
  room.add(light);
}
