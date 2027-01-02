import * as THREE from "three";
import { sheetFragment, sheetLooks, sheetVertex, type SheetLook } from "@/features/perabel/games/yacht/effects/shaders/glow";

export type Sheet = {
  /** Half of its width, and of its height when that is different. */
  size: number; tall?: number;
  /** Without one it lies on the table. */
  turn?: THREE.Quaternion;
  color: THREE.Color; power?: number; alpha?: number;
  /**
   * What only this look knows: ring [radius, thickness, luck], polygon [sides, drawn, filled], rays [how many, turned, luck, hole], sun [radius], core [radius], orbit [pieces, broken, lit side],
   * star [-, drawn], embers and spill and beam [-, -, luck], frame [line, where the light is, filled, light], fan [blades, colours, luck, hole], aurora [colours, -, luck], bloom [petals, open], gauge [full], lock [closed, shine, strength], shade [softness], room [half width and half depth of the hole, how soft its edge is].
   */
  more?: [number?, number?, number?, number?];
  /** Seen even where something stands in front of it. */
  over?: boolean;
  /** Painted over what is behind it instead of adding light. */
  dark?: boolean;
};
/** Turns a sheet so that it lies on the table with its upper edge to the far side. */
export const lying = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

/** Flat pictures of light, told anew for each picture of the table. They take four draw calls at most. */
export function createSheets(parent: THREE.Object3D, most: number) {
  const corners = new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3), time = { value: 0 };
  const layer = (over: boolean, dark: boolean, order: number) => {
    const shape = new THREE.InstancedBufferGeometry(), part = (name: string, size: number) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, made); return made; };
    const parts = { place: part("place", 4), turn: part("turn", 4), tone: part("tone", 4), more: part("more", 4), kind: part("kind", 3) };
    shape.setAttribute("position", corners);
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    shape.instanceCount = 0;
    const material = new THREE.ShaderMaterial({ vertexShader: sheetVertex, fragmentShader: sheetFragment, uniforms: { time }, transparent: true, depthWrite: false, depthTest: !over, side: THREE.DoubleSide, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(shape, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    mesh.userData.unlit = mesh.userData.moves = true;
    parent.add(mesh);
    return { mesh, shape, parts, material };
  };
  const layers = [layer(false, false, 3), layer(true, false, 9), layer(false, true, 2), layer(true, true, 1)];
  return {
    begin(now: number) { time.value = now; for (const { shape } of layers) shape.instanceCount = 0; },
    draw(look: SheetLook, at: { x: number; y: number; z: number }, { size, tall = size, turn = lying, color, power = 1, alpha = 1, more = [], over, dark }: Sheet) {
      const { shape, parts } = layers[Number(!!dark) * 2 + Number(!!over)], i = shape.instanceCount;
      if (i >= most || alpha <= 0.003 || size <= 0) return;
      shape.instanceCount++;
      parts.place.setXYZW(i, at.x, at.y, at.z, size);
      parts.turn.setXYZW(i, turn.x, turn.y, turn.z, turn.w);
      parts.tone.setXYZW(i, color.r * power, color.g * power, color.b * power, alpha);
      parts.more.setXYZW(i, more[0] ?? 0, more[1] ?? 0, more[2] ?? 0, more[3] ?? 0);
      parts.kind.setXYZ(i, sheetLooks.indexOf(look), tall, 0);
    },
    end() {
      for (const { shape, parts } of layers) if (shape.instanceCount) for (const part of Object.values(parts)) { part.clearUpdateRanges(); part.addUpdateRange(0, shape.instanceCount * part.itemSize); part.needsUpdate = true; }
    },
    dispose() { for (const { mesh, shape, material } of layers) { mesh.removeFromParent(); shape.dispose(); material.dispose(); } },
  };
}
export type Sheets = ReturnType<typeof createSheets>;
