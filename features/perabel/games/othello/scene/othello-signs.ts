import * as THREE from "three";

/** Light and shade that lie flat on a square or on a disc. Each is a formula, so its edge is sharp at any size. */
const looks = ["shade", "gleam", "frame", "square"] as const;
type Look = (typeof looks)[number];
const vertex = /* glsl */ `
attribute vec4 place, tone; attribute vec4 more; varying vec2 at; varying vec4 vTone, vMore;
void main() { at = position.xy; vTone = tone; vMore = more; gl_Position = projectionMatrix * modelViewMatrix * vec4(place.x + at.x * place.w, place.y, place.z + at.y * place.w, 1.0); }`;
const fragment = /* glsl */ `
varying vec2 at; varying vec4 vTone, vMore;
void main() {
  float r = length(at), a; int look = int(vMore.x + 0.5);
  if (look == 0) { float fall = max(0.0, 1.0 - r); a = smoothstep(0.0, 0.55, fall); }
  else if (look == 1) {
    // A band that runs the way the disc was turned and ends at its edge
    float along = dot(at, vMore.zw) - mix(-1.3, 1.3, vMore.y), w = fwidth(r) + 1e-4;
    a = exp(-along * along * 16.0) * (1.0 - smoothstep(0.96 - w, 0.96 + w, r));
  } else {
    float d = max(abs(at.x), abs(at.y)), w = fwidth(d) + 1e-4;
    a = 1.0 - smoothstep(1.0 - w, 1.0, d);
    if (look == 2) a *= smoothstep(vMore.y - w, vMore.y + w, d);
  }
  a *= vTone.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vTone.rgb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** All signs of one picture, told anew for each and drawn in one call. */
export function createSigns(scene: THREE.Object3D, most: number) {
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  shape.instanceCount = 0;
  const part = (name: string) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, made); return made; };
  const place = part("place"), tone = part("tone"), more = part("more"), tint = new THREE.Color();
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.userData.unlit = mesh.userData.moves = true;
  scene.add(mesh);
  return {
    begin() { shape.instanceCount = 0; },
    /** `size` is half its width. `part` is how far the light has come, or where the line of a frame begins. */
    draw(look: Look, x: number, y: number, z: number, size: number, color: number, alpha: number, part = 0, way: readonly [number, number] = [1, 0]) {
      const i = shape.instanceCount;
      if (i >= most || alpha <= 0.004) return;
      shape.instanceCount++;
      tint.set(color);
      place.setXYZW(i, x, y, z, size); tone.setXYZW(i, tint.r, tint.g, tint.b, alpha); more.setXYZW(i, looks.indexOf(look), part, way[0], way[1]);
    },
    end() { place.needsUpdate = tone.needsUpdate = more.needsUpdate = true; },
  };
}
