import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import { blurOf, createFocus, createGlow, type Focus } from "@/features/perabel/games/table/stage/effects/lens";
import { noise, screenVertex } from "@/features/perabel/games/table/stage/effects/noise";
import type { Screen } from "@/features/perabel/shared/effects/screen";
import { createShading, placeOf, shadeAt } from "@/features/perabel/games/table/stage/effects/shading";

/** The colours of a place, set after the film curve: 0 or white changes nothing. */
export type Grade = { shadows: number; lights: number; contrast: number; saturation: number; vignette: number };
/** Light in the air: how thick the air is, and how much the light is broken into rays. */
export type Beams = { strength: number; rays: number };
/** What a picture other than that of the tables asks for. */
export type Finish = {
  /** Keeps strong colours as they are, where the film curve would pale them. */
  neutral?: boolean;
  /** How far marked things shine beyond their edges. */
  bloom?: number;
  /** How far one thing darkens another, and how long the fine shadow is where they touch. */
  shade?: { reach: number; touch: number; strength: number; far?: number };
  /** Light in the air that is worked out instead of read from the shadows of the lamp: `vec3 lightAt(vec3 here)`, seen up to `reach` away. */
  air?: { light: string; uniforms: Record<string, THREE.IUniform>; reach: number };
  /** Waves, parted colours and light at the edges, as `createScreen` moves them. */
  screen?: Screen["uniforms"];
  /** What is further away than `x` loses brightness and colour over the next `y`, by `z`. */
  calm?: { value: THREE.Vector3 };
  /** What lies between the distances `x` and `y` is drawn in large dots with few colours, `z` of them in the height of the picture, by `w`. */
  dots?: { value: THREE.Vector4 };
};

const BEAM_SCALE = 0.5;

const beamShader = /* glsl */ `
varying vec2 at; uniform sampler2D depth; uniform mat4 back, lampMatrix; uniform vec3 eye, lampAt, lampWay, color; uniform vec4 lampShape; uniform vec2 air; uniform highp sampler2D shadowMap; uniform sampler2D cookie; uniform float cookieOn; ${noise}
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
    if (cookieOn > 0.0) ray *= 0.4 + 1.2 * (textureLod(cookie, c.xy, 2.0).g - 0.4);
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
varying vec2 seat; uniform sampler2D picture, beams; uniform vec2 beamPixel, use; uniform float stand;
uniform vec3 shade, light; uniform vec3 grade;
uniform sampler2D depth, hidden, soft, shining; uniform mat4 unproject;
#ifdef SCREEN
uniform vec4 waves[3], energy; uniform float split;
/** Where the light of a pixel comes from while waves run over the picture. */
vec2 bent(vec2 at) {
  vec2 size = vec2(textureSize(picture, 0)), wide = vec2(size.x / size.y, 1.0), to = at;
  for (int i = 0; i < 3; i++) {
    if (waves[i].w <= 0.0) continue;
    vec2 off = (at - waves[i].xy) * wide; float far = length(off), front = (far - waves[i].z) / 0.055;
    to -= off / max(far, 1e-3) / wide * exp(-front * front) * front * waves[i].w * 0.018;
  }
  return clamp(to, 0.001, 0.999);
}
#endif
#ifdef CALM
uniform vec3 calm;
#endif
#ifdef DOTS
uniform vec4 dots;
/** The order in which dots of four by four take the next colour */
float orderAt(vec2 p) { p = mod(p, 4.0); vec2 a = mod(p, 2.0), b = floor(p * 0.5); return (4.0 * mod(2.0 * a.x + 3.0 * a.y, 4.0) + mod(2.0 * b.x + 3.0 * b.y, 4.0) + 0.5) / 16.0; }
#endif
//bend
  uniform vec2 hiddenPixel; uniform vec3 focus, more;
${noise} ${placeOf} ${shadeAt} ${blurOf}
${THREE.ShaderChunk.tonemapping_pars_fragment}
void main() {
  #ifdef SCREEN
  vec2 at = bent(seat);
  vec3 color = textureLod(picture, at, 0.0).rgb;
  if (split > 0.0) {
    vec2 part = (seat - 0.5) * split * 0.014;
    color.r = textureLod(picture, at + part, 0.0).r; color.b = textureLod(picture, at - part, 0.0).b;
  }
  #elif defined(BEND)
  float part; vec2 at = bendAt(seat, part);
  vec3 color = textureLod(picture, at, 0.0).rgb;
  if (part > 0.001) {
    vec2 off = (seat - 0.5) * min(part, 2.0) * 0.01;
    color.r = textureLod(picture, clamp(at + off, 0.001, 0.999), 0.0).r; color.b = textureLod(picture, clamp(at - off, 0.001, 0.999), 0.0).b;
  }
  #else
  vec2 at = seat;
  vec3 color = texture2D(picture, at).rgb;
  #endif
  #ifdef DOTS
  float dotted = 0.0, order = 0.0;
  if (dots.w > 0.0) {
    vec2 size = vec2(textureSize(picture, 0)), many = vec2(size.x / size.y, 1.0) * dots.z, cell = floor(at * many), to = (cell + 0.5) / many; order = orderAt(cell);
    float here = -placeOf(depth, unproject, at).z, there = -placeOf(depth, unproject, to).z, front = dots.y - order * 9.0;
    // A dot is only taken from what lies as far away as the spot itself, so that nothing of the board runs into it.
    if (here > dots.x && here < front) { dotted = dots.w; if (there > dots.x) { at = to; color = textureLod(picture, at, 0.0).rgb; } if (here > front - 7.0) color *= 1.0 + 1.2 * dots.w; }
  }
  #endif
  float grain = grainAt(gl_FragCoord.xy);
  if (more.x + more.y > 0.0) {
    float raw = textureLod(depth, at, 0.0).r, away = -placeOf(depth, unproject, at).z;
    if (more.x > 0.0 && raw < 1.0) {
      vec2 open = shadeAt(hidden, at, hiddenPixel, vec2(textureSize(depth, 0)), away);
      // Bright surfaces throw light back into their own corners, and lamps are never dark.
      float bright = dot(color, vec3(0.2126, 0.7152, 0.0722)), dark = more.x * (1.0 - smoothstep(0.8, 3.0, bright));
      vec3 back = clamp(color, 0.0, 0.9) * 0.5;
      color *= mix(vec3(1.0), open.x / (1.0 - back * (1.0 - open.x)), dark) * mix(1.0, 0.62 + 0.38 * open.y, min(1.0, dark));
    }
    if (more.y > 0.0) color = mix(color, texture2D(soft, at).rgb, smoothstep(0.02, 0.3, blurOf(raw, away, focus) * more.y));
  }
  color += texture2D(shining, at).rgb * more.z;
  if (use.x > 0.0) {
    vec3 air = vec3(0.0);
    for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) air += texture2D(beams, at + (vec2(x, y) - 0.5) * beamPixel).rgb;
    color += air / 16.0 * stand;
  }
  #ifdef SCREEN
  if (energy.w > 0.0) {
    // The place lights up from its edges, most at the sides of the board.
    vec2 rim = abs(seat - 0.5) * 2.0;
    color += energy.rgb * energy.w * (pow(max(rim.x, rim.y), 5.0) * 0.16) * (0.75 + 0.5 * noise3(vec3(seat * 3.0, energy.w * 4.0)));
  }
  #endif
  #ifdef CALM
  if (calm.z > 0.0) {
    // The brightest gives way most, so that nothing behind the board outshines it.
    float back = smoothstep(calm.x, calm.x + calm.y, -placeOf(depth, unproject, at).z) * calm.z, bright = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = mix(color, mix(vec3(bright), color, 0.86) * (0.84 - 0.16 * smoothstep(0.5, 2.5, bright)), back);
  }
  #endif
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
  #ifdef DOTS
  // Six steps of every colour, with dots of two steps side by side where the colour lies between them
  if (dotted > 0.0) { float grey2 = dot(made, vec3(0.2126, 0.7152, 0.0722)); vec3 rich = clamp(mix(vec3(grey2), made, 1.28) * 1.1, 0.0, 1.0); made = mix(made, floor(rich * 6.0 + order) / 6.0, dotted); }
  #endif
  color = pow(max(mix(seen, made, stand * use.y), 0.0), vec3(2.2));
  gl_FragColor = sRGBTransferOETF(vec4(color, 1.0));
  gl_FragColor.rgb += (grain - 0.5) / 255.0;
}`;

const tint = (color: number) => { const { r, g, b } = new THREE.Color().setHex(color, THREE.LinearSRGBColorSpace); return new THREE.Vector3(r, g, b); };

/** Draws the scene as HDR light first, and then turns it into the picture: beams, film curve and colour grade. */
export function createPost(renderer: THREE.WebGLRenderer, graphics: Graphics, lamp: THREE.SpotLight, { neutral, bloom = 0.35, shade = { reach: 1.7, touch: 0.45, strength: 0.9, far: undefined }, air: own, screen, calm, dots }: Finish = {}) {
  const picture = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  picture.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const beams = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const depth = picture.depthTexture, size = new THREE.Vector2(), exposure = { value: 1 };
  const beam = new THREE.ShaderMaterial({
    vertexShader: screenVertex, fragmentShader: own ? airShader(own.light, own.reach) : beamShader, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      depth: { value: depth }, back: { value: new THREE.Matrix4() }, lampMatrix: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, lampAt: { value: new THREE.Vector3() },
      lampWay: { value: new THREE.Vector3() }, color: { value: new THREE.Color() }, lampShape: { value: new THREE.Vector4() }, air: { value: new THREE.Vector2() }, shadowMap: { value: null }, cookie: { value: null }, cookieOn: { value: 0 }, ...own?.uniforms,
    },
  });
  const final = new THREE.ShaderMaterial({
    vertexShader: screenVertex.replaceAll("at", "seat"), fragmentShader: finalShader, defines: { ...(neutral ? { NEUTRAL: "" } : {}), ...(screen ? { SCREEN: "" } : {}), ...(calm ? { CALM: "" } : {}), ...(dots ? { DOTS: "" } : {}) }, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      picture: { value: picture.texture }, beams: { value: beams.texture },
      beamPixel: { value: new THREE.Vector2() }, use: { value: new THREE.Vector2() }, stand: { value: 0 }, toneMappingExposure: exposure,
      depth: { value: depth }, hidden: { value: null }, soft: { value: null }, shining: { value: null }, unproject: { value: new THREE.Matrix4() }, hiddenPixel: { value: new THREE.Vector2() }, focus: { value: new THREE.Vector3() }, more: { value: new THREE.Vector3() },
      shade: { value: new THREE.Vector3(1, 1, 1) }, light: { value: new THREE.Vector3(1, 1, 1) }, grade: { value: new THREE.Vector3(0, 1, 0) }, ...screen, ...(calm && { calm }), ...(dots && { dots }),
    },
  });
  const glow = graphics.depth ? createGlow(renderer) : null, shading = graphics.depth ? createShading(renderer, depth, shade.reach, shade.touch, shade.far) : null;
  const focus = graphics.lens ? createFocus(renderer, depth) : null, smooth = graphics.lens ? new SMAAPass() : null;
  if (smooth) smooth.renderToScreen = false;
  // The finished picture, kept for the frames in which only dust moves over it.
  const done = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }));
  const show = new THREE.ShaderMaterial({
    vertexShader: screenVertex, fragmentShader: "varying vec2 at; uniform sampler2D picture; void main() { gl_FragColor = vec4(texture2D(picture, at).rgb, 1.0); }", depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { picture: { value: null } },
  });
  /** What a slow device goes without. */
  const spared = { lens: false, shade: false };
  final.uniforms.shining.value = glow?.texture ?? null;
  final.uniforms.soft.value = focus?.texture ?? null;
  final.uniforms.hidden.value = shading?.texture ?? null;
  const beamQuad = new FullScreenQuad(beam), finalQuad = new FullScreenQuad(final), showQuad = new FullScreenQuad(show);
  const back = new THREE.Matrix4();
  let thick = 0;

  function resize(width: number, height: number) {
    picture.setSize(width, height);
    beams.setSize(Math.ceil(width * BEAM_SCALE), Math.ceil(height * BEAM_SCALE));
    for (const each of done) each.setSize(width, height);
    for (const each of [glow, shading, focus]) each?.resize(width, height);
    smooth?.setSize(width, height);
  }
  function finish(stand: number) {
    final.uniforms.use.value.set(thick, Number(graphics.colorGrade));
    final.uniforms.stand.value = stand;
    renderer.setRenderTarget(done[0]);
    finalQuad.render(renderer);
    const smoothed = smooth && !spared.lens;
    if (smoothed) smooth.render(renderer, done[1], done[0], 0, false);
    show.uniforms.picture.value = done[Number(!!smoothed)].texture;
    refresh();
  }
  function refresh() {
    renderer.setRenderTarget(null);
    showQuad.render(renderer);
  }
  return {
    depth, exposure,
    /** From now on a shader of the game bends the picture. */
    bend(shader: string, uniforms: Record<string, THREE.IUniform>) {
      final.fragmentShader = finalShader.replace("//bend", shader);
      final.defines = { ...final.defines, BEND: "" };
      Object.assign(final.uniforms, uniforms);
      final.needsUpdate = true;
    },
    enter(grade: Grade, air: Beams) {
      final.uniforms.shade.value.copy(tint(grade.shadows));
      final.uniforms.light.value.copy(tint(grade.lights));
      final.uniforms.grade.value.set(grade.contrast, grade.saturation, grade.vignette);
      thick = graphics.beams ? air.strength : 0;
      beam.uniforms.air.value.set(air.strength, air.rays);
    },
    /** `over` may lay something on the drawn scene and returns where the result is. */
    draw(scene: THREE.Scene, camera: THREE.PerspectiveCamera, stand: number, sharp: Focus | null, over?: (picture: THREE.WebGLRenderTarget) => THREE.WebGLRenderTarget) {
      renderer.getDrawingBufferSize(size);
      if (picture.width !== size.x || picture.height !== size.y) {
        resize(size.x, size.y);
        final.uniforms.beamPixel.value.set(1 / beams.width, 1 / beams.height);
      }
      exposure.value = renderer.toneMappingExposure;
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      const u = final.uniforms, made = over?.(picture) ?? picture, shaded = shading && !spared.shade && stand > 0, blurred = focus && sharp && !spared.lens && stand > 0;
      u.picture.value = made.texture;
      u.unproject.value.copy(camera.projectionMatrixInverse);
      u.more.value.set(shaded ? shade.strength * stand : 0, blurred ? stand : 0, glow && stand ? bloom * stand : 0);
      if (glow && stand) glow.draw(made);
      if (shaded) {
        shading.draw(camera, lamp);
        u.hiddenPixel.value.copy(shading.pixel);
      }
      if (blurred) {
        u.focus.value.set(sharp.far, 0, Number(sharp.sky));
        focus.draw(made, camera, u.focus.value, sharp.wide);
      }
      back.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
      const { map, matrix, camera: view } = lamp.shadow;
      const b = beam.uniforms;
      b.back.value.copy(back);
      b.eye.value.copy(camera.position);
      if (thick && stand && own) {
        renderer.setRenderTarget(beams);
        beamQuad.render(renderer);
      } else if (thick && stand && map) {
        b.lampAt.value.copy(lamp.position);
        b.lampWay.value.copy(lamp.position).sub(lamp.target.position).normalize();
        b.lampMatrix.value.copy(matrix);
        b.lampShape.value.set(Math.cos(lamp.angle), Math.cos(lamp.angle * 0.55), lamp.intensity, view.far);
        b.color.value.copy(lamp.color);
        b.shadowMap.value = map.depthTexture;
        b.cookie.value = lamp.map;
        b.cookieOn.value = Number(!!lamp.map);
        renderer.setRenderTarget(beams);
        beamQuad.render(renderer);
      }
      finish(stand);
    },
    /** Puts the finished picture on the screen again, for the particles over it. */
    refresh,
    /** Leaves out what a slow device can do without: first the lens, then the shade. Returns false when nothing is left. */
    spare(part: "lens" | "shade") {
      if (spared[part] || !graphics[part === "lens" ? "lens" : "depth"]) return false;
      return spared[part] = true;
    },
    /** Gives back the memory of its pictures until the next one is drawn. */
    release() { resize(4, 4); },
    dispose() {
      picture.depthTexture?.dispose();
      for (const each of [picture, beams, beam, final, show, beamQuad, finalQuad, showQuad, ...done]) each.dispose();
      for (const each of [glow, shading, focus, smooth]) each?.dispose();
    },
  };
}
