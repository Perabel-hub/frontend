import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { patch } from "@/features/perabel/games/mahjong/cinematic/materials/patch";

const FONT = '"Noto Serif KR", "Batang", "Yu Mincho", serif';
/** Plates of solid gold with raised letters: a name over a smaller line. In any language the name is as large as the plate allows. */
export function createPlaque(set: Stage, name: string, below: string, { size = [1.7, 1], deep = 0.16, color = "#d99a34", wide = 512 }: { size?: [number, number]; deep?: number; color?: string; wide?: number } = {}) {
  const [w, h] = size, high = Math.round(wide * h / w), sheet = () => { const canvas = document.createElement("canvas"); canvas.width = wide; canvas.height = high; return [canvas, canvas.getContext("2d")!] as const; }, [front, c] = sheet(), [all, a] = sheet();
  c.fillStyle = c.strokeStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; const write = (text: string, y: number, most: number) => { let px = most; c.font = `900 ${px}px ${FONT}`; px = Math.min(px, px * wide * 0.8 / c.measureText(text).width); c.font = `900 ${px}px ${FONT}`; c.fillText(text, wide / 2, y); };
  write(name, high * (below ? 0.39 : 0.52), high * (below ? 0.4 : 0.72)); if (below) write(below, high * 0.73, high * 0.24); c.lineWidth = high * 0.018; c.strokeRect(wide * 0.045, high * 0.07, wide * 0.91, high * 0.86); c.lineWidth = high * 0.007; c.strokeRect(wide * 0.065, high * 0.105, wide * 0.87, high * 0.79);
  a.fillStyle = "#000"; a.fillRect(0, 0, wide, high); a.globalCompositeOperation = "lighter"; for (const [tint, blur] of [["#f00", 0.004], ["#0f0", 0.011]] as const) { const [one, o] = sheet(); o.drawImage(front, 0, 0); o.globalCompositeOperation = "source-in"; o.fillStyle = tint; o.fillRect(0, 0, wide, high); a.filter = `blur(${blur * high}px)`; a.drawImage(one, 0, 0); }
  const map = new THREE.CanvasTexture(all); map.colorSpace = THREE.NoColorSpace; map.anisotropy = 8; set.kept.push(map); const uniforms = { map: { value: map }, half1: { value: new THREE.Vector2(w, h) }, shine: { value: 0 }, sweep: { value: -1 }, time: set.time };
  const skin = patch(new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.3 }), uniforms, { head: "uniform sampler2D map; uniform vec2 half1; uniform float shine, sweep, time;",
    color: "vec2 on = rest.xy / half1 + 0.5; vec2 ink = restN.z > 0.5 ? texture2D(map, on).rg : vec2(0.0); float worn = cxFbm(rest * 6.0); diffuseColor.rgb *= mix(0.2 + 0.22 * worn, 1.35, restN.z > 0.5 ? ink.r : 0.55);", rough: "roughnessFactor = mix(0.55, 0.2, ink.r) + 0.18 * cxNoise(rest * 27.0);", bump: "high = ink.g * 0.03 + cxFbm(rest * 15.0) * 0.004 * (1.0 - ink.r);", light: "float run = (on.x + on.y * 0.5 - sweep * 1.9 + 0.2) * 6.0; totalEmissiveRadiance += vec3(1.0, 0.66, 0.24) * (ink.r * shine + exp(-run * run) * (0.15 + 0.5 * ink.r));" });
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, deep, 5, Math.min(0.07, deep * 0.45)), skin); mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; set.scene.add(mesh); return { mesh, uniforms };
}
