import * as THREE from "three";

/** What is drawn flat on the board or on a stone. Each is a formula, so its edge is sharp at any size. */
const looks = ["disc", "ring", "cross", "dashes", "halo"] as const;
export type SignLook = (typeof looks)[number];
/** The end of a sign: its colour is shown as it was chosen. */
const out = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;
const signVertex = /* glsl */ `
attribute vec4 place, tone; attribute vec3 more; varying vec2 at; varying vec4 vTone; varying vec2 vMore; flat varying int look;
void main() { at = position.xy; vTone = tone; vMore = more.yz; look = int(more.x + 0.5); gl_Position = projectionMatrix * modelViewMatrix * vec4(place.x + at.x * place.w, place.y, place.z + at.y * place.w, 1.0); }`;
const signFragment = /* glsl */ `
varying vec2 at; varying vec4 vTone; varying vec2 vMore; flat varying int look;
void main() {
  float r = length(at), w = fwidth(r) + 1e-4, a = 0.0; vec3 tint = vTone.rgb;
  if (look == 0) { a = max(1.0 - smoothstep(0.74 - w, 0.74 + w, r), 0.45 * (1.0 - smoothstep(0.74, 1.0, r))); tint = mix(tint, tint * 0.4, smoothstep(0.56, 0.74, r)); }
  else if (look == 1) a = (1.0 - smoothstep(vMore.x - w, vMore.x + w, abs(r - 0.86))) * (1.0 - smoothstep(0.97, 1.0, r));
  else if (look == 2) {
    // Two short strokes with round ends, cut into the wood
    vec2 q = abs(at); float along = clamp(dot(q, vec2(0.7071)), 0.0, 0.76), d = length(q - vec2(0.7071) * along), fw = fwidth(d) + 1e-4;
    a = 1.0 - smoothstep(0.16 - fw, 0.16 + fw, d); tint *= 0.82 + 0.3 * smoothstep(0.0, 0.16, d);
  } else if (look == 3) { float way = atan(at.y, at.x) / 6.28318 + 0.5 + vMore.y; a = (1.0 - smoothstep(0.045 - w, 0.045 + w, abs(r - 0.9))) * smoothstep(0.02, 0.07, abs(fract(way * 12.0) - 0.5) - 0.15); }
  else { float fall = max(0.0, 1.0 - r); a = fall * fall * (0.5 + 0.5 * fall); }
  a *= vTone.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(tint, a);${out}
}`;
const quad = () => {
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  return shape;
};
const effect = (mesh: THREE.Mesh, order: number) => { mesh.frustumCulled = false; mesh.renderOrder = order; mesh.userData.unlit = mesh.userData.moves = true; return mesh; };

/** All signs of the board, told anew whenever something about them changes and drawn in one call. */
export function createSigns(scene: THREE.Object3D, most: number) {
  const shape = quad(), part = (name: string, size: number) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, made); return made; };
  const place = part("place", 4), tone = part("tone", 4), more = part("more", 3), tint = new THREE.Color();
  shape.instanceCount = 0;
  const material = new THREE.ShaderMaterial({ vertexShader: signVertex, fragmentShader: signFragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  scene.add(effect(new THREE.Mesh(shape, material), 4));
  return {
    begin() { shape.instanceCount = 0; },
    /** `size` is half its width, `line` the thickness of a ring and `turn` how far dashes have gone round. */
    draw(look: SignLook, { x, y, z }: { x: number; y: number; z: number }, size: number, color: number, alpha = 1, line = 0.05, turn = 0) {
      const i = shape.instanceCount;
      if (i >= most || alpha <= 0.004) return;
      shape.instanceCount++;
      tint.set(color);
      place.setXYZW(i, x, y, z, size); tone.setXYZW(i, tint.r, tint.g, tint.b, alpha); more.setXYZ(i, looks.indexOf(look), line, turn);
    },
    end() { place.needsUpdate = tone.needsUpdate = more.needsUpdate = true; },
  };
}

const linkVertex = /* glsl */ `
uniform vec3 from, along; uniform float wide, over; varying vec2 at;
void main() { float s = position.x * 0.5 + 0.5; at = vec2(mix(-over, 1.0 + over, s), position.y); vec3 way = normalize(along); gl_Position = projectionMatrix * modelViewMatrix * vec4(from + along * at.x + vec3(-way.z, 0.0, way.x) * position.y * wide, 1.0); }`;
const linkFragment = /* glsl */ `
varying vec2 at; uniform float cells, time, strength, flash, meet, grown, over;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), u.x), u.y); }
void main() {
  // One step is the way from a stone to the next. The bond is strongest between them and thin where it crosses one.
  float s = at.x * cells, between = 0.5 - 0.5 * cos(6.28318 * s), head = (abs(at.x - meet) - grown) * cells;
  float ends = smoothstep(-over * cells, -over * cells + 0.34, s) * smoothstep(cells * (1.0 + over), cells * (1.0 + over) - 0.34, s);
  float way = at.x < meet ? 1.0 : -1.0, flow = noise(vec2(s * 2.2 + way * time * 2.4, at.y * 1.6)) * 0.6 + noise(vec2(s * 6.5 + way * time * 4.6, at.y * 3.0 + 5.0)) * 0.4;
  float d = abs(at.y) / mix(0.5, 1.0, between), core = exp(-pow(d * 9.5, 2.0)), warm = exp(-pow(d * 3.2, 2.0)), shade = exp(-pow(d * 1.9, 2.0));
  vec3 tint = mix(vec3(0.24, 0.085, 0.008), vec3(0.97, 0.52, 0.09), warm); tint = mix(tint, vec3(1.0, 0.86, 0.55), core);
  float mote = pow(flow, 4.0) * warm * 2.4, tip = exp(-pow(head * 2.2, 2.0)) * warm * step(0.001, grown) * step(grown, 0.999);
  tint += vec3(1.0, 0.76, 0.36) * (mote * 0.8 + tip * 1.4 + flash * (core + warm * 0.5));
  float a = max(shade * 0.44, max(warm * mix(0.55, 0.86, between), core * mix(0.8, 1.0, between))) * ends * smoothstep(0.12, -0.12, head) * strength;
  if (a < 0.004) discard;
  gl_FragColor = vec4(tint, min(a, 1.0) + 0.0);${out}
}`;
/** The golden bond through a row that won, in three layers: a thin ivory core, warm gold round it and motes that flow along. */
export function createLinks(scene: THREE.Object3D, most = 4) {
  const links = Array.from({ length: most }, () => {
    const uniforms = { from: { value: new THREE.Vector3() }, along: { value: new THREE.Vector3(1, 0, 0) }, wide: { value: 0.1 }, over: { value: 0.1 }, cells: { value: 4 }, time: { value: 0 }, strength: { value: 0 }, flash: { value: 0 }, meet: { value: 0 }, grown: { value: 0 } };
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    const mesh = effect(new THREE.Mesh(shape, new THREE.ShaderMaterial({ vertexShader: linkVertex, fragmentShader: linkFragment, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })), 6);
    scene.add(mesh);
    return { mesh, uniforms };
  });
  return {
    /** `meet` is where on the row it begins, from 0 to 1, and `grown` how far it has got to both sides. */
    draw(i: number, from: THREE.Vector3, to: THREE.Vector3, steps: number, unit: number, look: { time: number; strength: number; flash: number; meet: number; grown: number }) {
      const link = links[i];
      if (!link) return;
      const { uniforms: u } = link;
      link.mesh.visible = true;
      u.from.value.copy(from); u.along.value.subVectors(to, from); u.cells.value = steps; u.wide.value = unit * 0.42; u.over.value = 0.3 / steps;
      for (const key of ["time", "strength", "flash", "meet", "grown"] as const) u[key].value = look[key];
    },
    /** From here on no row is shown. Those that are seldom needed are not even drawn. */
    hide(from = 0, seldom = false) { for (const { mesh, uniforms } of links.slice(from)) { uniforms.strength.value = 0; if (seldom) mesh.visible = false; } },
  };
}

const veilFragment = /* glsl */ `
varying vec2 at; uniform vec2 spots[16]; uniform int count; uniform float strength, hole;
void main() { float a = strength; for (int i = 0; i < count; i++) a *= smoothstep(hole * 0.98, hole * 1.3, length(at - spots[i])); if (a < 0.003) discard; gl_FragColor = vec4(0.055, 0.028, 0.010, a);${out} }`;
/** A thin shade over the whole board that leaves the winning stones as bright as they are. */
export function createVeil(scene: THREE.Object3D, across: number, deep: number, y: number, hole: number) {
  const uniforms = { spots: { value: Array.from({ length: 16 }, () => new THREE.Vector2()) }, count: { value: 0 }, strength: { value: 0 }, hole: { value: hole } };
  const mesh = effect(new THREE.Mesh(new THREE.PlaneGeometry(across, deep).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: "varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: veilFragment, uniforms, transparent: true, depthWrite: false, toneMapped: false })), 3);
  mesh.position.y = y;
  scene.add(mesh);
  return (strength: number, spots: { x: number; z: number }[] = []) => {
    uniforms.strength.value = strength;
    uniforms.count.value = Math.min(16, spots.length);
    spots.slice(0, 16).forEach(({ x, z }, i) => uniforms.spots.value[i].set(x, z));
  };
}
