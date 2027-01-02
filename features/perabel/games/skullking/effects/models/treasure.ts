import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FINISH } from "@/features/perabel/games/skullking/effects/core/glsl";
import { woodGrain } from "@/features/perabel/games/table/stage/textures";

const own = <T extends THREE.Material>(material: T) => { material.userData.own = true; return material; };
const box = (w: number, h: number, d: number, x: number, y: number, z: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, r).translate(x, y, z);
/** Half a barrel: the lid of a chest, open below. */
function vault(w: number, d: number, thick: number) {
  const arc = new THREE.Shape();
  arc.absellipse(0, 0, d / 2, d * 0.42, 0, Math.PI, false, 0);
  const hole = new THREE.Path(); hole.absellipse(0, 0, d / 2 - thick, d * 0.42 - thick, 0, Math.PI, false, 0);
  arc.holes.push(hole);
  return new THREE.ExtrudeGeometry(arc, { depth: w, bevelEnabled: false, curveSegments: 14 }).rotateY(Math.PI / 2).translate(-w / 2, 0, 0);
}
/** A chest of old wood with fittings of brass. Its hinge is at the back. One unit wide. */
export function createChest(parent: THREE.Object3D, shadows: boolean) {
  const wood = own(new THREE.MeshStandardMaterial({ map: woodGrain("#6b3d1c", "#2a1407", 5, 30), roughness: 0.62 })), brass = own(new THREE.MeshStandardMaterial({ color: 0xe0a33c, roughness: 0.3, metalness: 1, emissive: 0x4a2a06, emissiveIntensity: 0.5 })), dark = own(new THREE.MeshStandardMaterial({ color: 0x1a0d05, roughness: 1 })), hoard = own(new THREE.MeshStandardMaterial({ color: 0xffc040, roughness: 0.32, metalness: 1, emissive: 0x8a4a06, emissiveIntensity: 0.8 }));
  const all = new THREE.Group(), lid = new THREE.Group(), lock = new THREE.Group(), W = 1, H = 0.42, D = 0.64, shapes: THREE.BufferGeometry[] = [];
  const add = (to: THREE.Object3D, shape: THREE.BufferGeometry, material: THREE.Material) => { shapes.push(shape); const mesh = new THREE.Mesh(shape, material); mesh.castShadow = shadows; mesh.receiveShadow = true; to.add(mesh); };
  add(all, mergeGeometries([box(W, H, 0.05, 0, H / 2, D / 2), box(W, H, 0.05, 0, H / 2, -D / 2), box(0.05, H, D, W / 2, H / 2, 0), box(0.05, H, D, -W / 2, H / 2, 0), box(W, 0.04, D, 0, 0.03, 0)])!, wood);
  add(all, mergeGeometries([-0.36, 0, 0.36].flatMap((x) => [box(0.07, H + 0.02, 0.02, x, H / 2, D / 2 + 0.03, 0.008), box(0.07, H + 0.02, 0.02, x, H / 2, -D / 2 - 0.03, 0.008)]).concat([box(W + 0.05, 0.05, 0.03, 0, H - 0.02, D / 2 + 0.03, 0.01), box(W + 0.05, 0.05, 0.03, 0, 0.05, D / 2 + 0.03, 0.01), box(0.03, 0.05, D + 0.06, W / 2 + 0.03, H - 0.02, 0, 0.01), box(0.03, 0.05, D + 0.06, -W / 2 - 0.03, H - 0.02, 0, 0.01)]))!, brass);
  const heap = new THREE.SphereGeometry(0.5, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(W * 0.92, 0.36, D * 0.9), at = heap.attributes.position;
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.03);
  heap.computeVertexNormals();
  // Coins lie on top of the heap, each leant another way.
  const luck = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const coins = Array.from({ length: 78 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 78), a = i * 2.39996, x = Math.cos(a) * r * W * 0.43, z = Math.sin(a) * r * D * 0.42; return new THREE.CylinderGeometry(0.062, 0.062, 0.014, 16).rotateX((luck(i, 1) - 0.5) * 1.1).rotateZ((luck(i, 2) - 0.5) * 1.1).translate(x, H - 0.1 + 0.36 * 0.5 * Math.sqrt(Math.max(0, 1 - r * r * 0.9)) + luck(i, 3) * 0.02, z); });
  add(all, heap.translate(0, H - 0.1, 0), hoard); add(all, mergeGeometries(coins)!, brass); for (const coin of coins) coin.dispose();
  add(lid, vault(W, D, 0.05).translate(0, 0, D / 2), wood);
  add(lid, mergeGeometries([-0.36, 0, 0.36].map((x) => vault(0.07, D + 0.05, 0.03).scale(1, 1.04, 1).translate(x, 0, D / 2)))!, brass);
  add(lid, new THREE.PlaneGeometry(W - 0.06, D - 0.06).rotateX(Math.PI / 2).translate(0, 0.02, D / 2), dark);
  add(lock, mergeGeometries([box(0.16, 0.2, 0.05, 0, -0.03, 0, 0.02), new THREE.TorusGeometry(0.055, 0.016, 8, 18, Math.PI).translate(0, 0.07, 0)].map((shape) => shape.index ? shape.toNonIndexed() : shape))!, brass);
  lid.position.set(0, H, -D / 2); lock.position.set(0, H, D / 2 + 0.07);
  all.add(lid, lock);
  all.visible = false;
  all.userData.moves = true;
  parent.add(all);
  return {
    all, lid, lock,
    draw(x: number, y: number, z: number, size: number, turn: number, open: number, locked: number) {
      all.visible = size > 0.01; all.position.set(x, y, z); all.scale.setScalar(Math.max(0.01, size)); all.rotation.set(0, turn, 0);
      lid.rotation.x = -open * 1.95; lock.position.y = H - (1 - locked) * 0.38; lock.position.z = D / 2 + 0.07 + (1 - locked) * 0.2; lock.rotation.x = (1 - locked) * 1.4; lock.visible = locked > 0.02;
    },
    dispose() { all.removeFromParent(); for (const shape of shapes) shape.dispose(); wood.map?.dispose(); for (const one of [wood, brass, dark, hoard]) one.dispose(); },
  };
}
/** An anchor of forged iron that lies flat, its ring at 0 and its arms towards +x. One unit long. */
export function createAnchor(parent: THREE.Object3D, shadows: boolean) {
  const iron = own(new THREE.MeshStandardMaterial({ color: 0x59616b, roughness: 0.46, metalness: 0.85, emissive: 0x0c1016, emissiveIntensity: 1 })), all = new THREE.Group();
  const flat = (shape: THREE.BufferGeometry) => { const made = shape.index ? shape.toNonIndexed() : shape; made.deleteAttribute("uv"); return made; };
  const fluke = (side: number) => new THREE.ConeGeometry(0.095, 0.2, 4).scale(1, 1, 0.45).rotateX(Math.PI / 2).rotateY(side > 0 ? -2.5 : -0.64).translate(0.66, 0, side * 0.37);
  const shape = mergeGeometries([new THREE.TorusGeometry(0.07, 0.022, 8, 20).rotateX(Math.PI / 2).translate(0.02, 0, 0), new THREE.CylinderGeometry(0.05, 0.036, 0.84, 12).rotateZ(Math.PI / 2).translate(0.5, 0, 0), new THREE.CylinderGeometry(0.03, 0.03, 0.52, 10).rotateX(Math.PI / 2).translate(0.2, 0, 0), new THREE.SphereGeometry(0.045, 10, 8).translate(0.2, 0, 0.27), new THREE.SphereGeometry(0.045, 10, 8).translate(0.2, 0, -0.27), new THREE.TorusGeometry(0.4, 0.045, 10, 30, 2.3).rotateX(Math.PI / 2).rotateY(1.15).translate(0.52, 0, 0), fluke(1), fluke(-1)].map(flat))!;
  const mesh = new THREE.Mesh(shape, iron);
  mesh.castShadow = shadows; all.add(mesh); all.visible = false; all.userData.moves = true; parent.add(all);
  return {
    all,
    draw(x: number, y: number, z: number, size: number, turn: number, roll = 0) { all.visible = size > 0.01; all.position.set(x, y, z); all.scale.setScalar(Math.max(0.01, size)); all.rotation.set(roll, turn, 0, "YXZ"); },
    dispose() { all.removeFromParent(); shape.dispose(); iron.dispose(); },
  };
}
/** The crown of the king of pirates: a band with lilies, arches and red stones. Its foot is at 0, and it is one unit wide. */
export function createRegalia(parent: THREE.Object3D, shadows: boolean) {
  const gold = own(new THREE.MeshStandardMaterial({ color: 0xffc23c, roughness: 0.22, metalness: 1, emissive: 0x7a4304, emissiveIntensity: 0.55, side: THREE.DoubleSide })), stone = own(new THREE.MeshStandardMaterial({ color: 0xff1a24, roughness: 0.05, emissive: 0x8a0008, emissiveIntensity: 0.9, flatShading: true })), velvet = own(new THREE.MeshStandardMaterial({ color: 0x6d0a16, roughness: 1, side: THREE.DoubleSide }));
  const ghost = own(new THREE.ShaderMaterial({ uniforms: { tone: { value: new THREE.Color("#4dffb0") }, much: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, vertexShader: "varying vec3 face, look; varying float high; void main() { face = normalize(normalMatrix * normal); vec4 seen = modelViewMatrix * vec4(position, 1.0); look = seen.xyz; high = position.y; gl_Position = projectionMatrix * seen; }", fragmentShader: `uniform vec3 tone; uniform float much; varying vec3 face, look; varying float high; void main() { float rim = pow(1.0 - abs(dot(normalize(face), normalize(-look))), 1.6); float a = (0.14 + rim * 0.9) * much; gl_FragColor = vec4(tone * a * 1.3, a * 0.6);${FINISH}}` }));
  const all = new THREE.Group(), R = 0.44, parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(R, R * 0.96, 0.14, 40, 1, true), new THREE.TorusGeometry(R * 0.98, 0.028, 8, 44).rotateX(Math.PI / 2).translate(0, -0.07, 0), new THREE.TorusGeometry(R, 0.024, 8, 44).rotateX(Math.PI / 2).translate(0, 0.07, 0)], stones: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, tall = i % 2 ? 0.24 : 0.34, leaf = new THREE.Shape();
    leaf.moveTo(-0.11, 0); leaf.bezierCurveTo(-0.14, tall * 0.5, -0.05, tall * 0.55, 0, tall); leaf.bezierCurveTo(0.05, tall * 0.55, 0.14, tall * 0.5, 0.11, 0);
    parts.push(new THREE.ExtrudeGeometry(leaf, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).translate(0, 0.06, R - 0.02).rotateY(a), new THREE.SphereGeometry(0.035, 10, 8).translate(0, 0.08 + tall, R).rotateY(a));
    stones.push(new THREE.OctahedronGeometry(i % 2 ? 0.036 : 0.055).scale(1, 1.2, 0.6).translate(0, i % 2 ? 0 : 0.01, R + 0.02).rotateY(a));
  }
  for (const a of [0, Math.PI / 2]) parts.push(new THREE.TorusGeometry(R * 0.96, 0.026, 8, 30, Math.PI).scale(1, 1.12, 1).translate(0, 0.07, 0).rotateY(a));
  parts.push(new THREE.SphereGeometry(0.075, 16, 12).translate(0, 0.6, 0), new THREE.BoxGeometry(0.03, 0.14, 0.03).translate(0, 0.73, 0), new THREE.BoxGeometry(0.1, 0.03, 0.03).translate(0, 0.74, 0));
  stones.push(new THREE.OctahedronGeometry(0.05).translate(0, 0.66, 0.06));
  const shapes = [mergeGeometries(parts.map((one) => { const flat = one.index ? one.toNonIndexed() : one; flat.deleteAttribute("uv"); return flat; }))!, mergeGeometries(stones.map((one) => { const flat = one.index ? one.toNonIndexed() : one; return flat; }))!, new THREE.SphereGeometry(R * 0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1).translate(0, 0.02, 0)];
  /** Several may win together, and then each of them gets one. */
  const crowns = Array.from({ length: 4 }, (_, i) => { const group = i ? new THREE.Group() : all, meshes = [gold, stone, velvet].map((material, n) => { const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(shapes[n], material); mesh.castShadow = shadows; group.add(mesh); return mesh; }); group.visible = false; group.userData.moves = true; parent.add(group); return { group, meshes }; });
  for (const one of [...parts, ...stones]) one.dispose();
  return {
    all, hide() { for (const { group } of crowns) group.visible = false; },
    /** With `spirit` from 0 to 1 it is only the ghost of a crown, seen so far. */
    draw(x: number, y: number, z: number, size: number, turn: number, tilt = 0, spirit?: number, which = 0) {
      const one = crowns[which];
      if (!one) return;
      const { group, meshes } = one, real = spirit === undefined;
      group.visible = size > 0.01; group.position.set(x, y, z); group.scale.setScalar(Math.max(0.01, size)); group.rotation.set(tilt, turn, 0);
      meshes[0].material = real ? gold : ghost; meshes[1].material = real ? stone : ghost; meshes[2].visible = real;
      if (!real) ghost.uniforms.much.value = spirit;
      for (const mesh of meshes) mesh.castShadow = real && shadows;
    },
    dispose() { for (const { group } of crowns) group.removeFromParent(); for (const shape of shapes) shape.dispose(); for (const one of [gold, stone, velvet, ghost]) one.dispose(); },
  };
}
/** Stamps of brass with a wooden handle, seen mostly from above. One unit wide, and its face is at 0. */
export function createStamps(parent: THREE.Object3D, shadows: boolean, most = 8) {
  const brass = own(new THREE.MeshStandardMaterial({ color: 0xe2a63c, roughness: 0.26, metalness: 1, emissive: 0x4a2a06, emissiveIntensity: 0.5 })), wood = own(new THREE.MeshStandardMaterial({ map: woodGrain("#7a4422", "#331807", 5, 30), roughness: 0.42 })), line = (points: [number, number][]) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 32);
  const shapes = [line([[0, 0], [0.47, 0], [0.5, 0.04], [0.5, 0.13], [0.44, 0.19], [0.2, 0.24], [0.16, 0.34], [0.2, 0.4], [0, 0.4]]), line([[0, 0.4], [0.15, 0.4], [0.12, 0.55], [0.2, 0.8], [0.25, 1], [0.21, 1.16], [0, 1.24]])];
  const all = Array.from({ length: most }, () => { const group = new THREE.Group(); [brass, wood].forEach((material, i) => { const mesh = new THREE.Mesh(shapes[i], material); mesh.castShadow = shadows; group.add(mesh); }); group.visible = false; group.userData.moves = true; parent.add(group); return group; });
  let used = 0;
  return {
    all, begin() { used = 0; for (const one of all) one.visible = false; },
    draw(x: number, y: number, z: number, size: number, tilt = 0) { const one = all[used++]; if (!one) return; one.visible = true; one.position.set(x, y, z); one.scale.setScalar(size); one.rotation.set(tilt, 0, tilt * 0.6); },
    dispose() { for (const one of all) one.removeFromParent(); for (const shape of shapes) shape.dispose(); brass.dispose(); wood.map?.dispose(); wood.dispose(); },
  };
}
