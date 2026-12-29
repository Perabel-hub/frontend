import * as THREE from "three";
import { sheet, woodGrain } from "@/features/perabel/games/board/scene/scene-textures";

/**
 * One unit is about 4.5 cm. The top of the table is at y = 0, the board lies in the middle of it,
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
  };
};

type Place3 = [x: number, y: number, z: number];
type Turn = { x?: number; y?: number; z?: number };

export const matte = (color: number, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
export const finish = (color: number, roughness = 0.6, extra: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...extra });
export const shine = (color: number, strength = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength) });

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const rod = (r: number, h: number, top = r, sides = 24) => new THREE.CylinderGeometry(top, r, h, sides);
export const lathe = (points: [number, number][], sides = 48) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), sides);

export function put(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, [x, y, z]: Place3 = [0, 0, 0], turn: Turn = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(turn.x ?? 0, turn.y ?? 0, turn.z ?? 0);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export function group(parent: THREE.Object3D, [x, y, z]: Place3, turn = 0) {
  const made = new THREE.Group();
  made.position.set(x, y, z);
  made.rotation.y = turn;
  parent.add(made);
  return made;
}
export function tube(points: Place3[], radius: number, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed), 40, radius, 12, closed);
}
export const seeded = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;

export function grain(base: string, dark: string, repeat: number, seed = 7, lines = 260) {
  const texture = woodGrain(base, dark, seed, lines);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  return texture;
}
/** Floor boards or tiles: `rows` across the picture, each cut in `cuts` pieces of slightly different colour. */
export function planks(colors: string[], gap: string, rows: number, cuts: number, repeat: number, seed = 5) {
  const size = 1024, { context: c, texture } = sheet(size), random = seeded(seed);
  const high = size / rows, long = size / cuts;
  c.fillStyle = gap;
  c.fillRect(0, 0, size, size);
  for (let row = 0; row < rows; row++) {
    const shift = cuts > 1 ? random() * long : 0;
    for (let k = -1; k <= cuts; k++) {
      c.fillStyle = colors[Math.floor(random() * colors.length)];
      c.fillRect(k * long + shift + 1.5, row * high + 1.5, long - 3, high - 3);
    }
  }
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 8;
  return texture;
}
/** A picture drawn once, for signs, rugs and views from a window. */
export function picture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const { context, texture } = sheet(width, height);
  draw(context);
  texture.anisotropy = 4;
  return texture;
}

/** A table top with softly rounded edges; its upper face is at y = 0. */
export function slab(w: number, d: number, thick: number, corner: number, bevel = 0.18) {
  const x = w / 2 - bevel, y = d / 2 - bevel, r = Math.max(0.01, corner - bevel), shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y); shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - r); shape.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-x + r, y); shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + r); shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  const made = new THREE.ExtrudeGeometry(shape, { depth: thick - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 24 });
  made.rotateX(-Math.PI / 2);
  made.translate(0, bevel - thick, 0);
  // The grain runs along the table whatever its size.
  const at = made.getAttribute("position"), uv = made.getAttribute("uv");
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 24, (at.getZ(i) + at.getY(i)) / 24);
  return made;
}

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
