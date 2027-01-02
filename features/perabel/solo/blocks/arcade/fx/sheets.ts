import * as THREE from "three";
import { noise } from "@/features/perabel/solo/blocks/arcade/fx/motes";

/** A picture that is worked out anew for every moment: a wave, a flash, a stroke of a brush. */
export type Sheet = {
  /**
   * `vec4 paint(vec2 p)` in GLSL: colour and how much it covers at a place from -1 to 1. At hand are `u` (0 to 1 over its life), `age` in seconds,
   * `seed`, `tone`, `tone2`, `wide` (its size in cells), and `hash1`, `blur2` and `cloud2`.
   */
  paint: string;
  /** It is light, which adds to what lies behind it. */
  light?: boolean;
  /** How many of them are seen at once. */
  many?: number;
  /** Over the other things that fly, or under them. */
  order?: number;
};
export type Showing = {
  x: number; y: number; z?: number; w: number; h: number; life: number; wait?: number;
  tone?: string; tone2?: string; seed?: number;
  /** How it stands in the room, in radians. */
  turn?: number; tilt?: number; yaw?: number;
  much?: number;
};
type Plane = { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; wait: number; age: number; life: number };

/** Pictures on planes, for the large forms of a show. Each is made once and hidden until it is called. */
export function createSheets(parent: THREE.Object3D, sheets: Record<string, Sheet>, quiet: { x: number; y: number; w: number; h: number }) {
  const shape = new THREE.PlaneGeometry(2, 2), field = { value: new THREE.Vector4(quiet.x, quiet.y, quiet.w, quiet.h) };
  const planes = new Map(Object.entries(sheets).map(([name, { paint, light, many = 1, order = 3 }]) => [name, { next: 0, all: Array.from({ length: many }, (): Plane => {
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      uniforms: { u: { value: 0 }, age: { value: 0 }, seed: { value: 0 }, much: { value: 1 }, wide: { value: new THREE.Vector2(1, 1) }, tone: { value: new THREE.Color() }, tone2: { value: new THREE.Color() }, own: { value: new THREE.Matrix4() }, field },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: light ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: "uniform mat4 own; varying vec2 at, spot; void main() { at = position.xy; spot = (own * vec4(position, 1.0)).xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        varying vec2 at, spot; uniform float u, age, seed, much; uniform vec2 wide; uniform vec3 tone, tone2; uniform vec4 field;
        ${noise}
        ${paint}
        void main() {
          vec4 c = paint(at); c.a = clamp(c.a, 0.0, 1.0) * much;
          // What is played on the board stays readable.
          vec2 inside = smoothstep(field.zw, field.zw - 1.0, abs(spot - field.xy)); c.a *= 1.0 - 0.55 * inside.x * inside.y * smoothstep(0.35, 0.8, age);
          if (c.a < 0.003) discard;
          gl_FragColor = ${light ? "vec4(c.rgb * c.a, c.a)" : "c"};
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.visible = mesh.frustumCulled = false;
    mesh.renderOrder = order;
    mesh.userData.moves = mesh.userData.unlit = true;
    parent.add(mesh);
    return { mesh, wait: 0, age: 0, life: 0 };
  }) }]));
  return {
    show(name: string, { x, y, z = .9, w, h, life, wait = 0, tone = "#ffffff", tone2 = tone, seed = Math.random(), turn = 0, tilt = 0, yaw = 0, much = 1 }: Showing) {
      const own = planes.get(name);
      if (!own) return;
      const plane = own.all[own.next], { uniforms } = plane.mesh.material;
      own.next = (own.next + 1) % own.all.length;
      plane.mesh.position.set(x, y, z);
      plane.mesh.rotation.set(tilt, yaw, turn);
      plane.mesh.scale.set(w / 2, h / 2, 1);
      plane.mesh.updateMatrix();
      uniforms.own.value.copy(plane.mesh.matrix);
      plane.mesh.visible = false;
      Object.assign(plane, { wait, age: 0, life });
      uniforms.seed.value = seed;
      uniforms.much.value = much;
      uniforms.wide.value.set(w, h);
      uniforms.tone.value.set(tone);
      uniforms.tone2.value.set(tone2);
      uniforms.u.value = uniforms.age.value = 0;
    },
    step(seconds: number) {
      let moving = false;
      for (const { all } of planes.values()) for (const plane of all) {
        if (!plane.life) continue;
        moving = true;
        if (plane.wait > 0) { plane.wait -= seconds; if (plane.wait > 0) continue; plane.age = -plane.wait; plane.wait = 0; } else plane.age += seconds;
        const u = plane.age / plane.life;
        plane.mesh.visible = u < 1;
        if (u >= 1) { plane.life = 0; continue; }
        plane.mesh.material.uniforms.u.value = u;
        plane.mesh.material.uniforms.age.value = plane.age;
      }
      return moving;
    },
    clear() { for (const { all } of planes.values()) for (const plane of all) { plane.life = 0; plane.mesh.visible = false; } },
    warm(on: boolean) { for (const { all } of planes.values()) for (const { mesh } of all) mesh.visible = on; },
  };
}
export type Sheets = ReturnType<typeof createSheets>;
