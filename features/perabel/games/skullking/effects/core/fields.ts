import * as THREE from "three";
import { FINISH, FX_NOISE } from "@/features/perabel/games/skullking/effects/core/glsl";
import { LIGHT, LOOK_TOOLS, SOLID, type Look2 } from "@/features/perabel/games/skullking/effects/core/looks";
import type { Spot3 } from "@/features/perabel/games/skullking/effects/core/particles";
import { ACROSS, CARD_TABLE } from "@/features/perabel/games/table-game/things";

export type Field = {
  /** Half of its width, and of its depth when that is different. */
  size: number; tall?: number;
  /** Radians counter-clockwise, seen from above. */
  turn?: number; /** Any other way it is turned. Without one it lies on the table. */ tilt?: THREE.Quaternion;
  a: THREE.Color; b?: THREE.Color; power?: number; alpha?: number; k?: [number?, number?, number?, number?]; seed?: number;
  /** Painted after the cards instead of below them. */
  over?: boolean;
};
const LYING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), Z = new THREE.Vector3(0, 0, 1), turned = new THREE.Quaternion();
const vertex = /* glsl */ `attribute vec4 place, turn, ka, aa, bb; attribute vec2 wide; varying vec2 spot, land; varying vec4 vk, va, vb; varying float vsize, low;
vec3 by(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() { spot = position.xy; vec3 at = place.xyz + by(turn, vec3(position.xy * vec2(place.w, wide.x), 0.0)); land = at.xz; low = step(place.y, 0.06); vk = ka; va = aa; vb = bb; vsize = place.w; gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0); }`;
const ALL = { ...SOLID, ...LIGHT };
export const looks = Object.keys(ALL) as Look2[];
const fragment = (look: Look2) => /* glsl */ `uniform float time, glowing; varying vec2 spot, land; varying vec4 vk, va, vb; varying float vsize, low; ${FX_NOISE} ${LOOK_TOOLS}
void main() {
  vec2 q = spot, p = vec2(spot.x * vsize, spot.y * vsize * vb.a); float size = vsize, r = length(p), way = atan(p.y, p.x), seed = floor(va.a) * 0.618, a = 0.0; vec4 K = vk; vec3 A = va.rgb, B = vb.rgb, color = A;
  ${ALL[look]}
  // Nothing of the table leaves its cloth, and nothing ends in a straight line.
  vec2 cloth = vec2(${(ACROSS / 2 - 0.06).toFixed(2)}, ${(CARD_TABLE.deep / 2 - 0.06).toFixed(2)}) - abs(land); a *= mix(1.0, smoothstep(0.0, 0.12, min(cloth.x, cloth.y)), low) * smoothstep(1.0, 0.985, max(abs(q.x), abs(q.y)));
  a *= fract(va.a) * 1.0101; if (!(a > 0.004)) discard;
  gl_FragColor = ${look in LIGHT ? "vec4(color * a, min(a, 1.0) * glowing)" : "vec4(color, clamp(a, 0.0, 1.0))"};${FINISH}}`;

/** Flat pictures on the table and in the air, told anew for each picture. Everything of one look takes one draw call. */
export function createFields(parent: THREE.Object3D, most = 18) {
  const corners = new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3), time = { value: 0 }, glowing = { value: 0.7 };
  const finishes = new Map<Look2, THREE.ShaderMaterial>(), layers = new Map<string, ReturnType<typeof layer>>();
  function finish(look: Look2) {
    let made = finishes.get(look);
    if (!made) finishes.set(look, made = new THREE.ShaderMaterial({
      name: look, uniforms: { time, glowing }, vertexShader: vertex, fragmentShader: fragment(look), transparent: true, depthWrite: false, side: THREE.DoubleSide,
      ...(look in LIGHT ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor } : {}),
    }));
    return made;
  }
  function layer(look: Look2, over: boolean) {
    const shape = new THREE.InstancedBufferGeometry(), part = (name: string, size: number) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, made); return made; };
    const parts = { place: part("place", 4), turn: part("turn", 4), ka: part("ka", 4), aa: part("aa", 4), bb: part("bb", 4), wide: part("wide", 2) };
    shape.setAttribute("position", corners);
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    shape.instanceCount = 0;
    const mesh = new THREE.Mesh(shape, finish(look)), light = look in LIGHT;
    mesh.frustumCulled = mesh.visible = false;
    mesh.renderOrder = over ? light ? 4 : 3 : light ? -1 : -2;
    mesh.userData.unlit = mesh.userData.moves = true;
    parent.add(mesh);
    return { mesh, shape, parts };
  }
  return {
    /** One of each look, so that all shaders can be prepared. */
    warm() { for (const look of looks) if (!layers.has(`${look}/false`)) layers.set(`${look}/false`, layer(look, false)); },
    get meshes() { return [...layers.values()].map(({ mesh }) => mesh); }, glowing,
    begin(now: number) { time.value = now; for (const { shape, mesh } of layers.values()) { shape.instanceCount = 0; mesh.visible = false; } },
    draw(look: Look2, at: Spot3, { size, tall = size, turn = 0, tilt, a, b = a, power = 1, alpha = 1, k = [], seed = 0, over = false }: Field) {
      if (alpha <= 0.004 || size <= 0) return;
      const key = `${look}/${over}`;
      let on = layers.get(key);
      if (!on) layers.set(key, on = layer(look, over));
      const { shape, parts, mesh } = on, i = shape.instanceCount;
      if (i >= most) return;
      shape.instanceCount++;
      mesh.visible = true;
      const lies = tilt ?? (turn ? turned.copy(LYING).multiply(lean.setFromAxisAngle(Z, turn)) : LYING);
      // What is painted on the table stays below the faces of the cards that lie on it.
      parts.place.setXYZW(i, at.x, !over && !tilt && at.y < 0.1 ? 0.018 + Math.max(0, at.y - 0.032) * 0.2 : at.y, at.z, size);
      parts.turn.setXYZW(i, lies.x, lies.y, lies.z, lies.w);
      parts.ka.setXYZW(i, k[0] ?? 0, k[1] ?? 0, k[2] ?? 0, k[3] ?? 0);
      // The seed is the whole part, and how much of it is seen the rest.
      parts.aa.setXYZW(i, a.r * power, a.g * power, a.b * power, Math.floor(Math.abs(seed)) % 500 + Math.min(0.99, alpha * 0.99));
      parts.bb.setXYZW(i, b.r * power, b.g * power, b.b * power, tall / size);
      parts.wide.setXY(i, tall, 0);
    },
    end() { for (const { shape, parts } of layers.values()) if (shape.instanceCount) for (const part of Object.values(parts)) { part.clearUpdateRanges(); part.addUpdateRange(0, shape.instanceCount * part.itemSize); part.needsUpdate = true; } },
    dispose() { for (const { mesh, shape } of layers.values()) { mesh.removeFromParent(); shape.dispose(); } for (const made of finishes.values()) made.dispose(); },
  };
}
const lean = new THREE.Quaternion();
export type Fields = ReturnType<typeof createFields>;
