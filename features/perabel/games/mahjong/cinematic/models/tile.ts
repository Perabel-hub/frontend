import * as THREE from "three";
import { goldCorner, kindOf, paintNumber, paintSign } from "@/features/perabel/games/mahjong/mahjong-art";

/** A real tile is a fifth higher than wide and nearly as thick as wide. Everything here is measured in its width. */
export const TILE = { high: 1.34, thick: 0.76, seam: -0.13 } as const;
const CORNER = 0.115, BEVEL = 0.07;
/**
 * The body of a tile: cut from two plates that are glued together behind the middle, with rounded corners, a soft bevel at the front,
 * a wider one at the back, sides that bulge by a hair, and a fine groove where the plates meet.
 */
export function tileShape(round = 10, fine = 5) {
  const outline: [number, number, number, number][] = [], { high, thick, seam } = TILE;
  for (const [sx, sy, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) for (let i = 0; i <= round; i++) { const a = (from + i / round) * Math.PI / 2; outline.push([sx * (0.5 - CORNER), sy * (high / 2 - CORNER), Math.cos(a), Math.sin(a)]); }
  // How far inside the border, how far behind the front, and which way the surface looks there.
  const way: [number, number, number, number][] = [], front = thick / 2, arc = (r: number, z: number, side: 1 | -1, steps: number) => { for (let i = 0; i <= steps; i++) { const a = (side > 0 ? i / steps : 1 - i / steps) * Math.PI / 2; way.push([r * (1 - Math.sin(a)), z + side * (-r + r * Math.cos(a)), Math.sin(a), side * Math.cos(a)]); } };
  way.push([CORNER * 0.98 + 0.04, front, 0, 1]); arc(BEVEL, front, 1, fine); for (const u of fine > 3 ? [0.25, 0.5, 0.75] : [0.5]) { const z = front - BEVEL + (seam + 0.016 - front + BEVEL) * u; way.push([-0.006 * Math.sin(u * Math.PI), z, 1, 0]); }
  way.push([0, seam + 0.014, 1, 0], [0.005, seam + 0.008, 0.7, -0.7], [0.012, seam, 1, 0], [0.005, seam - 0.008, 0.7, 0.7], [0, seam - 0.014, 1, 0]); arc(0.1, -front, -1, fine); way.push([CORNER * 0.98 + 0.06, -front, 0, -1]);
  const spots: number[] = [], normals: number[] = [], uv: number[] = [], index: number[] = [], n = outline.length, add = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => { spots.push(x, y, z); normals.push(nx, ny, nz); uv.push(x + 0.5, y / high + 0.5); };
  for (const [inset, z, flat, ahead] of way) for (const [cx, cy, nx, ny] of outline) { const r = Math.max(0, CORNER - inset), over = Math.min(0, CORNER - inset); add(cx + nx * r + Math.sign(cx) * over, cy + ny * r + Math.sign(cy) * over, z, nx * flat, ny * flat, ahead); }
  for (let i = 0; i < way.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; index.push(a, a + n, b, b, a + n, b + n); }
  for (const [ring, z] of [[0, 1], [way.length - 1, -1]] as const) { const middle = spots.length / 3; add(0, 0, z * front, 0, 0, z); for (let k = 0; k < n; k++) { const a = ring * n + k, b = ring * n + (k + 1) % n; if (z > 0) index.push(middle, a, b); else index.push(middle, b, a); } }
  const shape = new THREE.BufferGeometry(); shape.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3)); shape.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3)); shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); shape.setIndex(index);
  return shape;
}
const pictures = new Map<string, { paint: THREE.CanvasTexture; depth: THREE.CanvasTexture }>();
/** The sign of a tile as colour, and how deep it is cut. */
export function signMaps(tile: number, wide: number, mark: "" | "table" | "dora" = "") {
  const key = `${tile < 0 ? "none" : [16, 52, 88].includes(tile) ? `red${tile}` : kindOf(tile)}/${wide}${mark}`, old = pictures.get(key); if (old) return old;
  const high = Math.round(wide * TILE.high), sheet = () => { const canvas = document.createElement("canvas"); canvas.width = wide; canvas.height = high; return [canvas, canvas.getContext("2d")!] as const; }, [front, c] = sheet(), [deep, d] = sheet();
  if (tile >= 0) { c.scale(wide / 100, wide / 100); paintSign(c, tile, 100 * TILE.high); }
  // The cut has steep walls and a round ground: a sharp picture of the sign with a softer one in it.
  d.fillStyle = "#fff"; d.fillRect(0, 0, wide, high); const [mask, m] = sheet(); m.drawImage(front, 0, 0); m.globalCompositeOperation = "source-in"; m.fillStyle = "#000"; m.fillRect(0, 0, wide, high);
  d.filter = `blur(${wide / 190}px)`; d.globalAlpha = 0.75; d.drawImage(mask, 0, 0); d.filter = `blur(${wide / 60}px)`; d.globalAlpha = 0.5; d.drawImage(mask, 0, 0);
  // On the table a tile has to be told from far away: a number in its corner, and gold on a dora.
  if (mark && tile >= 0) { paintNumber(c, tile); if (mark === "dora") goldCorner(c, 100 * TILE.high); }
  const paint = new THREE.CanvasTexture(front), depth = new THREE.CanvasTexture(deep); paint.colorSpace = THREE.SRGBColorSpace; paint.anisotropy = depth.anisotropy = 8;
  const made = { paint, depth }; pictures.set(key, made); if (pictures.size > 80) { const first = pictures.keys().next().value!; const gone = pictures.get(first)!; gone.paint.dispose(); gone.depth.dispose(); pictures.delete(first); }
  return made;
}
export const TILE_LOOK = /* glsl */ `
float tHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
#ifdef TILE_PLAIN
float tNoise(vec3 p) { return 0.5; }
#else
float tNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(tHash(i), tHash(i + vec3(1, 0, 0)), f.x), mix(tHash(i + vec3(0, 1, 0)), tHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(tHash(i + vec3(0, 0, 1)), tHash(i + vec3(1, 0, 1)), f.x), mix(tHash(i + vec3(0, 1, 1)), tHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
#endif`;
/** Warm ivory resin in front of green bamboo lacquer: fine fibres, a clear coat with hair scratches, and signs that are cut in and filled with paint. */
/** `lying`: the shape has been turned and stretched for the table and says itself in `was` and `faced` how it was made. `plain` leaves out the fine grain for a small device. */
export type SkinLook = { wide?: number; glow?: string; lying?: boolean; plain?: boolean; mark?: "" | "table" | "dora"; own?: number };
export function tileSkin(tile: number, { wide = 512, glow = "#ffc35a", lying = false, plain = false, mark = "", own = (tile * 7.31) % 10 }: SkinLook = {}) {
  const { paint, depth } = signMaps(tile, wide, mark), u = { signs: { value: paint }, depths: { value: depth }, shine: { value: 0 }, tone: { value: new THREE.Color(glow) }, own: { value: own }, cutBy: { value: 1 } };
  const skin = plain ? new THREE.MeshStandardMaterial({ roughness: 0.4 }) : new THREE.MeshPhysicalMaterial(lying ? { roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.45, envMapIntensity: 0.45 } : { roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.28, envMapIntensity: 1 });
  const patch: THREE.Material["onBeforeCompile"] = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 rest, face; varying vec2 on; ${lying ? "attribute vec3 was, faced;" : ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${lying ? "rest = was; face = faced;" : "rest = position; face = normal;"} on = uv;`);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 rest, face; varying vec2 on; uniform sampler2D signs, depths; uniform float shine, own, cutBy; uniform vec3 tone; float front = 0.0, cutIn = 0.0, resin = 0.0;
${plain ? "#define TILE_PLAIN" : ""}
${TILE_LOOK}
`)
      .replace("#include <map_fragment>", `front = smoothstep(0.9, 0.99, face.z); resin = smoothstep(${(TILE.seam - 0.004).toFixed(3)}, ${(TILE.seam + 0.004).toFixed(3)}, rest.z); vec3 seed = rest + own * 3.7;
        float fibre = tNoise(seed * vec3(34.0, 3.0, 34.0)) * 0.6 + tNoise(seed * vec3(90.0, 6.0, 90.0)) * 0.4, cloudy = tNoise(seed * 2.3), groove = smoothstep(0.02, 0.004, abs(rest.z - ${TILE.seam.toFixed(3)}));
        vec3 ivory = mix(vec3(0.80, 0.70, 0.52), vec3(0.90, 0.83, 0.68), cloudy * 0.5 + fibre * 0.5) * (0.97 + 0.03 * sin(own * 9.0)), lacquer = mix(vec3(0.010, 0.115, 0.070), vec3(0.024, 0.20, 0.118), fibre);
        diffuseColor.rgb = mix(lacquer, ivory, resin) * (1.0 - 0.55 * groove); vec4 painted = texture2D(signs, on${lying ? ", -0.9" : ""});${lying ? " painted.rgb = pow(painted.rgb, vec3(1.25)); painted.a = min(1.0, painted.a * 1.5);" : ""} float wall = 1.0 - texture2D(depths, on).r; cutIn = painted.a * front; diffuseColor.rgb = mix(diffuseColor.rgb, painted.rgb, cutIn * 0.96) * (1.0 - 0.32 * wall * front * (1.0 - painted.a)) * diffuse;`)
      .replace("#include <roughnessmap_fragment>", `float worn = tNoise(seed * vec3(6.0, 7.0, 6.0)), hairs = smoothstep(0.74, 0.8, tNoise(seed * vec3(5.0, 70.0, 5.0) + worn * 6.0)) * smoothstep(0.45, 0.75, worn); float roughnessFactor = clamp(mix(${lying ? "0.46, 0.5" : "0.3, 0.4"}, resin) + ${lying ? "0.04 * worn + 0.05" : "0.12 * worn + 0.1"} * hairs + 0.16 * cutIn, 0.05, 1.0);`)
      .replace("#include <normal_fragment_maps>", `{ vec3 pos = -vViewPosition, dx = dFdx(pos), dy = dFdy(pos), a = cross(dy, normal), b = cross(normal, dx); float det = dot(dx, a); vec2 ux = dFdx(on), uy = dFdy(on); float h = texture2D(depths, on).r; vec3 grad = sign(det) * ((texture2D(depths, on + ux).r - h) * a + (texture2D(depths, on + uy).r - h) * b); normal = normalize(abs(det) * normal - grad * 0.045 * cutBy * front * length(dx) / max(1e-6, length(ux * vec2(1.0, ${TILE.high}))) ); }`)
      // Light enters the resin and comes out again at its edges, a little warmer.
      .replace("#include <emissivemap_fragment>", "float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.16, 0.08, 0.03) * (0.25 + rim) * resin * (1.0 - cutIn) + tone * shine * (cutIn * 2.6 + front * smoothstep(0.25, 0.9, 1.0 - texture2D(depths, on).r) * 0.9 + rim * resin * 0.25);");
  };
  // The finishes of the table add their own part after this one.
  skin.onBeforeCompile = patch; skin.userData.first = patch; skin.customProgramCacheKey = () => `mahjong tile ${lying} ${plain}`;
  return { skin, u };
}
