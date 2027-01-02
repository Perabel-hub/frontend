import * as THREE from "three";

/** From where the player sees everything that stands still */
const EYE = new THREE.Vector3(0, 4, 55);
/** Takes points out of a shape that are nearer to each other than the player could tell from where they look, each by `share` of its distance. Edges and both sides of thin walls stay. */
export function thinned(made: THREE.BufferGeometry, share: number) {
  const index = made.index!, place = made.getAttribute("position"), normal = made.getAttribute("normal"), many = place.count;
  if (index.count < 90 || !normal) return made;
  made.computeBoundingSphere();
  const { center, radius } = made.boundingSphere!, cell = Math.min(Math.max(8, center.distanceTo(EYE) - radius) * share, radius * .16);
  const keys = new Map<string, number>(), to = new Uint32Array(many), names = Object.keys(made.attributes), sums: Record<string, number[]> = Object.fromEntries(names.map(name => [name, []])), count: number[] = [];
  for (let i = 0; i < many; i++) {
    const x = Math.floor(place.getX(i) / cell), y = Math.floor(place.getY(i) / cell), z = Math.floor(place.getZ(i) / cell), nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i), key = `${x},${y},${z},${Math.round(nx * 1.4)}${Math.round(ny * 1.4)}${Math.round(nz * 1.4)}`;
    let at = keys.get(key);
    if (at === undefined) { at = count.length; keys.set(key, at); count.push(0); for (const name of names) for (let k = 0; k < made.getAttribute(name).itemSize; k++) sums[name].push(0); }
    to[i] = at; count[at]++;
    for (const name of names) { const from = made.getAttribute(name), size = from.itemSize; for (let k = 0; k < size; k++) sums[name][at * size + k] += from.getComponent(i, k); }
  }
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) { const a = to[index.getX(i)], b = to[index.getX(i + 1)], c = to[index.getX(i + 2)]; if (a !== b && b !== c && a !== c) kept.push(a, b, c); }
  if (!kept.length) return made;
  const less = new THREE.BufferGeometry();
  for (const name of names) { const size = made.getAttribute(name).itemSize, all = new Float32Array(sums[name]); for (let i = 0; i < count.length; i++) for (let k = 0; k < size; k++) all[i * size + k] /= count[i]; less.setAttribute(name, new THREE.BufferAttribute(all, size)); }
  less.setIndex(kept); less.normalizeNormals(); made.dispose();
  return less;
}
/** Keeps directions and colours in fewer bytes. */
export function packed(made: THREE.BufferGeometry) {
  const normal = made.getAttribute("normal"), color = made.getAttribute("color"), ways = new Int8Array(normal.count * 4);
  for (let i = 0; i < normal.count; i++) for (let k = 0; k < 3; k++) ways[i * 4 + k] = Math.round(THREE.MathUtils.clamp(normal.getComponent(i, k), -1, 1) * 127);
  made.setAttribute("normal", new THREE.BufferAttribute(ways, 4, true));
  if (color) { const tones = new Uint16Array(color.count * 3); for (let i = 0; i < color.count; i++) for (let k = 0; k < 3; k++) tones[i * 3 + k] = Math.round(THREE.MathUtils.clamp(color.getComponent(i, k), 0, 1) * 65535); made.setAttribute("color", new THREE.BufferAttribute(tones, 3, true)); }
  return made;
}
/** How much is left out at each level of quality */
export const sparing = (detailed: boolean, rich: boolean) => rich ? .0007 : detailed ? .002 : .0038;
