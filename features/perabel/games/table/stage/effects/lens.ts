import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { noise, screenVertex } from "@/features/perabel/games/table/stage/effects/noise";
import { placeOf } from "@/features/perabel/games/table/stage/effects/shading";

const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, more: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({ vertexShader: screenVertex, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...more });
const target = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });

const LEVELS = 6;
/** Selective bloom: only what was marked with `glows` shines beyond its edges, however bright white paper may be. The mark is the part of the alpha above 1. */
export function createGlow(renderer: THREE.WebGLRenderer) {
  const levels = Array.from({ length: LEVELS }, target), quad = new FullScreenQuad();
  const pick = pass(/* glsl */ `varying vec2 at; uniform sampler2D picture; uniform vec2 pixel;
    vec3 marked(vec2 o) { vec4 c = textureLod(picture, at + o * pixel, 0.0); return min(c.rgb, 8.0) * clamp(c.a - 1.0, 0.0, 1.0); }
    void main() { gl_FragColor = vec4((marked(vec2(-0.5)) + marked(vec2(0.5)) + marked(vec2(0.5, -0.5)) + marked(vec2(-0.5, 0.5))) * 0.25, 1.0); }`,
  { picture: { value: null }, pixel: { value: new THREE.Vector2() } });
  const shrink = pass(/* glsl */ `varying vec2 at; uniform sampler2D picture; uniform vec2 pixel;
    void main() {
      vec3 sum = textureLod(picture, at, 0.0).rgb * 4.0;
      for (int y = -1; y <= 1; y += 2) for (int x = -1; x <= 1; x += 2) sum += textureLod(picture, at + vec2(x, y) * pixel, 0.0).rgb;
      gl_FragColor = vec4(sum / 8.0, 1.0);
    }`, { picture: { value: null }, pixel: { value: new THREE.Vector2() } });
  const grow = pass(/* glsl */ `varying vec2 at; uniform sampler2D picture; uniform vec2 pixel;
    void main() {
      vec3 sum = vec3(0.0);
      for (int y = -1; y <= 1; y += 2) for (int x = -1; x <= 1; x += 2) sum += textureLod(picture, at + vec2(x, y) * pixel * 0.5, 0.0).rgb * 2.0;
      sum += textureLod(picture, at + vec2(pixel.x, 0.0), 0.0).rgb + textureLod(picture, at - vec2(pixel.x, 0.0), 0.0).rgb + textureLod(picture, at + vec2(0.0, pixel.y), 0.0).rgb + textureLod(picture, at - vec2(0.0, pixel.y), 0.0).rgb;
      gl_FragColor = vec4(sum / 12.0 * 0.8, 1.0);
    }`, { picture: { value: null }, pixel: { value: new THREE.Vector2() } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  function run(material: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget) {
    material.uniforms.picture.value = from.texture;
    material.uniforms.pixel.value.set(1 / from.width, 1 / from.height);
    quad.material = material;
    renderer.setRenderTarget(to);
    quad.render(renderer);
  }
  return {
    texture: levels[0].texture,
    resize(width: number, height: number) { levels.forEach((level, i) => level.setSize(Math.max(1, width >> i + 1), Math.max(1, height >> i + 1))); },
    draw(picture: THREE.WebGLRenderTarget) {
      const { autoClear } = renderer;
      renderer.autoClear = false;
      run(pick, picture, levels[0]);
      for (let i = 1; i < LEVELS; i++) run(shrink, levels[i - 1], levels[i]);
      for (let i = LEVELS - 1; i > 0; i--) run(grow, levels[i], levels[i - 1]);
      renderer.autoClear = autoClear;
    },
    dispose() { for (const each of [...levels, pick, shrink, grow, quad]) each.dispose(); },
  };
}

/** Everything between `near` and `far` from the player is sharp. `wide` is the largest blur, as a part of the height of the picture. */
export type Focus = { far: number; wide: number; /** Blurs the background picture as well. */ sky: boolean };
/** How far out of focus a place is, from 0 to 1. Only what lies behind the game blurs. */
export const blurOf = /* glsl */ `
float blurOf(float raw, float away, vec3 focus) { return raw >= 1.0 ? focus.z : clamp((away - focus.x) / away * 1.7, 0.0, 1.0); }`;
/** Depth of field: every point behind the game is gathered from a disc, which only takes from other points that are out of focus. */
export function createFocus(renderer: THREE.WebGLRenderer, depth: THREE.Texture) {
  const soft = target(), quad = new FullScreenQuad();
  const gather = pass(/* glsl */ `varying vec2 at; uniform sampler2D picture, depth; uniform mat4 unproject; uniform vec3 focus; uniform vec2 disc;
    ${noise} ${placeOf} ${blurOf}
    float blurAt(vec2 at) { return blurOf(textureLod(depth, at, 0.0).r, -placeOf(depth, unproject, at).z, focus); }
    void main() {
      float mine = blurAt(at), turn = grainAt(gl_FragCoord.xy) * 6.2832;
      if (mine <= 0.01) { gl_FragColor = vec4(textureLod(picture, at, 0.0).rgb, 1.0); return; }
      vec4 sum = vec4(min(textureLod(picture, at, 0.0).rgb, 12.0), 1.0) * 0.05;
      for (int i = 0; i < 30; i++) {
        float r = sqrt((float(i) + 0.5) / 30.0), a = float(i) * 2.39996323 + turn;
        vec2 spot = at + vec2(cos(a), sin(a)) * r * disc * mine;
        float theirs = blurAt(spot);
        vec3 color = min(textureLod(picture, spot, 0.0).rgb, 12.0);
        // Bright points open into discs of light, as they do in a lens.
        float w = smoothstep(0.0, 0.25, theirs) * (1.0 + 0.35 * max(0.0, dot(color, vec3(0.3, 0.5, 0.2)) - 1.0));
        sum += vec4(color, 1.0) * w;
      }
      gl_FragColor = vec4(sum.rgb / sum.a, 1.0);
    }`, { picture: { value: null }, depth: { value: depth }, unproject: { value: new THREE.Matrix4() }, focus: { value: new THREE.Vector3() }, disc: { value: new THREE.Vector2() } });
  quad.material = gather;
  return {
    texture: soft.texture,
    resize(width: number, height: number) { soft.setSize(Math.ceil(width / 2), Math.ceil(height / 2)); },
    draw(picture: THREE.WebGLRenderTarget, camera: THREE.PerspectiveCamera, focus: THREE.Vector3, wide: number) {
      const u = gather.uniforms;
      u.picture.value = picture.texture;
      u.unproject.value.copy(camera.projectionMatrixInverse);
      u.focus.value.copy(focus);
      u.disc.value.set(wide * picture.height / picture.width, wide);
      renderer.setRenderTarget(soft);
      quad.render(renderer);
    },
    dispose() { for (const each of [soft, gather, quad]) each.dispose(); },
  };
}
