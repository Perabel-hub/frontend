import * as THREE from "three";
import { airFragment, airVertex, type Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { noise3 } from "@/features/perabel/games/mahjong/cinematic/shaders/noise";

/** How one piece looks: a soft light, a hot core that is drawn out along its way, a flake that turns and glints, a petal, a leaf or a splinter. */
const LOOKS = {
  glow: "float r = length(on); float a = exp(-r * r * 5.0) * smoothstep(1.0, 0.7, r); vec3 c = tone.rgb; c += tone.rgb * exp(-r * r * 40.0) * 2.0;",
  streak: "float r = length(vec2(on.x, on.y)); float a = exp(-on.x * on.x * 7.0) * smoothstep(1.0, 0.2, abs(on.y)); vec3 c = tone.rgb * (1.0 + 2.5 * exp(-on.x * on.x * 50.0) * smoothstep(1.0, 0.0, abs(on.y)));",
  foil: "vec2 q = mat2(cos(own * 6.3), sin(own * 6.3), -sin(own * 6.3), cos(own * 6.3)) * on; float flip = sin(time * (3.0 + own * 7.0) + own * 40.0); q.x /= max(0.12, abs(flip)); float edge = 0.62 + 0.2 * sin(atan(q.y, q.x) * 3.0 + own * 30.0); float a = smoothstep(edge, edge - 0.14, length(q)); vec3 c = tone.rgb * (0.35 + 2.6 * pow(abs(sin(time * (2.1 + own * 4.0) + own * 70.0)), 9.0));",
  petal: "float w = own * 6.3 + time * (own - 0.5) * 3.0; vec2 q = mat2(cos(w), sin(w), -sin(w), cos(w)) * on; float flip = 0.35 + 0.65 * abs(sin(time * (1.0 + own * 2.0) + own * 30.0)); q.x /= flip; float wide = 0.62 * sqrt(max(0.0, 1.0 - q.y * q.y)) * (0.75 - 0.35 * q.y); wide -= smoothstep(0.55, 1.0, q.y) * 0.25 * (1.0 - smoothstep(0.0, 0.2, abs(q.x))); float a = smoothstep(0.0, 0.1, wide - abs(q.x)); vec3 c = tone.rgb * (0.65 + 0.35 * flip) * (0.8 + 0.3 * q.y) * (1.0 - 0.25 * exp(-abs(q.x) * 20.0));",
  leaf: "float w = own * 6.3 + time * (own - 0.5) * 2.0; vec2 q = mat2(cos(w), sin(w), -sin(w), cos(w)) * on; float flip = 0.25 + 0.75 * abs(sin(time * (1.0 + own) + own * 30.0)); q.x /= flip; float wide = 0.2 * pow(max(0.0, 1.0 - q.y * q.y), 0.8) * (1.0 - q.y * 0.5); float a = smoothstep(0.0, 0.05, wide - abs(q.x)); vec3 c = tone.rgb * (0.55 + 0.45 * flip) * (1.0 - 0.4 * exp(-abs(q.x) * 50.0));",
  shard: "float w = own * 6.3 + time * (own - 0.5) * 9.0; vec2 q = mat2(cos(w), sin(w), -sin(w), cos(w)) * on; float a = smoothstep(0.0, 0.08, 0.6 - abs(q.x * (1.3 + own)) - abs(q.y * (1.9 - own) + q.x * 0.3)); vec3 c = tone.rgb * (0.45 + 0.55 * step(0.0, q.x * 0.6 + q.y) + 1.2 * pow(abs(sin(time * 5.0 * own + own * 50.0)), 16.0));",
  smoke: "float r = length(on); vec2 q = on + 0.35 * vec2(cxNoise(vec3(on * 2.2 + own * 50.0, time * 0.5)), cxNoise(vec3(on * 2.2 - own * 30.0, time * 0.5 + 9.0))) - 0.17; float a = smoothstep(0.95, 0.1, length(q)) * (0.35 + 0.65 * cxNoise(vec3(q * 3.1 + own * 90.0, time * 0.35))); vec3 c = tone.rgb;",
  ring: "float r = length(on); float a = exp(-cxSquare((r - 0.8) * 18.0)); vec3 c = tone.rgb;",
} as const;
export type SwarmPlan = {
  count: number; look: keyof typeof LOOKS;
  /**
   * Where a piece is: `void move(float t, float i, vec4 luck, inout vec3 at, inout float size, inout vec4 tone)`. `i` goes from 0 to 1 over all of them.
   * The place must depend on the time alone. `tone.a` is how much it covers; `glow` of the plan tells how much of it is light instead of colour.
   */
  move: string; glow?: number; /** Drawn out along the way it goes, in seconds of it. */ drawn?: number; uniforms?: Record<string, THREE.IUniform>; order?: number; fade?: number; noDepth?: boolean;
};
/** Thousands of pieces that are moved by the graphics card alone. Nothing is remembered from one picture to the next. */
export function createSwarm(set: Stage, { count: full, look, move, glow = 1, drawn = 0, uniforms: own = {}, order = 1, fade = 0.35, noDepth = false }: SwarmPlan) {
  const count = Math.max(8, Math.round(full * set.tier.specks)), shape = new THREE.InstancedBufferGeometry(), flat = new THREE.PlaneGeometry(2, 2); shape.index = flat.index; shape.setAttribute("position", flat.attributes.position); shape.instanceCount = count;
  const uniforms = { ...set.airUniforms, t: { value: 0 }, much: { value: 1 }, count: { value: count }, ...own }, names = Object.entries(own).map(([name, { value }]) => `uniform ${value instanceof THREE.Vector4 ? "vec4" : value instanceof THREE.Vector3 || value instanceof THREE.Color ? "vec3" : value instanceof THREE.Matrix4 ? "mat4" : value instanceof THREE.Texture ? "sampler2D" : Array.isArray(value) ? `vec3 ${name}[${value.length}]; //` : "float"} ${name};`).join("\n");
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `${airVertex} uniform float t, time, much, count; varying vec2 on; varying vec4 tone; varying float own;\n${names}\n${noise3}\nfloat span(float from, float to, float x) { return clamp((x - from) / (to - from), 0.0, 1.0); }\nvec3 ball(vec4 l) { float z = l.x * 2.0 - 1.0, a = l.y * 6.2832, r = sqrt(1.0 - z * z); return vec3(r * cos(a), z, r * sin(a)); }\n${move}
    void main() {
      float n = float(gl_InstanceID), i = (n + 0.5) / count; vec4 luck = vec4(cxHash3(n + 0.5), cxHash3(n * 1.7 + 91.3).x); own = luck.w; vec3 at = vec3(0.0); float size = 0.0; tone = vec4(1.0); move(t, i, luck, at, size, tone); on = position.xy; size *= much;
      vec4 p = viewMatrix * vec4(at, 1.0); deep = -p.z; if (size <= 0.0 || deep < 0.1) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec2 way = vec2(0.0, 1.0); float tall = size;
      ${drawn ? `vec3 was = at; float s2 = size; vec4 c2 = tone; move(t - ${drawn.toFixed(4)}, i, luck, was, s2, c2); vec4 q = viewMatrix * vec4(was, 1.0); vec2 d = p.xy / p.z * p.z - q.xy / q.z * p.z; float l = length(d); if (l > 1e-4) { way = d / l; tall = size + min(l * 0.5, size * 30.0); p.xy -= way * (tall - size) * 0.5; }` : ""}
      p.xy += vec2(way.y, -way.x) * position.x * size + way * position.y * tall; gl_Position = projectionMatrix * p;
    }`,
    fragmentShader: `${airFragment} uniform float time; varying vec2 on; varying vec4 tone; varying float own;\n${noise3}\nvoid main() { ${LOOKS[look]} a *= tone.a${noDepth ? " * smoothstep(0.1, 0.8, deep)" : ` * softly(${fade.toFixed(3)})`}; if (a < 0.003) discard; gl_FragColor = vec4(c * a, a * ${(1 - glow).toFixed(3)}); }`,
  });
  const mesh = new THREE.Mesh(shape, material); mesh.frustumCulled = false; mesh.renderOrder = order; set.air.add(mesh);
  return { uniforms, mesh, count, /** Shows them at this moment of their own time; with nothing of them left they cost nothing. */ at(t: number, much = 1) { uniforms.t.value = t; uniforms.much.value = much; mesh.visible = much > 0.002; } };
}
export type Swarm = ReturnType<typeof createSwarm>;
