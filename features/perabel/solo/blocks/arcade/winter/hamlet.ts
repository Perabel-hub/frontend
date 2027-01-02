import * as THREE from "three";
import { box, rod } from "@/features/perabel/games/table/stage/shapes";
import { groundAt } from "@/features/perabel/solo/blocks/arcade/winter/land";
import { shown, winterLight, type Winter } from "@/features/perabel/solo/blocks/arcade/winter/night";
import { added } from "@/features/perabel/solo/blocks/arcade/heavens";

export type Home = { x: number; z: number; turn: number; size: number };
type Spot = readonly [number, number, number];
/** Shapes of one colour each that are drawn in one go. `lamp` is the number of a light from 0 to 1, in the order in which they go on, or -1. */
function createHeap() {
  const at: number[] = [], out: number[] = [], tint: number[] = [], lamp: number[] = [], matrix = new THREE.Matrix4(), spin = new THREE.Matrix3(), p = new THREE.Vector3(), color = new THREE.Color();
  return {
    add(shape: THREE.BufferGeometry, tone: number, to: THREE.Matrix4, order = -1) {
      const flat = shape.index ? shape.toNonIndexed() : shape, a = flat.getAttribute("position"), n = flat.getAttribute("normal"); spin.getNormalMatrix(to); color.set(tone);
      for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(to); at.push(p.x, p.y, p.z); p.fromBufferAttribute(n, i).applyMatrix3(spin).normalize(); out.push(p.x, p.y, p.z); tint.push(color.r, color.g, color.b); lamp.push(order); }
      shape.dispose(); if (flat !== shape) flat.dispose();
    },
    put(shape: THREE.BufferGeometry, tone: number, [x, y, z]: Spot, base: THREE.Matrix4, turn: Spot = [0, 0, 0], order = -1) { this.add(shape, tone, matrix.makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(x, y, z).premultiply(base), order); },
    close() { const made = new THREE.BufferGeometry(); for (const [name, list, size] of [["position", at, 3], ["normal", out, 3], ["tint", tint, 3], ["lamp", lamp, 1]] as const) made.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); return made; },
  };
}
const LOG = 0x5a3a24, DARK = 0x38241a, WHITE = 0xdfe9fb;
/** A ring of snow on a roof: thick, with a soft lower edge */
function roofSnow(wide: number, deep: number) {
  const made = new THREE.PlaneGeometry(wide, deep, 14, 7), at = made.getAttribute("position");
  for (let i = 0; i < at.count; i++) { const u = at.getX(i) / wide * 2, v = at.getY(i) / deep * 2, edge = Math.min(1, (1 - Math.abs(u)) * 7) * Math.min(1, (1 + v) * 4); at.setXYZ(i, at.getX(i) * (1 + .012 * Math.sin(v * 9)), at.getY(i) - (v < -.9 ? .5 + .3 * Math.sin(u * 11) : 0), Math.sqrt(Math.max(0, edge)) * (1.15 + .18 * Math.sin(u * 5 + v * 3))); }
  made.computeVertexNormals(); return made;
}
/** Other houses in the valley, fences between them, and smoke over their roofs. Strings of bulbs hang at the nearest ones. */
export function createHamlet(parent: THREE.Object3D, winter: Winter, detailed: boolean, homes: readonly Home[], fences: readonly (readonly [number, number, number, number])[]) {
  const heap = createHeap(), chimneys: THREE.Vector3[] = [], strings: { from: THREE.Vector3; to: THREE.Vector3; sag: number }[] = [];
  homes.forEach(({ x, z, turn, size }, k) => {
    const y = groundAt(x, z) - .6, base = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), new THREE.Vector3(size, size, size)), put = (shape: THREE.BufferGeometry, tone: number, at: Spot, spin?: Spot, order?: number) => heap.put(shape, tone, at, base, spin, order);
    // Walls of logs under a steep roof, whose gable looks to the window
    for (let i = 0; i < 7; i++) { for (const s of [-1, 1]) { put(rod(.58, 15.4, .58, 7), i % 2 ? LOG : 0x644128, [0, .6 + i * 1.02, s * 6], [0, 0, Math.PI / 2]); put(rod(.58, 13.2, .58, 7), LOG, [s * 7, .6 + i * 1.02, 0], [Math.PI / 2, 0, 0]); } }
    const gable = new THREE.Shape([new THREE.Vector2(-7.4, 0), new THREE.Vector2(7.4, 0), new THREE.Vector2(0, 7.4)]); for (const s of [-1, 1]) put(new THREE.ExtrudeGeometry(gable, { depth: .5, bevelEnabled: false }), 0x6b4529, [0, 7.3, s * 5.9 - .25]);
    for (const s of [-1, 1]) { const lean = Math.PI / 4; put(box(12.2, .5, 15.6), DARK, [s * 4.1, 10.9, 0], [0, 0, -s * lean]); put(roofSnow(15.8, 12).rotateX(-Math.PI / 2).rotateY(s * Math.PI / 2), WHITE, [s * 4.3, 11.15, 0], [0, 0, -s * lean]); }
    put(box(1.9, 6, 1.9), 0x5d5a5e, [3.6, 13.6, -2]); put(roofSnow(2.4, 2.4).rotateX(-Math.PI / 2), WHITE, [3.6, 16.1, -2]); chimneys.push(new THREE.Vector3(3.6, 16.6, -2).applyMatrix4(base));
    // Windows, of which some are lit from the beginning
    const pane = (at: Spot, w: number, h: number, spin: number, order: number) => { put(box(w + .6, h + .6, .3), 0x2b1b13, at, [0, spin, 0]); const ahead = .2, to: Spot = [at[0] + Math.sin(spin) * ahead, at[1], at[2] + Math.cos(spin) * ahead]; put(new THREE.PlaneGeometry(w, h), 0xffa94e, to, [0, spin, 0], order); for (const [a, b] of [[.16, h], [w, .16]]) put(new THREE.PlaneGeometry(a, b), 0x2b1b13, [to[0] + Math.sin(spin) * .06, to[1], to[2] + Math.cos(spin) * .06], [0, spin, 0]); put(box(w + 1, .35, .9), WHITE, [to[0], at[1] - h / 2 - .3, to[2] + Math.cos(spin) * .2], [0, spin, 0]); };
    const first = (k * .37) % 1; pane([-3.9, 4, 6.5], 2.6, 2.6, 0, first * .9); pane([3.9, 4, 6.5], 2.6, 2.6, 0, (first + .31) % 1 * .9 + .05); pane([0, 10.2, 6.5], 1.9, 2, 0, (first + .62) % 1 * .9 + .08); for (const s of [-1, 1]) pane([s * 7.6, 4, 0], 2.8, 2.6, s * Math.PI / 2, (first + .45) % 1 * .9);
    put(box(2.5, 5, .5), 0x7c2f27, [0, 2.9, 6.4]); put(box(4.6, .5, 2.4), WHITE, [0, 5.9, 7.2], [.16, 0, 0]);
    if (k < 3) for (const s of [-1, 1]) strings.push({ from: new THREE.Vector3(0, 15.4, 7.9).applyMatrix4(base), to: new THREE.Vector3(s * 8, 7.2, 7.9).applyMatrix4(base), sag: .7 });
  });
  const still = new THREE.Matrix4();
  for (const [ax, az, bx, bz] of fences) {
    const many = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 6)), spot = (i: number): Spot => { const t = i / many, x = ax + (bx - ax) * t, z = az + (bz - az) * t; return [x, groundAt(x, z), z]; }, turn = -Math.atan2(bz - az, bx - ax);
    for (let i = 0; i <= many; i++) {
      const [x, y, z] = spot(i); heap.put(rod(.32, 4.6, .38, 8), LOG, [x, y + 1.6, z], still, [.04 * Math.sin(i * 3), 0, .05 * Math.sin(i * 5)]); heap.put(new THREE.SphereGeometry(.62, 10, 6).scale(1, .75, 1), WHITE, [x, y + 4, z], still);
      if (i === many) continue;
      const [nx, ny, nz] = spot(i + 1), long = Math.hypot(nx - x, nz - z), tilt = Math.atan2(ny - y, long);
      for (const up of [1.5, 2.9]) { heap.put(rod(.16, long, .18, 6).rotateZ(Math.PI / 2), 0x6a4a30, [(x + nx) / 2, (y + ny) / 2 + up, (z + nz) / 2], still, [0, turn, tilt]); heap.put(new THREE.SphereGeometry(1, 10, 6).scale(long * .47, .2, .27), WHITE, [(x + nx) / 2, (y + ny) / 2 + up + .2, (z + nz) / 2], still, [0, turn, tilt]); }
      strings.push({ from: new THREE.Vector3(x, y + 4, z), to: new THREE.Vector3(nx, ny + 4, nz), sag: .9 });
    }
  }
  const mesh = new THREE.Mesh(heap.close(), new THREE.ShaderMaterial({ uniforms: winter, side: THREE.DoubleSide,
    vertexShader: "attribute vec3 tint; attribute float lamp; varying vec3 here, out_, tone; varying float order; void main() { here = (modelMatrix * vec4(position, 1.0)).xyz; out_ = normal; tone = tint; order = lamp; gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.0); }",
    fragmentShader: /* glsl */ `varying vec3 here, out_, tone; varying float order; ${winterLight}
      void main() {
        vec3 n = normalize(out_); if (!gl_FrontFacing) n = -n; float grain = noise3(here * vec3(1.2, 5.0, 1.2)); vec3 color = litOutside(tone * (0.8 + 0.4 * grain), n, here); float on = 0.0;
        if (order >= 0.0) { on = smoothstep(order - 0.02, order + 0.05, homes); color = mix(color * 0.4 + vec3(0.01, 0.016, 0.035), tone * vec3(1.5, 1.25, 1.0) * (0.95 + 0.1 * sin(time * 3.0 + order * 50.0) * noise3(vec3(time * 1.5, order * 30.0, 0.0))), on); }
        gl_FragColor = vec4(mix(throughAir(color, here), color, on * 0.6), 1.0 + on * 0.35);
        ${shown}
      }` }));
  mesh.userData.moves = true; mesh.userData.mirrored = 0; mesh.frustumCulled = false; parent.add(mesh);

  // Smoke that stands over the chimneys and leans with the wind
  for (const [i, top] of chimneys.entries()) {
    const size = homes[i].size, smoke = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 12).translate(0, .5, 0), new THREE.ShaderMaterial({ uniforms: winter, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `varying vec2 at; varying vec3 here; uniform float gust, time; void main() { at = vec2((uv.x - 0.5) * 2.0, uv.y); vec3 foot = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec2 to = normalize(cameraPosition.xz - foot.xz); here = foot + vec3(to.y, 0.0, -to.x) * position.x * ${(9 * size).toFixed(1)} + vec3((0.25 + gust * 1.1) * position.y * position.y * ${(15 * size).toFixed(1)}, position.y * ${(22 * size).toFixed(1)}, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.0); }`,
      fragmentShader: /* glsl */ `varying vec2 at; varying vec3 here; ${winterLight} void main() { float y = at.y, t = time * 0.16; float way = (noise3(vec3(y * 3.0 - t * 2.0, ${(i * 3.7).toFixed(1)}, t)) - 0.5) * 0.9 * y, wide = 0.07 + 0.62 * pow(y, 0.8), d = (at.x - way) / wide; float puff = fbm3(vec3(d * 1.1, y * 6.0 - t * 4.0, t + ${(i * 5.1).toFixed(1)})); float much = smoothstep(1.0, 0.2, abs(d)) * smoothstep(0.28, 0.66, puff) * smoothstep(0.0, 0.05, y) * pow(1.0 - y, 1.2); gl_FragColor = vec4(throughAir(vec3(0.24, 0.29, 0.43) * (0.6 + 0.8 * puff) + curtainTone(0.2) * aurora * 0.07, here), much * 0.55);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` }));
    smoke.position.copy(top); smoke.userData.moves = smoke.userData.unlit = true; smoke.userData.mirrored = 0; smoke.frustumCulled = false; smoke.raycast = () => undefined; smoke.renderOrder = -2; parent.add(smoke);
  }
  return { strings, detailed };
}

/** Bulbs on strings, which go on one after another from the house outwards. */
export function createBulbs(parent: THREE.Object3D, winter: Winter, strings: readonly { from: THREE.Vector3; to: THREE.Vector3; sag: number }[], apart = 1.7) {
  const spots: THREE.Vector3[] = [], wires: number[] = [];
  for (const { from, to, sag } of strings) { const many = Math.max(2, Math.round(from.distanceTo(to) / apart)); let last: THREE.Vector3 | null = null; for (let i = 0; i <= many; i++) { const t = i / many, p = from.clone().lerp(to, t); p.y -= sag * 4 * t * (1 - t); if (last) wires.push(...last.toArray(), ...p.toArray()); last = p; if (i && i < many) spots.push(p); } }
  spots.sort((a, b) => b.z - a.z || a.x - b.x);
  const line = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: 0x1a1512 })); line.userData.moves = line.userData.unlit = true; line.userData.mirrored = 0; parent.add(line);
  const made = new THREE.BufferGeometry(); made.setAttribute("position", new THREE.Float32BufferAttribute(spots.flatMap(p => p.toArray()), 3)); made.setAttribute("order", new THREE.Float32BufferAttribute(spots.map((_, i) => (i + .5) / spots.length), 1));
  const points = new THREE.Points(made, new THREE.ShaderMaterial({ uniforms: { ...winter, tall: { value: 900 } }, ...added,
    vertexShader: "attribute float order; uniform float bulbs, time, tall; varying float on; varying vec3 tone; void main() { on = smoothstep(order - 0.012, order + 0.012, bulbs) * (0.85 + 0.15 * sin(time * 1.7 + order * 300.0)); float k = fract(order * 97.0); tone = k < 0.7 ? vec3(1.0, 0.66, 0.30) : k < 0.85 ? vec3(1.0, 0.34, 0.24) : vec3(0.42, 0.72, 1.0); vec4 p = viewMatrix * modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(projectionMatrix[1][1] * tall * 0.95 / -p.z, 3.0, 26.0); }",
    fragmentShader: `varying float on; varying vec3 tone; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4((tone * (pow(max(0.0, 1.0 - d), 2.4) * 0.9 + smoothstep(0.34, 0.16, d) * 1.5) + vec3(1.0, 0.9, 0.7) * smoothstep(0.2, 0.05, d)) * on, 0.0);
      ${shown}
      }` })); points.userData.moves = points.userData.unlit = true; points.userData.mirrored = 0; points.frustumCulled = false; points.raycast = () => undefined; points.renderOrder = 2; parent.add(points);
  return points;
}
