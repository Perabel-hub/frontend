import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import { noise, screenVertex } from "@/features/perabel/games/table/stage/effects/noise";

/** The colours of a place, set after the film curve: 0 or white changes nothing. */
export type Grade = { shadows: number; lights: number; contrast: number; saturation: number; vignette: number };
/** Light in the air: how thick the air is, and how much the light is broken into rays. */
export type Beams = { strength: number; rays: number };
/** What a picture other than that of the tables asks for. */
export type Finish = {
  /** Keeps strong colours as they are, where the film curve would pale them. */
  neutral?: boolean;
  /** How far bright things shine beyond their edges. */
  bloom?: number;
  /** Light in the air that is worked out instead of read from the shadows of the lamp: `vec3 lightAt(vec3 here)`, seen up to `reach` away. */
  air?: { light: string; uniforms: Record<string, THREE.IUniform>; reach: number };
};

const BEAM_SCALE = 0.5;

const beamShader = /* glsl */ `
varying vec2 at; uniform sampler2D depth; uniform mat4 back, lampMatrix; uniform vec3 eye, lampAt, lampWay, color; uniform vec4 lampShape; uniform vec2 air; uniform highp sampler2D shadowMap; ${noise}
void main() {
  vec4 p = back * vec4(vec3(at, texture2D(depth, at).r) * 2.0 - 1.0, 1.0);
  vec3 way = p.xyz / p.w - eye;
  float far = min(length(way), 62.0), pace = far / 28.0, sum = 0.0;
  way = normalize(way);
  float from = grainAt(gl_FragCoord.xy);
  for (int i = 0; i < 28; i++) {
    vec3 here = eye + way * (float(i) + from) * pace, toLamp = lampAt - here;
    float away = length(toLamp), inside = smoothstep(lampShape.x, lampShape.y, dot(toLamp / away, lampWay));
    if (inside <= 0.0) continue;
    vec4 c = lampMatrix * vec4(here, 1.0);
    c.xyz /= c.w;
    float open = step(c.z - 0.0006, textureLod(shadowMap, c.xy, 0.0).r);
    float ray = mix(1.0, smoothstep(0.3, 0.75, noise3(vec3(c.xy * 13.0, 2.0)) * 0.6 + noise3(vec3(c.xy * 31.0, 5.0)) * 0.4) * 1.7, air.y);
    sum += inside * open * ray * (0.6 + 0.8 * noise3(here * 0.33)) * pace * lampShape.z / (away * away + 40.0);
  }
  // Looking towards the lamp the air is brighter than with the lamp behind.
  float facing = dot(way, normalize(lampAt - eye)), phase = 0.55 / pow(1.36 - 1.2 * facing, 0.75);
  gl_FragColor = vec4(color * sum * phase * air.x, 1.0);
}`;

/** The same walk through the air, with light that a place works out by itself. */
const airShader = (light: string, reach: number) => /* glsl */ `
varying vec2 at; uniform sampler2D depth; uniform mat4 back; uniform vec3 eye; uniform vec2 air; ${noise}
${light}
void main() {
  vec4 p = back * vec4(vec3(at, texture2D(depth, at).r) * 2.0 - 1.0, 1.0);
  vec3 way = p.xyz / p.w - eye, sum = vec3(0.0);
  float far = min(length(way), ${reach.toFixed(1)}), pace = far / 24.0, from = grainAt(gl_FragCoord.xy);
  way = normalize(way);
  for (int i = 0; i < 24; i++) sum += lightAt(eye + way * (float(i) + from) * pace);
  gl_FragColor = vec4(sum * pace * air.x, 1.0);
}`;

const finalShader = /* glsl */ `
varying vec2 at; uniform sampler2D picture, beams; uniform vec2 beamPixel, use; uniform float stand;
uniform vec3 shade, light; uniform vec3 grade;
${noise} ${THREE.ShaderChunk.tonemapping_pars_fragment}
void main() {
  vec3 color = texture2D(picture, at).rgb;
  float grain = grainAt(gl_FragCoord.xy);
  if (use.x > 0.0) {
    vec3 air = vec3(0.0);
    for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) air += texture2D(beams, at + (vec2(x, y) - 0.5) * beamPixel).rgb;
    color += air / 16.0 * stand;
  }
  #ifdef NEUTRAL
  color = NeutralToneMapping(color);
  #else
  color = ACESFilmicToneMapping(color);
  #endif
  // Graded in the brightness the eye sees: tinted shadows and lights, contrast around the middle, then saturation.
  vec3 seen = pow(color, vec3(1.0 / 2.2));
  float grey = dot(seen, vec3(0.2126, 0.7152, 0.0722));
  vec3 made = seen * mix(shade, light, smoothstep(0.1, 0.8, grey));
  made = mix(made, made * made * (3.0 - 2.0 * made), grade.x);
  made = mix(vec3(dot(made, vec3(0.2126, 0.7152, 0.0722))), made, grade.y);
  vec2 off = at - 0.5;
  made *= 1.0 - grade.z * smoothstep(0.32, 0.95, length(off * vec2(1.05, 1.0)) * 1.25);
  color = pow(max(mix(seen, made, stand * use.y), 0.0), vec3(2.2));
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (grain - 0.5) / 255.0;
}`;

const tint = (color: number) => { const { r, g, b } = new THREE.Color().setHex(color, THREE.LinearSRGBColorSpace); return new THREE.Vector3(r, g, b); };

/** Draws the scene as HDR light first, and then turns it into the picture: beams, film curve and colour grade. */
export function createPost(renderer: THREE.WebGLRenderer, graphics: Graphics, lamp: THREE.SpotLight, { neutral, bloom, air: own }: Finish = {}) {
  const picture = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  picture.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const beams = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const depth = picture.depthTexture, size = new THREE.Vector2(), exposure = { value: 1 };
  const beam = new THREE.ShaderMaterial({
    vertexShader: screenVertex, fragmentShader: own ? airShader(own.light, own.reach) : beamShader, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      depth: { value: depth }, back: { value: new THREE.Matrix4() }, lampMatrix: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, lampAt: { value: new THREE.Vector3() },
      lampWay: { value: new THREE.Vector3() }, color: { value: new THREE.Color() }, lampShape: { value: new THREE.Vector4() }, air: { value: new THREE.Vector2() }, shadowMap: { value: null }, ...own?.uniforms,
    },
  });
  const final = new THREE.ShaderMaterial({
    vertexShader: screenVertex, fragmentShader: finalShader, defines: neutral ? { NEUTRAL: "" } : {}, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      picture: { value: picture.texture }, beams: { value: beams.texture },
      beamPixel: { value: new THREE.Vector2() }, use: { value: new THREE.Vector2() }, stand: { value: 0 }, toneMappingExposure: exposure,
      shade: { value: new THREE.Vector3(1, 1, 1) }, light: { value: new THREE.Vector3(1, 1, 1) }, grade: { value: new THREE.Vector3(0, 1, 0) },
    },
  });
  const glow = bloom ? new UnrealBloomPass(new THREE.Vector2(1, 1), bloom, 0.5, 1) : null;
  const beamQuad = new FullScreenQuad(beam), finalQuad = new FullScreenQuad(final);
  const back = new THREE.Matrix4();
  let thick = 0;

  function finish(stand: number) {
    final.uniforms.use.value.set(thick, Number(graphics.colorGrade));
    final.uniforms.stand.value = stand;
    renderer.setRenderTarget(null);
    finalQuad.render(renderer);
  }
  return {
    depth, exposure,
    enter(grade: Grade, air: Beams) {
      final.uniforms.shade.value.copy(tint(grade.shadows));
      final.uniforms.light.value.copy(tint(grade.lights));
      final.uniforms.grade.value.set(grade.contrast, grade.saturation, grade.vignette);
      thick = graphics.beams ? air.strength : 0;
      beam.uniforms.air.value.set(air.strength, air.rays);
    },
    /** `over` may lay something on the drawn scene and returns where the result is. */
    draw(scene: THREE.Scene, camera: THREE.PerspectiveCamera, stand: number, over?: (picture: THREE.WebGLRenderTarget) => THREE.WebGLRenderTarget) {
      renderer.getDrawingBufferSize(size);
      if (picture.width !== size.x || picture.height !== size.y) {
        picture.setSize(size.x, size.y);
        beams.setSize(Math.ceil(size.x * BEAM_SCALE), Math.ceil(size.y * BEAM_SCALE));
        glow?.setSize(size.x, size.y);
        final.uniforms.beamPixel.value.set(1 / beams.width, 1 / beams.height);
      }
      exposure.value = renderer.toneMappingExposure;
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      const done = over?.(picture) ?? picture;
      final.uniforms.picture.value = done.texture;
      glow?.render(renderer, done, done, 0, false);
      back.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
      const { map, matrix, camera: view } = lamp.shadow;
      const u = beam.uniforms;
      u.back.value.copy(back);
      u.eye.value.copy(camera.position);
      if (thick && stand && own) {
        renderer.setRenderTarget(beams);
        beamQuad.render(renderer);
      } else if (thick && stand && map) {
        u.lampAt.value.copy(lamp.position);
        u.lampWay.value.copy(lamp.position).sub(lamp.target.position).normalize();
        u.lampMatrix.value.copy(matrix);
        u.lampShape.value.set(Math.cos(lamp.angle), Math.cos(lamp.angle * 0.55), lamp.intensity, view.far);
        u.color.value.copy(lamp.color);
        u.shadowMap.value = map.depthTexture;
        renderer.setRenderTarget(beams);
        beamQuad.render(renderer);
      }
      finish(stand);
    },
    /** Puts the finished picture on the screen again, for the particles over it. */
    refresh: finish,
    dispose() {
      picture.depthTexture?.dispose();
      for (const each of [picture, beams, beam, final, beamQuad, finalQuad]) each.dispose();
      glow?.dispose();
    },
  };
}
