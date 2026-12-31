import * as THREE from "three";
import { screenVertex } from "@/features/perabel/games/table/stage/effects/noise";
import type { Fluid } from "@/features/perabel/solo/blocks/arcade/fluid";

const AQUA = [.1, .62, .84], FOAM = [.9, .98, 1], RADIUS = .56;

/** Draws the drops as one skin of water: soft spots are added up in a picture of their own, and wherever enough of them meet there is water. */
export function createFilm(scene: THREE.Object3D, face: THREE.Object3D, fluid: Fluid, most: number) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const spots = new THREE.BufferGeometry(), place = new THREE.BufferAttribute(new Float32Array(most * 3), 3), tone = new THREE.BufferAttribute(new Float32Array(most * 4), 4);
  spots.setAttribute("position", place);
  spots.setAttribute("tone", tone);
  const dots = new THREE.Points(spots, new THREE.ShaderMaterial({
    uniforms: { scale: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: "attribute vec4 tone; uniform float scale; varying vec4 color; void main() { color = tone; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = scale * tone.a / gl_Position.w; }",
    fragmentShader: "varying vec4 color; void main() { float far = length(gl_PointCoord - 0.5) * 2.0, much = max(0.0, 1.0 - far * far); much *= much; gl_FragColor = vec4(color.rgb * much, much); }",
  }));
  dots.frustumCulled = false;
  dots.matrixAutoUpdate = false;
  const own = new THREE.Scene();
  own.add(dots);

  const film = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { drops: { value: target.texture }, texel: { value: new THREE.Vector2() } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: screenVertex,
    fragmentShader: /* glsl */ `
      varying vec2 at; uniform sampler2D drops; uniform vec2 texel;
      float high(vec2 p) { return 1.0 - exp(-texture2D(drops, p).a * 0.75); }
      void main() {
        vec4 sum = texture2D(drops, at);
        float skin = smoothstep(0.26, 0.42, sum.a);
        if (skin < 0.004) discard;
        vec2 e = texel * 1.6;
        vec2 slope = vec2(high(at + vec2(e.x, 0.0)) - high(at - vec2(e.x, 0.0)), high(at + vec2(0.0, e.y)) - high(at - vec2(0.0, e.y)));
        vec3 up = normalize(vec3(-slope * 3.4, 1.0)), color = sum.rgb / sum.a;
        float thick = high(at), edge = pow(1.0 - up.z, 1.5), white = smoothstep(0.62, 0.9, min(color.r, min(color.g, color.b)));
        color *= 0.8 + 0.34 * up.y + 0.16 * thick;
        color = mix(color, vec3(0.86, 0.97, 1.0), clamp(edge * 0.85, 0.0, 0.8));
        float glint = pow(max(dot(up, normalize(vec3(-0.35, 0.62, 0.7))), 0.0), 70.0);
        color += vec3(1.0, 0.97, 0.9) * glint * 0.95;
        gl_FragColor = vec4(color, skin * clamp(0.5 + thick * 0.3 + edge * 0.4 + glint + white * 0.3, 0.0, 0.97));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  film.frustumCulled = false;
  film.renderOrder = 4;
  film.visible = false;
  scene.add(film);
  const size = new THREE.Vector2(), none = new THREE.Color(0), kept = new THREE.Color();
  return {
    /** Draws the spots for the picture that comes next. */
    prepare(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) {
      film.visible = fluid.count > 0;
      if (!film.visible) return;
      renderer.getDrawingBufferSize(size).multiplyScalar(.5).floor();
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      film.material.uniforms.texel.value.set(1 / size.x, 1 / size.y);
      dots.material.uniforms.scale.value = RADIUS * camera.projectionMatrix.elements[5] * size.y;
      const { spot, speed, color, age, wet } = fluid;
      for (let i = 0; i < fluid.count; i++) {
        const fast = Math.hypot(speed[i * 3], speed[i * 3 + 1], speed[i * 3 + 2]);
        // It is still jelly at first, then water, and white where it falls fast or breaks on the sand.
        const jelly = Math.max(0, 1 - age[i] / .42), foam = Math.min(1, Math.max(0, fast - 15) / 22 * (.35 + i % 3 * .5) + (wet[i] ? .55 : 0));
        for (let axis = 0; axis < 3; axis++) {
          const water = AQUA[axis] + (FOAM[axis] - AQUA[axis]) * foam;
          tone.array[i * 4 + axis] = water + (color[i * 3 + axis] - water) * jelly;
        }
        tone.array[i * 4 + 3] = age[i] < 0 ? 0 : Math.min(1, .45 + age[i] * 5) * Math.min(1, (.9 - wet[i]) * 2.2, (3.4 - age[i]) * 3) * (.8 + i % 5 * .1);
      }
      (place.array as Float32Array).set(spot.subarray(0, fluid.count * 3));
      place.needsUpdate = tone.needsUpdate = true;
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
    dispose() {
      target.dispose();
      spots.dispose();
      dots.material.dispose();
      film.removeFromParent();
      film.geometry.dispose();
      film.material.dispose();
    },
  };
}
