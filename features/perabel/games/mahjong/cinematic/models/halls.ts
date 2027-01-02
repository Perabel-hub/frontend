import * as THREE from "three";
import type { Shape, Stock } from "@/features/perabel/games/mahjong/cinematic/core/assets";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { meshes, patch, type Patch } from "@/features/perabel/games/mahjong/cinematic/materials/patch";

export type Dress = { glaze?: string; red?: string; stone?: string; gold?: string; paint?: string; glow?: string; /** Snow or frost on everything that looks up. */ snow?: number };
/** Buildings come from Blender with their shade in their points. Here they get wood, glaze, hewn stone and gold. */
export function createHall(set: Stage, stock: Stock, name: Extract<Shape, "pavilion" | "palace" | "gate">, { glaze = "#123f38", red = "#7a1a10", stone = "#8f8a80", gold = "#d79a3c", paint = "#1c5a4c", glow = "#ffb45a", snow = 0 }: Dress = {}) {
  const group = new THREE.Group(), root = stock[name]!.scene.clone(), uniforms = { time: set.time, shine: { value: 0 }, lit: { value: 0 }, glowTone: { value: new THREE.Color(glow) } }, made = new Map<string, THREE.Material>(); group.add(root); set.scene.add(group);
  const frost = snow ? `{ float lies = smoothstep(0.45, 0.8, normalize(restN).y + (cxNoise(rest * 9.0) - 0.5) * 0.35) * ${snow.toFixed(2)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.96), lies); roughnessFactor = mix(roughnessFactor, 0.8, lies); }` : "", head = "uniform float time, shine, lit; uniform vec3 glowTone;";
  const LOOKS: Record<string, { color: string; rough: number; metal?: number }> = {
    glaze: { color: glaze, rough: 0.24 }, ridge: { color: glaze, rough: 0.3 }, gold: { color: gold, rough: 0.3, metal: 1 }, red: { color: red, rough: 0.38 }, door: { color: "#3d1710", rough: 0.55 }, stone: { color: stone, rough: 0.82 }, paint: { color: paint, rough: 0.5 }, glow: { color: "#3a2412", rough: 0.9 },
  };
  const detail: Record<string, Patch> = {
    glaze: { color: "{ float each = cxHash(floor(vec3(rest.x / 0.15 + 0.5, rest.z / 0.15 + 0.5, rest.y * 7.0))); diffuseColor.rgb *= (0.6 + 0.7 * each) * (0.75 + 0.5 * cxFbm(rest * 3.0)); }", rough: "roughnessFactor += 0.25 * cxNoise(rest * 11.0);", bump: "high = cxNoise(rest * 30.0) * 0.002;" },
    ridge: { color: "diffuseColor.rgb *= 0.5 + 0.6 * cxFbm(rest * 5.0);" },
    gold: { color: "diffuseColor.rgb *= 0.65 + 0.5 * cxFbm(rest * 9.0);", rough: "roughnessFactor += 0.3 * cxNoise(rest * 23.0);", bump: "high = cxFbm(rest * 34.0) * 0.004;", light: "totalEmissiveRadiance += glowTone * shine * 0.35;" },
    red: { color: "{ float grain = cxNoise(vec3(rest.x * 40.0, rest.y * 2.5, rest.z * 40.0)); diffuseColor.rgb *= 0.7 + 0.45 * grain; }", bump: "high = cxNoise(vec3(rest.x * 60.0, rest.y * 4.0, rest.z * 60.0)) * 0.0016;" },
    door: { color: "{ float board = abs(fract(rest.x * 3.6) - 0.5), grain = cxNoise(vec3(rest.x * 50.0, rest.y * 2.0, rest.z * 50.0)); diffuseColor.rgb *= (0.55 + 0.7 * grain) * smoothstep(0.5, 0.47, board); }", bump: "high = cxNoise(vec3(rest.x * 50.0, rest.y * 2.0, 1.0)) * 0.006 - smoothstep(0.47, 0.5, abs(fract(rest.x * 3.6) - 0.5)) * 0.03;" },
    // Courses of blocks with worn joints
    stone: { color: `{ vec3 n = abs(restN); vec2 p = n.y > 0.6 ? rest.xz : n.x > n.z ? rest.zy : rest.xy; p *= ${name === "gate" ? "vec2(1.05, 2.0)" : "vec2(1.5, 2.6)"}; p.x += 0.5 * mod(floor(p.y), 2.0); vec2 e = abs(fract(p) - 0.5); float joint = smoothstep(0.5, 0.47, max(e.x, e.y)), each = cxHash(vec3(floor(p), 3.0)), worn = cxFbm(rest * 3.0), speck = cxNoise(rest * 60.0); diffuseColor.rgb *= (0.62 + 0.35 * each) * (0.6 + 0.8 * worn) * (0.85 + 0.3 * speck) * mix(0.45, 1.0, joint); }`, bump: "high = cxFbm(rest * 14.0) * 0.02 + cxNoise(rest * 70.0) * 0.002;" },
    // Painted beams: bands of cloud and flower patterns between golden lines
    paint: { color: "{ float u = (abs(restN.x) > 0.6 ? rest.z : rest.x) * 2.2, v = fract(rest.y * 4.0), band = fract(u), way = abs(band - 0.5); vec3 a = diffuseColor.rgb, b = vec3(0.05, 0.14, 0.36), c = vec3(0.55, 0.12, 0.06); diffuseColor.rgb = way < 0.16 ? mix(c, vec3(0.9, 0.62, 0.3), smoothstep(0.03, 0.0, abs(length(vec2((band - 0.5) * 2.0, v - 0.5)) - 0.2))) : way < 0.3 ? b : a; float line = min(abs(way - 0.16), abs(way - 0.3)); diffuseColor.rgb = mix(vec3(0.85, 0.58, 0.2), diffuseColor.rgb, smoothstep(0.008, 0.02, line)) * (0.7 + 0.5 * cxNoise(rest * 20.0)); }" },
    glow: { light: "totalEmissiveRadiance += glowTone * lit * (1.1 + 0.25 * sin(time * 1.7 + floor(rest.x) * 2.0)) * (0.55 + 0.6 * cxNoise(vec3(rest.xy * 1.3, time * 0.2)));" },
  };
  meshes(root, (mesh) => {
    const kind = mesh.material.name; let skin = made.get(kind);
    if (!skin) { const { color, rough, metal = 0 } = LOOKS[kind] ?? LOOKS.stone, more = detail[kind] ?? {}; skin = patch(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, vertexColors: true, side: kind === "glaze" ? THREE.DoubleSide : THREE.FrontSide }), uniforms, { ...more, head, rough: `${more.rough ?? ""} ${frost}` }); skin.name = kind; made.set(kind, skin); }
    mesh.material = skin as THREE.MeshStandardMaterial;
  });
  const leaf = (side: string) => root.getObjectByName(side), L = leaf("leafL"), R = leaf("leafR");
  return { group, /** Light in the windows and on the gold. */ lit: uniforms.lit, shine: uniforms.shine, /** Opens the wings of the gate, from 0 to 1. */ open(much: number) { if (L) L.rotation.y = -much * 1.75; if (R) R.rotation.y = much * 1.75; } };
}
