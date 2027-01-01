import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { screenVertex } from "@/features/perabel/games/table/stage/effects/noise";
import { paintSky, type Sky, type SkyName } from "@/features/perabel/games/table/stage/effects/sky";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

/** Real places all around as HDR pictures (Poly Haven, CC0). `turn` is the part of the picture that lies straight ahead, from 0 to 1. */
const views = {
  arcade: { file: "city", turn: 0 }, sea: { file: "clouds", turn: .52 }, retro: { file: "dusk", turn: .62 }, cafe: { file: "park", turn: .47 }, lodge: { file: "lake", turn: .56 },
} satisfies { [theme in Theme]?: { file: string; turn: number } };
export type Viewed = keyof typeof views;
/** Photographs of the earth from NASA and a map of clouds by Tom Patterson, all in the public domain. */
const maps = ["earth", "earth-night", "earth-height", "earth-clouds"] as const;
const loaded = new Map<string, HTMLImageElement>();

/** Fetches the picture of a place before the place is built. Without it the place paints a sky of its own. */
export async function loadView(theme: Theme) {
  const files = theme === "space" ? maps : theme in views ? [views[theme as Viewed].file] : [];
  await Promise.all(files.filter(file => !loaded.has(file)).map(async file => {
    const image = new Image();
    image.src = `/petris/views/${file}.webp`;
    try { await image.decode(); loaded.set(file, image); } catch { /* Something painted takes its place. */ }
  }));
}

/** Whether the photograph for a place is there. */
export const hasView = (theme: Viewed) => loaded.has(views[theme].file);

/** A map to be laid around a globe, or one plain colour when it could not be fetched. */
export function globeMap(file: (typeof maps)[number], plain: [number, number, number]) {
  const image = loaded.get(file), made = image ? new THREE.Texture(image) : new THREE.DataTexture(new Uint8Array([...plain, 255]), 1, 1);
  made.wrapS = THREE.RepeatWrapping;
  if (image) { made.generateMipmaps = true; made.minFilter = THREE.LinearMipmapLinearFilter; made.magFilter = THREE.LinearFilter; made.anisotropy = 8; }
  made.needsUpdate = true;
  return made;
}

/** The view from a place as linear light, turned so that its best part lies towards -z. */
export function openView(renderer: THREE.WebGLRenderer, theme: Viewed, otherwise: SkyName | Sky) {
  const { file, turn } = views[theme], image = loaded.get(file);
  if (!image) return paintSky(renderer, otherwise);
  const packed = new THREE.Texture(image);
  packed.generateMipmaps = false;
  packed.minFilter = THREE.LinearFilter;
  packed.wrapS = THREE.RepeatWrapping;
  packed.needsUpdate = true;
  const target = new THREE.WebGLRenderTarget(image.naturalWidth, image.naturalHeight, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping });
  target.texture.mapping = THREE.EquirectangularReflectionMapping;
  // The file keeps light x as (x / (1 + x)) ^ (1 / 2.2), so that 8 bits are enough for the sun too.
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { packed: { value: packed }, turn: { value: turn - .25 } }, vertexShader: screenVertex, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: "uniform sampler2D packed; uniform float turn; varying vec2 at; void main() { vec3 c = pow(texture2D(packed, vec2(at.x + turn, at.y)).rgb * 1.0119, vec3(2.2)); gl_FragColor = vec4(c / max(1.0 - c, 0.02), 1.0); }",
  }));
  renderer.setRenderTarget(target);
  quad.render(renderer);
  renderer.setRenderTarget(null);
  (quad.material as THREE.Material).dispose();
  quad.dispose();
  packed.dispose();
  return target;
}
