import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { noise, screenVertex } from "@/features/perabel/games/table/stage/effects/noise";
import { DRAIN, LIFE, type Fluid } from "@/features/perabel/solo/blocks/arcade/fluid";
import { skyColors, SUN } from "@/features/perabel/solo/blocks/arcade/ocean";

const RADIUS = .5;
/** What clear sea water lets through, against its strongest colour. */
const CLEAR = [.52, .9, 1];

/** Clear water: what lies behind is bent and tinted by it, the sky lies on it, and it is white only where air is beaten into it. */
const waterShader = /* glsl */ `
  varying vec2 at; uniform sampler2D drops, behind; uniform vec2 texel; uniform float time, shape; uniform mat3 turned; uniform vec2 open; uniform vec3 sun;
  ${noise} ${skyColors}
  float high(vec2 p) { return 1.0 - exp(-texture2D(drops, p).a * 0.55); }
  vec2 slope(float e) { vec2 d = texel * e; return vec2(high(at + vec2(d.x, 0.0)) - high(at - vec2(d.x, 0.0)), high(at + vec2(0.0, d.y)) - high(at - vec2(0.0, d.y))); }
  void main() {
    vec4 sum = texture2D(drops, at);
    float skin = smoothstep(0.24, 0.36, sum.a);
    #ifdef OVER
    vec4 rear = texture2D(behind, at);
    vec3 back = rear.rgb;
    if (skin < 0.004) { gl_FragColor = rear; return; }
    #else
    if (skin < 0.004) discard;
    #endif
    vec3 color = sum.rgb / sum.a;
    // How bright the colour is tells how much air is in the water.
    float most = max(color.r, max(color.g, color.b)), air = clamp(most - 1.0, 0.0, 1.0), deep = sum.a;
    vec3 tint = color / max(most, 0.01);
    // Fine wrinkles run down with the water.
    vec2 run = vec2(at.x * shape, at.y) * 46.0 + vec2(0.0, time * 9.0);
    vec2 wrinkle = vec2(noise3(vec3(run * vec2(1.7, 0.6), time * 2.0)), noise3(vec3(run * vec2(1.7, 0.6) + 9.0, time * 2.0))) - 0.5;
    vec3 up = normalize(vec3(-(slope(1.4) * 2.2 + slope(4.0) * 1.5) + wrinkle * 0.34, 1.0));
    vec3 to = normalize(vec3((at * 2.0 - 1.0) * open, -1.0)), bounce = turned * reflect(to, up);
    float glance = 0.02 + 0.98 * pow(1.0 - max(dot(-to, up), 0.0), 5.0);
    vec3 above = bounce.y > 0.0 ? skyAt(bounce, sun) : mix(vec3(0.52, 0.80, 0.90), vec3(0.62, 0.52, 0.36), min(1.0, -bounce.y * 3.0));
    vec3 through = pow(max(tint, 0.03), vec3(min(deep, 4.0) * 0.42));
    // Light that is scattered in the water itself
    vec3 body = tint * vec3(0.7, 1.0, 1.12) * (0.18 + 0.24 * (up.y * 0.5 + 0.5)) * (1.0 - exp(-deep * 0.3));
    float light = pow(max(dot(bounce, sun), 0.0), 180.0) * 5.0 + pow(max(dot(up, normalize(vec3(-0.35, 0.62, 0.7))), 0.0), 90.0) * 1.1;
    float bubbles = noise3(vec3(run * vec2(2.6, 1.5), time * 3.0)) * 0.6 + noise3(vec3(run * vec2(6.0, 3.6), time * 4.0)) * 0.4;
    float white = smoothstep(0.34, 0.72, air + (bubbles - 0.5) * 0.75) * smoothstep(0.0, 0.25, air);
    #ifdef OVER
    vec2 bend = up.xy * (0.012 + 0.03 * high(at)) * vec2(1.0 / shape, 1.0);
    vec3 seen = texture2D(behind, at - bend).rgb * through + body;
    #else
    vec3 seen = tint * through * 0.55 + body;
    #endif
    // The rim gathers light on the far side and is dark on the near one.
    seen *= 1.0 + (0.5 * -up.y - 0.16) * smoothstep(0.98, 0.55, up.z);
    vec3 made = mix(seen, above, min(glance, 0.72)) + vec3(1.0, 0.95, 0.84) * light;
    made = mix(made, vec3(0.93, 0.97, 1.0) * (0.72 + 0.3 * up.y + 0.14 * bubbles), white * 0.9);
    #ifdef OVER
    gl_FragColor = vec4(mix(back, made, skin), mix(rear.a, 1.0 + min(light * 0.4, 0.8), skin));
    #else
    gl_FragColor = vec4(made, skin * clamp(0.5 + high(at) * 0.3 + glance + white * 0.4 + min(light, 0.5), 0.0, 0.96));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #endif
  }`;

/** Draws the drops as one skin of water: soft spots are added up in a picture of their own, and wherever enough of them meet there is water.
 *  With `detailed`, `over` lays it on the finished scene, which is seen through it. */
export function createFilm(scene: THREE.Object3D, face: THREE.Object3D, fluid: Fluid, most: number, detailed: boolean) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const spots = new THREE.BufferGeometry(), place = new THREE.BufferAttribute(new Float32Array(most * 3), 3), way = new THREE.BufferAttribute(new Float32Array(most * 3), 3), tone = new THREE.BufferAttribute(new Float32Array(most * 4), 4);
  spots.setAttribute("position", place);
  spots.setAttribute("way", way);
  spots.setAttribute("tone", tone);
  const dots = new THREE.Points(spots, new THREE.ShaderMaterial({
    uniforms: { scale: { value: 1 }, shape: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    // Fast drops are drawn out along their way.
    vertexShader: /* glsl */ `
      attribute vec4 tone; attribute vec3 way; uniform float scale, shape; varying vec4 color; varying vec3 along;
      void main() {
        color = tone; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec4 next = projectionMatrix * modelViewMatrix * vec4(position + way * 0.03, 1.0);
        vec2 gone = (next.xy / next.w - gl_Position.xy / gl_Position.w) * vec2(shape, 1.0);
        float size = scale * tone.a / gl_Position.w, drawn = 1.0 + min(1.5, length(way) * 0.055);
        along = vec3(length(gone) > 0.0001 ? normalize(gone) : vec2(0.0, 1.0), drawn);
        gl_PointSize = size * drawn;
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 color; varying vec3 along;
      void main() {
        vec2 p = (gl_PointCoord - 0.5) * vec2(2.0, -2.0);
        vec2 q = vec2(dot(p, vec2(-along.y, along.x)) * along.z * sqrt(along.z), dot(p, along.xy));
        float much = max(0.0, 1.0 - dot(q, q)); much *= much;
        gl_FragColor = vec4(color.rgb * much, much);
      }`,
  }));
  dots.frustumCulled = false;
  dots.matrixAutoUpdate = false;
  const own = new THREE.Scene();
  own.add(dots);

  const water = new THREE.ShaderMaterial({
    uniforms: {
      drops: { value: target.texture }, behind: { value: null }, texel: { value: new THREE.Vector2() }, time: { value: 0 }, shape: { value: 1 },
      turned: { value: new THREE.Matrix3() }, open: { value: new THREE.Vector2() }, sun: { value: SUN },
    },
    transparent: !detailed, depthTest: false, depthWrite: false, toneMapped: !detailed, defines: detailed ? { OVER: "" } : {},
    vertexShader: screenVertex, fragmentShader: waterShader,
  });
  const quad = detailed ? new FullScreenQuad(water) : null, laid = detailed ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }) : null;
  const film = detailed ? null : new THREE.Mesh(new THREE.PlaneGeometry(2, 2), water);
  if (film) {
    film.frustumCulled = false;
    film.renderOrder = 4;
    film.visible = false;
    scene.add(film);
  }
  const size = new THREE.Vector2(), none = new THREE.Color(0), kept = new THREE.Color();
  return {
    /** Draws the spots for the picture that comes next. */
    prepare(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) {
      if (film) film.visible = fluid.count > 0;
      if (!fluid.count) return;
      renderer.getDrawingBufferSize(size);
      const shape = size.x / size.y;
      size.multiplyScalar(.5).floor();
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      water.uniforms.texel.value.set(1 / size.x, 1 / size.y);
      water.uniforms.time.value = performance.now() / 1000 % 600;
      water.uniforms.shape.value = dots.material.uniforms.shape.value = shape;
      water.uniforms.turned.value.setFromMatrix4(camera.matrixWorld);
      water.uniforms.open.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
      dots.material.uniforms.scale.value = RADIUS * camera.projectionMatrix.elements[5] * size.y;
      const { spot, speed, color, age, wet } = fluid;
      for (let i = 0; i < fluid.count; i++) {
        const fast = Math.hypot(speed[i * 3], speed[i * 3 + 1], speed[i * 3 + 2]);
        // It is still jelly at first, then clear water, and full of air where it falls fast or breaks on the sand.
        const jelly = Math.max(0, 1 - age[i] / .16), foam = Math.min(1, Math.max(0, fast - 20) / 44 * (.15 + i % 4 * .35) + (wet[i] ? .6 : 0)) * (1 - jelly);
        const strongest = Math.max(color[i * 3], color[i * 3 + 1], color[i * 3 + 2], .01);
        for (let axis = 0; axis < 3; axis++) tone.array[i * 4 + axis] = (CLEAR[axis] + (color[i * 3 + axis] / strongest - CLEAR[axis]) * jelly) * (1 + foam);
        tone.array[i * 4 + 3] = age[i] < 0 ? 0 : Math.min(1, .6 + age[i] * 8) * Math.min(1, (DRAIN - wet[i]) * 4, (LIFE - age[i]) * 5) * (i % 8 ? .85 + i % 5 * .1 : .5);
      }
      (place.array as Float32Array).set(spot.subarray(0, fluid.count * 3));
      (way.array as Float32Array).set(speed.subarray(0, fluid.count * 3));
      place.needsUpdate = way.needsUpdate = tone.needsUpdate = true;
      spots.setDrawRange(0, fluid.count);
      dots.matrix.copy(face.matrixWorld);
      const before = renderer.getRenderTarget(), clear = renderer.getClearAlpha();
      renderer.getClearColor(kept);
      renderer.setRenderTarget(target);
      renderer.setClearColor(none, 0);
      renderer.clear();
      renderer.render(own, camera);
      renderer.setRenderTarget(before);
      renderer.setClearColor(kept, clear);
    },
    /** Lays the water on the drawn scene. */
    over(renderer: THREE.WebGLRenderer, picture: THREE.WebGLRenderTarget) {
      if (!quad || !laid || !fluid.count) return picture;
      if (laid.width !== picture.width || laid.height !== picture.height) laid.setSize(picture.width, picture.height);
      water.uniforms.behind.value = picture.texture;
      renderer.setRenderTarget(laid);
      quad.render(renderer);
      renderer.setRenderTarget(null);
      return laid;
    },
    /** Gives back the memory of its pictures until the next one is drawn. */
    release() { target.setSize(1, 1); laid?.setSize(1, 1); },
    dispose() {
      target.dispose();
      laid?.dispose();
      quad?.dispose();
      spots.dispose();
      dots.material.dispose();
      film?.removeFromParent();
      film?.geometry.dispose();
      water.dispose();
    },
  };
}
