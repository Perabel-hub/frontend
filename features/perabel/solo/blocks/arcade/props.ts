import * as THREE from "three";
import { group, lathe, put, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { blade, dent, join, stem } from "@/features/perabel/solo/blocks/arcade/models";

/** A plant in a pot: leaves that arch out of the middle, young ones upright and old ones hanging over the edge. */
export function potted(parent: THREE.Object3D, at: Place3, size: number, pot: THREE.Material, leaf: THREE.Material, soil: THREE.Material, seed = 3) {
  const made = group(parent, at, seed), random = seeded(seed);
  made.scale.setScalar(size);
  put(made, lathe([[0, 0], [.6, 0], [.64, .06], [.86, 1.24], [.98, 1.26], [1, 1.5], [.97, 1.56], [.88, 1.54], [.84, 1.34], [.8, 1.3]], 44), pot);
  put(made, lathe([[0, 0], [.7, 0], [.82, .08], [.84, .16], [.74, .1], [0, .08]], 36), pot);
  put(made, dent(new THREE.SphereGeometry(.84, 24, 10).scale(1, .16, 1), spot => 1 + .05 * Math.sin(spot.x * 19) * Math.sin(spot.z * 17)), soil, [0, 1.3, 0]);
  for (let i = 0; i < 24; i++) {
    const young = 1 - i / 24, long = 1.5 + random() * .9 + young * .4;
    put(made, blade(long, .42 + random() * .16, { rise: .35 + young * 1.5, droop: .85 - young * .35, fold: .3 }), leaf, [Math.sin(i * 2.4) * .16, 1.32, Math.cos(i * 2.4) * .16], { y: i * 2.4 + random() * .3 });
  }
  return made;
}

/** A branch of a fir: a twig with smaller twigs on both sides, all of them full of needles. It runs along z. */
export function bough(long: number, { twigs = 5, needles = 22, length = .1, droop = .18, seed = 1, thick = .0052 } = {}) {
  const random = seeded(seed), place: number[] = [], uv: number[] = [], from = new THREE.Vector3(), way = new THREE.Vector3(), side = new THREE.Vector3(), needle = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3();
  const twig = (base: THREE.Vector3, to: THREE.Vector3, many: number, reach: number) => {
    const far = to.length(), line = to.clone().normalize(), across = new THREE.Vector3().crossVectors(line, up).normalize(), over = new THREE.Vector3().crossVectors(across, line);
    for (let i = 0; i < many; i++) {
      const t = (i + random()) / many, a = i * 2.4, broad = long * thick;
      at.copy(base).addScaledVector(line, far * t);
      at.y -= droop * far * t * t;
      needle.copy(line).multiplyScalar(.75).addScaledVector(across, Math.cos(a)).addScaledVector(over, Math.sin(a) * .7 + .15).normalize().multiplyScalar(reach * (1 - t * .45) * (.8 + random() * .4));
      side.crossVectors(needle, line).normalize().multiplyScalar(broad);
      place.push(at.x - side.x, at.y - side.y, at.z - side.z, at.x + side.x, at.y + side.y, at.z + side.z, at.x + needle.x, at.y + needle.y, at.z + needle.z);
      uv.push(0, t, 0, t, 1, t);
    }
  };
  twig(from.set(0, 0, 0), way.set(0, 0, long), needles * 2, long * length);
  for (let k = 0; k < twigs; k++) for (const s of [-1, 1]) {
    const t = .16 + .68 * (k + random() * .4) / twigs, reach = long * (.46 - t * .3);
    twig(from.set(0, -droop * long * t * t, long * t), way.set(s * reach * .72, reach * .02, reach * .7), needles, long * length * .9);
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute("position", new THREE.Float32BufferAttribute(place, 3));
  made.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  made.computeVertexNormals();
  // Needles take the light like the round branch they belong to.
  const normal = made.getAttribute("normal"), n = new THREE.Vector3();
  for (let i = 0; i < normal.count; i++) { n.fromBufferAttribute(normal, i); if (n.y < 0) n.negate(); n.y += .8; n.normalize(); normal.setXYZ(i, n.x, n.y, n.z); }
  return join([made, stem([[0, 0, 0], [0, -droop * long * .25, long * .5], [0, -droop * long * .9, long * .95]], t => long * .012 * (1.2 - t), 5, 4)]);
}

/** Real fur around a shape: thin shells, one over the other, in which only single hairs are left. */
export function fuzz(parent: THREE.Object3D, shape: THREE.BufferGeometry, color: number, { long = .3, layers = 14, dense = 9 } = {}) {
  const hair = new THREE.MeshStandardMaterial({ color, roughness: .95 });
  hair.userData.own = true;
  hair.onBeforeCompile = shader => {
    shader.uniforms.fur = { value: new THREE.Vector3(long, layers, dense) };
    shader.vertexShader = `uniform vec3 fur; varying float vHigh; varying vec3 vRoot;\n${shader.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
      vHigh = (float(gl_InstanceID) + 0.5) / fur.y; vRoot = position;
      vec3 comb = normalize(normal + vec3(sin(position.y * 1.7) * 0.25, -0.75 * vHigh, cos(position.x * 1.9) * 0.25));
      transformed += comb * fur.x * vHigh;`);
    shader.fragmentShader = `uniform vec3 fur; varying float vHigh; varying vec3 vRoot;
      float strand(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }\n${shader.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
      vec3 cell = vRoot * fur.z; float grown = strand(floor(cell)), off = length(fract(cell) - 0.5);
      if (vHigh > 0.08 && (grown < vHigh * 0.92 || off > 0.78 - vHigh * 0.42)) discard;
      diffuseColor.rgb *= mix(0.42, 1.18, vHigh) * (0.86 + 0.28 * strand(floor(cell) + 7.0));`);
  };
  hair.customProgramCacheKey = () => "fur";
  const mesh = new THREE.InstancedMesh(shape, hair, layers), still = new THREE.Matrix4();
  for (let i = 0; i < layers; i++) mesh.setMatrixAt(i, still);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
