import * as THREE from "three";

/** What is drawn flat on the board. Each is a formula, so its edge is sharp at any size, and each has a shape of its own besides its colour. */
const looks = ["fill", "frame", "dot", "ring", "alarm", "halo", "cross", "beam", "corners"] as const;
export type SignLook = (typeof looks)[number];
const vertex = /* glsl */ `
attribute vec4 place, tone, more; varying vec2 at; varying vec4 vTone; varying vec3 vMore; flat varying int look;
void main() {
  at = position.xy; vTone = tone; vMore = more.yzw; look = int(more.x + 0.5);
  // A beam is long and thin and turned to where it leads; everything else is as wide as it is deep.
  vec2 local = look == 7 ? vec2(at.x * place.w, at.y * more.y) : at * place.w; float a = look == 7 ? more.z : 0.0;
  local = vec2(local.x * cos(a) - local.y * sin(a), local.x * sin(a) + local.y * cos(a));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place.x + local.x, place.y, place.z + local.y, 1.0);
}`;
const fragment = /* glsl */ `
varying vec2 at; varying vec4 vTone; varying vec3 vMore; flat varying int look;
float boxed(vec2 p, float half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.0)) + min(0.0, max(q.x, q.y)) - r; }
void main() {
  float r = length(at), w = fwidth(r) + 1e-4, a = 0.0; vec3 tint = vTone.rgb;
  if (look == 0) { float d = boxed(at, 0.985, 0.03), e = fwidth(d) + 1e-4; a = smoothstep(e, -e, d) * (0.56 + 0.44 * smoothstep(-0.55, 0.0, d)); }
  else if (look == 1) { float d = boxed(at, 0.955, 0.05), e = fwidth(d) + 1e-4; a = smoothstep(vMore.x + e, vMore.x - e, abs(d + vMore.x)) + 0.34 * smoothstep(-0.42, 0.0, d) * step(d, 0.0); }
  else if (look == 2) { a = smoothstep(0.86 + w, 0.86 - w, r) * mix(0.62, 1.0, smoothstep(0.0, 0.8, r)); float edge = smoothstep(0.1, 0.02, abs(r - 0.86)) ; tint = mix(tint, vec3(1.0, 0.9, 0.68), edge * vMore.x); a = max(a, edge * 0.9 * vMore.x) * smoothstep(0.97, 0.93, r); }
  else if (look == 3) { float way = abs(fract(atan(at.y, at.x) / 1.5708) - 0.5) * 2.0; a = smoothstep(vMore.x + w, vMore.x - w, abs(r - 0.9)) * smoothstep(0.9, 0.82, way * vMore.y); a = max(a, 0.2 * smoothstep(0.62, 0.9, r) * step(r, 0.9)); tint *= 0.85 + 0.35 * smoothstep(-0.8, 0.8, -at.y - at.x); }
  else if (look == 4) { float ring = exp(-pow((r - vMore.x) * 15.0, 2.0)), fall = max(0.0, 1.0 - r); a = max(ring, fall * 0.5 * smoothstep(1.0, 0.3, r)) * smoothstep(1.0, 0.9, r); tint = mix(tint, tint * vec3(1.5, 1.9, 1.6), ring * 0.7); }
  else if (look == 5) { float fall = max(0.0, 1.0 - r); a = fall * fall * (0.5 + 0.5 * fall); }
  else if (look == 6) { vec2 q = abs(at); float along = clamp(dot(q, vec2(0.7071)), 0.0, 0.74), d = length(q - vec2(0.7071) * along), e = fwidth(d) + 1e-4; a = smoothstep(0.15 + e, 0.15 - e, d); tint = mix(tint, tint * 0.35, smoothstep(0.07, 0.15, d)); }
  else if (look == 7) { float s = at.x * 0.5 + 0.5, head = vMore.z, d = abs(at.y); a = (exp(-d * d * 22.0) + 0.3 * exp(-d * d * 3.5)) * smoothstep(0.0, 0.06, s) * smoothstep(head + 0.02, head - 0.03, s) * smoothstep(1.0, 0.7, d) * (0.62 + 0.38 * smoothstep(head - 0.4, head, s)); tint = mix(tint, vec3(1.0, 0.8, 0.62), exp(-d * d * 60.0) * 0.55); }
  else { vec2 q = abs(at); float d = boxed(at, 0.95, 0.04), e = fwidth(d) + 1e-4; a = smoothstep(0.05 + e, 0.05 - e, abs(d + 0.05)) * step(0.52, min(q.x, q.y)); }
  a *= vTone.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(tint, min(a, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** All signs of the board, told anew whenever something about them changes and drawn in one call. */
export function createSigns(scene: THREE.Object3D, most: number) {
  const shape = new THREE.InstancedBufferGeometry(), part = (name: string) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, made); return made; };
  shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  const place = part("place"), tone = part("tone"), more = part("more"), tint = new THREE.Color();
  shape.instanceCount = 0;
  const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), mesh = new THREE.Mesh(shape, material);
  mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.unlit = mesh.userData.moves = true;
  scene.add(mesh);
  return {
    begin() { shape.instanceCount = 0; },
    /** `size` is half its width. What `a`, `b` and `c` mean depends on the look: the thickness of a line, where a ring is, whether it has gaps. */
    draw(look: SignLook, { x, y, z }: { x: number; y: number; z: number }, size: number, color: number, alpha = 1, a = 0.05, b = 0, c = 1) {
      const i = shape.instanceCount;
      if (i >= most || alpha <= 0.004) return;
      shape.instanceCount++;
      tint.set(color);
      place.setXYZW(i, x, y, z, size); tone.setXYZW(i, tint.r, tint.g, tint.b, alpha); more.setXYZW(i, looks.indexOf(look), a, b, c);
    },
    /** Light from one place to another, drawn as far as `head`, from 0 to 1. */
    beam(from: THREE.Vector3, to: THREE.Vector3, wide: number, color: number, alpha: number, head: number) {
      const x = to.x - from.x, z = to.z - from.z, long = Math.hypot(x, z);
      this.draw("beam", { x: (from.x + to.x) / 2, y: from.y, z: (from.z + to.z) / 2 }, long / 2, color, alpha, wide, Math.atan2(z, x), head);
    },
    end() { place.needsUpdate = tone.needsUpdate = more.needsUpdate = true; },
    dispose() { shape.dispose(); material.dispose(); },
  };
}
export type Signs = ReturnType<typeof createSigns>;
