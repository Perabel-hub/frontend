import * as THREE from "three";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { patch, type Uniforms } from "@/features/perabel/games/mahjong/cinematic/materials/patch";

/**
 * Land whose height is told by GLSL: `float land(vec2 p)`. Its points are raised by the graphics card, and every pixel finds its own slope,
 * so that ridges stay sharp wherever the camera goes. `color` may use `slope`, 1 where it is flat, and `tall`, the height.
 */
export function createLand(set: Stage, { size, steps, land, color, light = "", rough = 0.9, uniforms = {}, head = "", fine = 0.02, hole = "" }: { size: [number, number]; steps: [number, number]; land: string; color: string; light?: string; rough?: number; uniforms?: Uniforms; head?: string; /** How far apart the slope is measured. */ fine?: number; hole?: string }) {
  const much = set.tier.specks < 0.5 ? 0.45 : set.tier.specks < 1 ? 0.7 : 1, shape = new THREE.PlaneGeometry(...size, Math.round(steps[0] * much), Math.round(steps[1] * much)); shape.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(shape, patch(new THREE.MeshStandardMaterial({ roughness: rough }), { time: set.time, ...uniforms }, {
    head: `uniform float time; ${head}\n${land}`, varying: "varying vec2 on;", turn: "on = position.xz;", move: "transformed.y += land(on);",
    color: `${hole} float e = ${fine.toFixed(4)} * (1.0 + length(vViewPosition) * 0.08), h0 = land(on), hx = land(on + vec2(e, 0.0)) - h0, hz = land(on + vec2(0.0, e)) - h0; vec3 slopeN = normalize(vec3(-hx, e, -hz)); float slope = slopeN.y, tall = h0; ${color}`,
    bump: "", light,
  })); const made = mesh.material, before = made.onBeforeCompile; made.onBeforeCompile = (shader, renderer) => { before(shader, renderer); shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(slopeN, 0.0)).xyz);"); };
  mesh.receiveShadow = true; mesh.frustumCulled = false; set.scene.add(mesh); return mesh;
}
