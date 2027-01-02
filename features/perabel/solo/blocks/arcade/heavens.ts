import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { noise, screenVertex } from "@/features/perabel/games/table/stage/effects/noise";
import { seeded } from "@/features/perabel/games/table/stage/textures";

const finish = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>";
/** Light that is added to what lies behind it. The picture keeps in its fourth channel how far something shines beyond its edges, so light without an edge must leave that channel alone: `gl_FragColor.a` is that share, and not how clear the thing is. */
export const added = { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.AdditiveBlending } as const;

/** Gas between the stars, seen in the direction `w`: shells that lie one behind the other, each with threads, glowing edges and dark dust before the light. */
const gas = (shells: number) => /* glsl */ `
  const mat3 askew = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);
  /** Threads of several widths; each width lies askew to the one before, so that no grid shows through. */
  float ridge(vec3 p) { float sum = 0.0, part = 0.5; for (int i = 0; i < 4; i++) { sum += (1.0 - abs(noise3(p) * 2.0 - 1.0)) * part; p = askew * p * 2.07 + 3.7; part *= 0.5; } return sum; }
  vec3 cloudsAt(vec3 w, vec3 middle, float wide, vec3 cold, vec3 hot, float own, out float veiled) {
    float near = exp(-pow(length(w - normalize(middle)) / wide, 2.0)); veiled = 0.0; if (near < 0.01) return vec3(0.0);
    vec3 sum = vec3(0.0); float clear = 1.0;
    for (int i = 0; i < ${shells}; i++) {
      float k = float(i) / ${shells}.0; vec3 p = w * (3.1 + k * 0.5) + own + k * 0.35, pull = vec3(fbm3(p * 1.2), fbm3(p * 1.2 + 7.3), fbm3(p * 1.2 + 15.1)) - 0.5;
      p += pull * 1.35; float body = fbm3(askew * p * 1.15 + 2.0), threads = smoothstep(0.42, 0.98, ridge(askew * p * 1.7 + pull * 1.2)), thick = smoothstep(0.44, 0.78, body * 0.84 + threads * 0.2) * near;
      float dust = smoothstep(0.5, 0.72, fbm3(p * 1.9 + 31.0)) * smoothstep(0.1, 0.5, near), lit = smoothstep(0.3, 0.75, fbm3(p * 0.7 + 4.0));
      vec3 glow = mix(cold, hot, lit) * (0.35 + 1.9 * threads * threads) + mix(hot, vec3(1.0, 0.86, 0.72), 0.5) * pow(threads, 7.0) * lit * 1.5;
      sum += clear * glow * thick * 2.4 / ${shells}.0; clear *= 1.0 - clamp(dust * 0.3 + thick * 0.1, 0.0, 0.9);
    }
    veiled = (1.0 - clear) * near; return sum;
  }`;

/** The whole sky, drawn once into the six sides of a cube: nothing in it moves, and so it can be rich. Stars are not part of it, because they are finer than its dots. */
function paintHeavens(renderer: THREE.WebGLRenderer, detailed: boolean) {
  const size = detailed ? 1280 : 512, target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false });
  const material = new THREE.ShaderMaterial({
    uniforms: { ahead: { value: new THREE.Vector3() }, aside: { value: new THREE.Vector3() }, above: { value: new THREE.Vector3() } }, vertexShader: screenVertex, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: /* glsl */ `varying vec2 at; uniform vec3 ahead, aside, above; ${noise} ${gas(detailed ? 9 : 4)}
      void main() {
        vec2 s = at * 2.0 - 1.0; vec3 w = normalize(ahead + aside * s.x + above * s.y);
        vec3 pole = normalize(vec3(0.42, 0.86, 0.28)), heart = normalize(vec3(0.5, 0.1, -1.0)); float off = dot(w, pole), rough = fbm3(w * 5.0), fine = fbm3(w * 17.0 + rough * 2.0);
        // The Milky Way: a pale glow of stars too faint to tell apart, a bright heart, and lanes of dust that lie before it
        float band = exp(-pow(off * 3.0 + (rough - 0.5) * 0.45, 2.0)), core = exp(-pow(length(w - heart) * 1.5, 2.0));
        float lanes = smoothstep(0.4, 0.66, fbm3(w * vec3(4.0, 10.0, 4.0) + fbm3(w * 7.0) * 1.6)) * exp(-pow(off * 5.5 + (rough - 0.5) * 0.6, 2.0));
        vec3 glow = mix(vec3(0.020, 0.028, 0.052), vec3(0.15, 0.105, 0.075), core) * band * (0.15 + 2.1 * rough * rough) * (0.55 + 0.9 * fine);
        vec3 color = vec3(0.0015, 0.0021, 0.0046) + glow * (1.0 - lanes * 0.9) + vec3(0.03, 0.008, 0.002) * lanes * band * core;
        // Clouds to the left are warm, those to the right are cold, and a small one burns overhead.
        float a, b, c, d; vec3 left = cloudsAt(w, vec3(-0.78, 0.2, -0.72), 0.62, vec3(0.05, 0.09, 0.3), vec3(0.42, 0.085, 0.27), 3.0, a), right = cloudsAt(w, vec3(0.86, 0.2, -0.66), 0.6, vec3(0.025, 0.10, 0.26), vec3(0.06, 0.34, 0.38), 19.0, b);
        vec3 red = cloudsAt(w, vec3(-1.0, 0.05, 0.25), 0.55, vec3(0.14, 0.035, 0.03), vec3(0.42, 0.17, 0.05), 41.0, c), over = cloudsAt(w, vec3(0.15, 0.85, -0.6), 0.5, vec3(0.07, 0.05, 0.25), vec3(0.3, 0.11, 0.3), 63.0, d);
        color = color * (1.0 - 0.7 * max(max(a, b), max(c, d))) + (left + right) * 0.62 + (red + over) * 0.5;
        gl_FragColor = vec4(color, 1.0);
      }`,
  }), quad = new FullScreenQuad(material), before = renderer.getRenderTarget();
  // The sides of a cube picture, and which way is right and up on each of them
  const sides = [[[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]]] as const;
  sides.forEach(([ahead, aside, above], side) => {
    material.uniforms.ahead.value.set(...ahead); material.uniforms.aside.value.set(...aside); material.uniforms.above.value.set(...above);
    renderer.setRenderTarget(target, side);
    quad.render(renderer);
  });
  renderer.setRenderTarget(before);
  material.dispose();
  quad.dispose();
  return target;
}

/** The sky of space: gas and the Milky Way far away, stars of every heat before them, a galaxy, and dust that drifts past the machine. */
export function createHeavens(space: THREE.Object3D, renderer: THREE.WebGLRenderer, detailed: boolean, time: { value: number }) {
  const painted = paintHeavens(renderer, detailed), random = seeded(4711);
  const far = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), new THREE.ShaderMaterial({
    uniforms: { painted: { value: painted.texture } }, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 way; uniform samplerCube painted; void main() { gl_FragColor = vec4(textureCube(painted, normalize(way)).rgb, 1.0); ${finish} }`,
  }));
  far.renderOrder = -5;

  // Few stars are bright and most are faint; they crowd along the Milky Way, and some stand in clusters.
  const many = detailed ? 11000 : 3600, spot = new Float32Array(many * 3), look = new Float32Array(many * 4), at = new THREE.Vector3(), pole = new THREE.Vector3(.42, .86, .28).normalize(), crowds = Array.from({ length: 9 }, () => new THREE.Vector3(random() * 2 - 1, random() * 1.1 - .35, random() * 2 - 1.4).normalize());
  for (let i = 0; i < many; i++) {
    at.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize();
    if (i % 5 < 2) at.addScaledVector(pole, -at.dot(pole) * (1 - random() ** 2 * .7)).normalize();
    else if (i % 23 === 0) { const r = .012 + random() ** 2 * .07, a = random() * 6.283; at.copy(crowds[i % crowds.length]).add(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, Math.sin(a * 2) * r)).normalize(); }
    at.multiplyScalar(1250).toArray(spot, i * 3);
    // Size, heat from red to blue, how strong it shines, and its own twinkle
    const great = random() ** 11;
    look.set([1.15 + great * 4.6, random() ** .8, .16 + .5 * random() ** 3 + great * 5, random() * 6.283], i * 4);
  }
  const points = new THREE.BufferGeometry();
  points.setAttribute("position", new THREE.BufferAttribute(spot, 3));
  points.setAttribute("look", new THREE.BufferAttribute(look, 4));
  const stars = new THREE.Points(points, new THREE.ShaderMaterial({
    ...added, uniforms: { time, tall: { value: 900 } },
    vertexShader: /* glsl */ `attribute vec4 look; uniform float time, tall; varying vec3 tone; varying float great;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); float scale = clamp(tall / 900.0, 0.8, 2.4); great = smoothstep(2.2, 4.5, look.x);
        gl_PointSize = look.x * scale * (1.0 + 2.2 * great);
        vec3 hot = mix(mix(vec3(1.0, 0.48, 0.24), vec3(1.0, 0.85, 0.66), smoothstep(0.0, 0.45, look.y)), vec3(0.58, 0.74, 1.0), smoothstep(0.5, 1.0, look.y));
        // Small pictures, such as those that gather light for the machine, have no room for stars.
        tone = hot * look.z * step(200.0, tall) * (0.9 + 0.1 * sin(time * (1.1 + look.w * 0.5) + look.w * 9.0));
      }`,
    fragmentShader: /* glsl */ `varying vec3 tone; varying float great;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p), disc = exp(-r * r * mix(2.6, 26.0, great)) * (1.0 - smoothstep(0.8, 1.0, r));
        // Only the brightest ones break up into rays.
        vec2 q = abs(p); float rays = (exp(-q.x * 34.0) * exp(-q.y * 4.2) + exp(-q.y * 34.0) * exp(-q.x * 4.2)) * great * (1.0 - smoothstep(0.7, 1.0, r));
        gl_FragColor = vec4(tone * (disc + rays * 0.35), disc * great * 0.5); ${finish}
      }`,
  }));
  const size = new THREE.Vector2();
  stars.onBeforeRender = by => { stars.material.uniforms.tall.value = by.getRenderTarget()?.height ?? by.getDrawingBufferSize(size).y; };
  stars.renderOrder = -4;

  /** A galaxy that has a depth: the light of its arms is gathered along the way through a thin disc, and dust on their inner side takes some of it away. */
  const galaxy = (at3: readonly [number, number, number], wide: number, turn: readonly [number, number, number], arms: number, wound: number, own: number, strength: number) => {
    const steps = detailed ? 12 : 4, it = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...added, side: THREE.DoubleSide, uniforms: { time },
      vertexShader: "varying vec3 here, way; void main() { here = position; way = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `varying vec3 here, way; uniform float time; ${noise}
        void main() {
          vec3 w = normalize(way); w /= max(0.12, abs(w.z)); vec3 sum = vec3(0.0); float clear = 1.0, mark = 0.0, pace = 0.15 / ${steps}.0, from = grainAt(gl_FragCoord.xy), slow = time * 0.0035;
          for (int i = 0; i < ${steps}; i++) {
            vec3 p = here + w * ((float(i) + from) * pace - 0.075); float r = length(p.xy); if (r > 1.0) continue;
            float a = atan(p.y, p.x) - slow, turned = a + log(r + 0.04) * ${wound.toFixed(2)}; vec2 q = vec2(cos(a), sin(a)) * r; float lump = fbm3(vec3(q * 6.0, ${own.toFixed(1)})), fine = noise3(vec3(q * 34.0, p.z * 30.0 + ${own.toFixed(1)}));
            float wave = cos(${arms}.0 * turned + (lump - 0.5) * 2.6), arm = pow(0.5 + 0.5 * wave, 2.4), lane = pow(0.5 + 0.5 * cos(${arms}.0 * turned + 0.95 + (lump - 0.5) * 3.4), 7.0), flat_ = exp(-pow(p.z / (0.014 + 0.05 * exp(-r * 6.0)), 2.0));
            float edgeFade = 1.0 - smoothstep(0.55, 0.97, r + (lump - 0.5) * 0.22), disc = exp(-r * 2.3) * edgeFade;
            // An old and yellow heart, blue young stars along the arms, and red gas where more of them are born
            vec3 light = vec3(1.0, 0.76, 0.48) * exp(-dot(p, p) * 130.0) * 1.9 + vec3(1.0, 0.7, 0.48) * exp(-r * 8.5) * flat_ * 0.75 + mix(vec3(0.82, 0.66, 0.62), vec3(0.36, 0.56, 1.0), smoothstep(0.08, 0.5, r)) * disc * flat_ * (0.2 + 5.2 * arm * (0.1 + lump * lump * 1.7)) * (0.6 + 0.8 * fine);
            float born = smoothstep(0.73, 0.86, noise3(vec3(q * 21.0, ${own.toFixed(1)}))) * arm * disc * flat_; light += vec3(1.0, 0.25, 0.42) * born * 2.6;
            float dark = lane * flat_ * smoothstep(0.05, 0.16, r) * edgeFade * (0.3 + lump * 1.3); sum += clear * light; clear *= 1.0 - clamp(dark * ${(4.4 / steps).toFixed(3)}, 0.0, 0.9);
          }
          sum *= ${(12 / steps).toFixed(2)};
          // Clusters in the arms, large enough to be seen one by one
          vec2 q = here.xy * mat2(cos(slow), -sin(slow), sin(slow), cos(slow)); float r = length(q), turned = atan(q.y, q.x) + log(r + 0.04) * ${wound.toFixed(2)}, arm = pow(0.5 + 0.5 * cos(${arms}.0 * turned), 2.0);
          for (int k = 0; k < 2; k++) { vec2 g = q * (k == 0 ? 42.0 : 88.0), c = floor(g), f = fract(g) - 0.5; float h = hash13(vec3(c, ${own.toFixed(1)} + float(k))); f -= (vec2(hash13(vec3(c, 3.0)), hash13(vec3(c, 5.0))) - 0.5) * 0.6; sum += mix(vec3(0.6, 0.78, 1.0), vec3(1.0, 0.82, 0.6), step(0.8, hash13(vec3(c, 8.0)))) * step(0.72, h) * exp(-dot(f, f) * 60.0) * (h - 0.7) * 9.0 * (0.12 + arm) * (k == 0 ? 1.0 : 0.55); }
          // Nothing of it is left at the edge of its sheet, neither light nor shine.
          float edgeFade = 1.0 - smoothstep(0.72, 1.0, length(here.xy)); sum *= edgeFade * edgeFade * ${strength.toFixed(2)};
          mark = clamp(dot(sum, vec3(0.3)) - 0.35, 0.0, 0.6) * edgeFade;
          gl_FragColor = vec4(sum, mark); ${finish}
        }`,
    }));
    it.position.set(...at3); it.rotation.set(...turn); it.scale.setScalar(wide); it.renderOrder = -3;
    return it;
  };
  const shown: THREE.Object3D[] = [far, stars, galaxy([-345, 262, -760], 230, [-.95, .35, .3], 2, 3.3, 2, .36), galaxy([520, 330, -620], 64, [-1.2, -.5, -.6], 3, 2.6, 9, .3), galaxy([-700, 60, 60], 90, [.3, 1.1, .2], 2, 2.9, 23, .32)];

  // Dust between the machine and the planets, lit by the sun, which shows how deep the room is as soon as the player looks around it
  const grains = detailed ? 620 : 200, flake = new Float32Array(grains * 3), kind = new Float32Array(grains * 2);
  for (let i = 0; i < grains; i++) { flake.set([(random() - .5) * 190, (random() - .5) * 110, -8 - random() * 120], i * 3); kind.set([.05 + random() ** 4 * .2, random()], i * 2); }
  const drift = new THREE.BufferGeometry();
  drift.setAttribute("position", new THREE.BufferAttribute(flake, 3));
  drift.setAttribute("kind", new THREE.BufferAttribute(kind, 2));
  const dust = new THREE.Points(drift, new THREE.ShaderMaterial({
    ...added, uniforms: { time, tall: stars.material.uniforms.tall },
    vertexShader: /* glsl */ `attribute vec2 kind; uniform float time, tall; varying float much;
      void main() {
        vec3 p = position; p.x = mod(p.x + 95.0 + time * (0.25 + kind.y * 0.5), 190.0) - 95.0; p.y += sin(time * 0.13 + kind.y * 40.0) * 2.0;
        vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float size = kind.x * projectionMatrix[1][1] * tall * 0.5 / -v.z; gl_PointSize = max(1.0, size);
        much = step(200.0, tall) * min(1.0, size) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(time * (0.4 + kind.y) + kind.y * 90.0), 3.0)) * smoothstep(95.0, 70.0, abs(p.x));
      }`,
    fragmentShader: `varying float much; void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float soft = 1.0 - smoothstep(0.1, 1.0, length(p)); gl_FragColor = vec4(vec3(1.0, 0.9, 0.76) * soft * much * 0.42, 0.0); ${finish} }`,
  }));
  shown.push(dust);
  for (const each of shown) { each.frustumCulled = each === far || each === stars || each === dust ? false : true; each.userData.moves = each.userData.unlit = true; each.updateMatrix(); space.add(each); }
  return { dispose() { painted.dispose(); } };
}
