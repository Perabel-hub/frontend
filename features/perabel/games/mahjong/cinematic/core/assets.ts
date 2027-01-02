import * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

/** The sculpted models. All of them are made by the scripts in `cinematic/blender`. */
export type Shape = "dragon-head" | "dragon-foot" | "wargod" | "wargod-sword" | "phoenix" | "tiger" | "turtle" | "snake" | "seal" | "lion0" | "lion1" | "lion2" | "lion3" | "pavilion" | "palace" | "gate";
const shapes = new Map<Shape, Promise<GLTF>>(), pictures = new Map<string, Promise<THREE.Texture>>(); let loader: GLTFLoader | null = null;
const remember = <K, T>(all: Map<K, Promise<T>>, key: K, load: () => Promise<T>) => { let made = all.get(key); if (!made) { all.set(key, made = load()); made.catch(() => all.delete(key)); } return made; };
/** Fetches a model once. Every show that uses it makes its own copy of the parts that move. */
export const loadShape = (name: Shape) => remember(shapes, name, () => { loader ??= new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath("/mahjong/draco/")); return loader.loadAsync(`/mahjong/${name}.glb`); });
export const loadPicture = (name: string) => remember(pictures, name, async () => { const map = await new THREE.TextureLoader().loadAsync(`/mahjong/${name}.webp`); map.colorSpace = THREE.NoColorSpace; return map; });
export type Stock = Partial<Record<Shape, GLTF>> & { clouds: [THREE.Texture, THREE.Texture] };
export async function stock(names: Shape[]): Promise<Stock> {
  const [a, b, ...made] = await Promise.all([loadPicture("cloud-a"), loadPicture("cloud-b"), ...names.map(loadShape)]);
  return { clouds: [a as THREE.Texture, b as THREE.Texture], ...Object.fromEntries(names.map((name, i) => [name, made[i]])) };
}
/** Gives everything of a scene back to the graphics card. What was fetched stays in memory and can be used again. */
export function release(root: THREE.Object3D) {
  root.traverse((one) => {
    const { geometry, material, customDepthMaterial, skeleton } = one as THREE.SkinnedMesh; geometry?.dispose(); skeleton?.dispose();
    for (const each of [material, customDepthMaterial].flat()) if (each) { for (const value of Object.values(each)) if (value instanceof THREE.Texture) value.dispose(); each.dispose(); }
    if (one instanceof THREE.InstancedMesh) one.dispose(); if (one instanceof THREE.Light) one.dispose();
  });
}
