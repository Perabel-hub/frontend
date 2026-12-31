import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { noise, screenVertex } from "@/features/perabel/games/table/stage/effects/noise";

const SCALE = 0.5;
/** The place of a pixel as the camera sees it. Halfway between two pixels it stays with one of them, or its depth would belong to another place. */
export const placeOf = /* glsl */ `
vec3 placeOf(sampler2D depth, mat4 unproject, vec2 at) { vec2 all = vec2(textureSize(depth, 0)); at = (floor(at * all) + 0.5) / all; vec4 p = unproject * vec4(vec3(at, textureLod(depth, at, 0.0).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;

/** Ground-truth ambient occlusion: how much of the sky over a surface is hidden by what stands near it. Beside it a short walk to the lamp finds the
 *  fine shadow right where two things touch, which is smaller than a point of the shadow picture. */
const shadeShader = /* glsl */ `
varying vec2 at; uniform sampler2D depth; uniform mat4 unproject, project; uniform vec3 lampAt; uniform vec2 pixel; uniform float reach, touch, end;
${noise} ${placeOf}
#define SLICES 2
#define STEPS 5
float angleOf(float x) { return acos(clamp(x, -1.0, 1.0)); }
void main() {
  // One of the four full pixels under this one is taken by its number. Worked out from the place on the screen, pictures of odd sizes would slip between two rows and show stripes.
  vec2 mid = (floor(gl_FragCoord.xy) * 2.0 + 0.5) * pixel;
  if (textureLod(depth, mid, 0.0).r >= 1.0) { gl_FragColor = vec4(1.0, 1.0, 1e4, 1.0); return; }
  vec3 here = placeOf(depth, unproject, mid);
  // Far away the reach is hardly wider than a pixel, and there would be nothing but noise.
  float close_ = smoothstep(4.0, 12.0, project[1][1] * 0.5 * reach / -here.z / pixel.y) * smoothstep(end * 1.4, end, -here.z);
  if (close_ <= 0.0) { gl_FragColor = vec4(1.0, 1.0, -here.z, 1.0); return; }
  // The flatter of the two sides belongs to the same surface.
  vec3 l = here - placeOf(depth, unproject, mid - vec2(pixel.x, 0.0)), r = placeOf(depth, unproject, mid + vec2(pixel.x, 0.0)) - here;
  vec3 d = here - placeOf(depth, unproject, mid - vec2(0.0, pixel.y)), u = placeOf(depth, unproject, mid + vec2(0.0, pixel.y)) - here;
  vec3 normal = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u)), eye = normalize(-here);
  float grain = grainAt(gl_FragCoord.xy), other = fract(grain * 7.13 + 0.37), open = 0.0;
  vec2 wide = vec2(project[0][0], project[1][1]) * 0.5 * reach / -here.z;
  wide *= min(1.0, 0.14 / max(wide.x, wide.y));
  for (int s = 0; s < SLICES; s++) {
    float turn = (float(s) + grain) * 3.14159265 / float(SLICES);
    vec3 way = vec3(cos(turn), sin(turn), 0.0), side = way - eye * dot(way, eye), axis = normalize(cross(way, eye));
    vec3 flat_ = normal - axis * dot(normal, axis);
    float long_ = length(flat_), n = sign(dot(side, flat_)) * angleOf(dot(flat_, eye) / max(long_, 1e-4));
    float low = -1.0, high = -1.0;
    for (int i = 0; i < STEPS; i++) {
      float far = (float(i) + other) / float(STEPS); far = far * far + 0.02;
      for (int k = -1; k <= 1; k += 2) {
        vec3 to = placeOf(depth, unproject, mid + way.xy * wide * far * float(k)) - here;
        float away = length(to), seen = dot(to / max(away, 1e-4), eye);
        seen = mix(-1.0, seen, clamp(2.0 - 2.0 * away / reach, 0.0, 1.0));
        if (k < 0) low = max(low, seen); else high = max(high, seen);
      }
    }
    float a = n + max(-angleOf(low) - n, -1.5707963), b = n + min(angleOf(high) - n, 1.5707963);
    open += long_ * 0.25 * (2.0 * cos(n) + 2.0 * (a + b) * sin(n) - cos(2.0 * a - n) - cos(2.0 * b - n));
  }
  float lit = 1.0;
  vec3 lamp = normalize(lampAt - here);
  if (touch > 0.0 && dot(normal, lamp) > 0.05) for (int i = 0; i < 9; i++) {
    float far = (float(i) + 0.4 + other * 0.6) / 9.0;
    vec3 spot = here + normal * touch * 0.05 + lamp * touch * far;
    vec4 c = project * vec4(spot, 1.0);
    vec2 on = c.xy / c.w * 0.5 + 0.5;
    if (any(lessThan(on, vec2(0.0))) || any(greaterThan(on, vec2(1.0)))) break;
    float behind = placeOf(depth, unproject, on).z - spot.z;
    if (behind > touch * 0.03 && behind < touch * 0.9) lit = min(lit, far * far);
  }
  gl_FragColor = vec4(mix(1.0, clamp(open / float(SLICES), 0.0, 1.0), close_), mix(1.0, lit, close_), -here.z, 1.0);
}`;
const smoothShader = /* glsl */ `
varying vec2 at; uniform sampler2D picture; uniform vec2 stride;
void main() {
  vec4 middle = textureLod(picture, at, 0.0);
  vec3 sum = vec3(middle.rg, 1.0);
  for (int i = -3; i <= 3; i++) {
    if (i == 0) continue;
    vec4 near = textureLod(picture, at + stride * float(i), 0.0);
    float w = exp(-float(i * i) * 0.12) * max(0.0, 1.0 - abs(near.b - middle.b) / (0.012 * middle.b));
    sum += vec3(near.rg, 1.0) * w;
  }
  gl_FragColor = vec4(sum.rg / sum.b, middle.b, 1.0);
}`;
/** Reads the half-size shade for a full pixel of a picture of the size `full`, only from neighbours on the same surface. */
export const shadeAt = /* glsl */ `
vec2 shadeAt(sampler2D shade, vec2 at, vec2 pixel, vec2 full, float away) {
  vec2 spot = at * full * 0.5 - 0.25, part = fract(spot), sum = vec2(0.0); float all = 0.0;
  for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
    vec4 near = textureLod(shade, (floor(spot) + vec2(x, y) + 0.5) * pixel, 0.0);
    vec2 k = mix(1.0 - part, part, vec2(x, y));
    float w = (k.x * k.y + 0.001) / (0.002 + abs(near.b - away) / away);
    sum += near.rg * w; all += w;
  }
  return sum / all;
}`;

/** `reach` is how far, in units of the scene, one thing darkens another. Nothing darkens another further than `far` behind the middle of the scene, where it would only draw a dark edge around it. */
export function createShading(renderer: THREE.WebGLRenderer, depth: THREE.Texture, reach: number, touch: number, far = 1e6) {
  const target = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
  const [raw, half] = [target(), target()], pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
    new THREE.ShaderMaterial({ vertexShader: screenVertex, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const shade = pass(shadeShader, { depth: { value: depth }, unproject: { value: new THREE.Matrix4() }, project: { value: new THREE.Matrix4() }, lampAt: { value: new THREE.Vector3() }, pixel: { value: new THREE.Vector2() }, reach: { value: reach }, end: { value: 1e6 }, touch: { value: touch } });
  const soften = pass(smoothShader, { picture: { value: null }, stride: { value: new THREE.Vector2() } }), quad = new FullScreenQuad(shade);
  return {
    texture: raw.texture,
    pixel: new THREE.Vector2(),
    resize(width: number, height: number) {
      const w = Math.ceil(width * SCALE), h = Math.ceil(height * SCALE);
      for (const each of [raw, half]) each.setSize(w, h);
      shade.uniforms.pixel.value.set(1 / width, 1 / height);
      this.pixel.set(1 / w, 1 / h);
    },
    draw(camera: THREE.PerspectiveCamera, lamp: THREE.SpotLight) {
      shade.uniforms.unproject.value.copy(camera.projectionMatrixInverse);
      shade.uniforms.project.value.copy(camera.projectionMatrix);
      shade.uniforms.end.value = camera.position.length() + far;
      shade.uniforms.lampAt.value.copy(lamp.position).applyMatrix4(camera.matrixWorldInverse);
      quad.material = shade;
      renderer.setRenderTarget(raw);
      quad.render(renderer);
      quad.material = soften;
      for (const [from, to, x, y] of [[raw, half, this.pixel.x, 0], [half, raw, 0, this.pixel.y]] as const) {
        soften.uniforms.picture.value = from.texture;
        soften.uniforms.stride.value.set(x, y);
        renderer.setRenderTarget(to);
        quad.render(renderer);
      }
    },
    dispose() { for (const each of [raw, half, shade, soften, quad]) each.dispose(); },
  };
}
