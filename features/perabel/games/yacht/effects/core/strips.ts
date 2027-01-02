import * as THREE from "three";
import { trailFragment, trailVertex } from "@/features/perabel/games/yacht/effects/shaders/energy-trail";

export type StripLook = "ribbon" | "bolt" | "line" | "comet";
const LOOKS: StripLook[] = ["ribbon", "bolt", "line", "comet"];
export type Strip = {
  look: StripLook; color: THREE.Color; /** Half of its width, along the whole strip or at each place from 0 to 1, where 1 is the head. */ width: number | ((along: number) => number);
  power?: number; alpha?: number; seed?: number;
};
const ahead = new THREE.Vector3(), eye = new THREE.Vector3(), side = new THREE.Vector3();

/** Everything that is long: it is told anew for each picture, and all of it is drawn in one call. */
export function createStrips(parent: THREE.Object3D, most: number) {
  const shape = new THREE.BufferGeometry(), place = new Float32Array(most * 3), way = new Float32Array(most * 4), tone = new Float32Array(most * 4), index = new Uint16Array(most * 3);
  const parts = [new THREE.BufferAttribute(place, 3), new THREE.BufferAttribute(way, 4), new THREE.BufferAttribute(tone, 4)], order = new THREE.BufferAttribute(index, 1), time = { value: 0 };
  for (const part of [...parts, order]) part.setUsage(THREE.DynamicDrawUsage);
  ["position", "way", "tone"].forEach((name, i) => shape.setAttribute(name, parts[i]));
  shape.setIndex(order);
  shape.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({ vertexShader: trailVertex, fragmentShader: trailFragment, uniforms: { time }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(shape, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  mesh.userData.unlit = mesh.userData.moves = true;
  parent.add(mesh);
  let used = 0, sides = 0;
  const from = new THREE.Vector3();
  return {
    /** Begins a new picture, seen from here. */
    begin(camera: THREE.Vector3, now: number) { used = sides = 0; from.copy(camera); time.value = now; },
    /** Draws one strip through these places, its head being the last. */
    draw(points: THREE.Vector3[], { look, color, width, power = 1, alpha = 1, seed = 0 }: Strip, count = points.length) {
      if (count < 2 || alpha <= 0.003 || used + count * 2 > most) return;
      const first = used, kind = LOOKS.indexOf(look);
      for (let i = 0; i < count; i++) {
        const at = points[i], u = i / (count - 1), half = typeof width === "number" ? width : width(u);
        ahead.subVectors(points[Math.min(count - 1, i + 1)], points[Math.max(0, i - 1)]);
        side.crossVectors(ahead, eye.subVectors(from, at)).normalize().multiplyScalar(half);
        for (const s of [-1, 1]) {
          place[used * 3] = at.x + side.x * s; place[used * 3 + 1] = at.y + side.y * s; place[used * 3 + 2] = at.z + side.z * s;
          way[used * 4] = s; way[used * 4 + 1] = u; way[used * 4 + 2] = kind; way[used * 4 + 3] = seed;
          tone[used * 4] = color.r * power; tone[used * 4 + 1] = color.g * power; tone[used * 4 + 2] = color.b * power; tone[used * 4 + 3] = alpha;
          used++;
        }
        if (i) { const a = first + i * 2; for (const n of [a - 2, a - 1, a, a - 1, a + 1, a]) index[sides++] = n; }
      }
    },
    end() {
      shape.setDrawRange(0, sides);
      if (!used) return;
      parts.forEach((part) => { part.clearUpdateRanges(); part.addUpdateRange(0, used * part.itemSize); part.needsUpdate = true; });
      order.clearUpdateRanges(); order.addUpdateRange(0, sides); order.needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); shape.dispose(); material.dispose(); },
  };
}
export type Strips = ReturnType<typeof createStrips>;
