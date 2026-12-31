import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { createPuffs } from "@/features/perabel/solo/blocks/arcade/puffs";
import { beach, SUN, WATER } from "@/features/perabel/solo/blocks/arcade/ocean";

/** How long a great wave takes, when it breaks, and when it has fallen onto the shore, in seconds. */
const LONG = 5.4, BREAKS = 1.25, FALLEN = 2.35;
const WIDE = 420, HIGH = 21, FROM = -190, SHORE = -27;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
/** Where the wave is and how it stands, so many seconds after it was called. */
function stand(t: number) {
  const run = clamp(t / FALLEN, 0, 1);
  return { z: lerp(FROM, SHORE, 1 - (1 - run) ** 1.7), high: smoothstep(t, 0, BREAKS) * (1 - smoothstep(t, FALLEN - .35, FALLEN + .5)), curl: smoothstep(t, BREAKS - .55, FALLEN - .1) };
}

/** A great wave: it rises out at sea, bends over, breaks, and its foam runs up the beach. */
export function createTide(sea: THREE.Object3D, detailed: boolean) {
  const u = { time: { value: 0 }, high: { value: 0 }, curl: { value: 0 }, foam: { value: 0 }, sun: { value: SUN } };
  const net = new THREE.PlaneGeometry(WIDE, 1, detailed ? 200 : 120, detailed ? 56 : 34);
  const wall = new THREE.Mesh(net, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, side: THREE.DoubleSide,
    // Along `uv.y` it goes from the back of the wave over its top to the lip that falls forward.
    vertexShader: /* glsl */ `
      uniform float time, high, curl; varying vec3 spot, up; varying vec2 on; varying float lift;
      vec3 shape(float x, float v) {
        // It is highest in the middle, bends a little, and breaks there first.
        float side = x / ${(WIDE / 2).toFixed(1)}, tall = high * (1.0 - 0.45 * side * side) * (1.0 + 0.07 * sin(x * 0.07 + time) + 0.04 * sin(x * 0.19 - time * 1.7)), own = clamp(curl * 1.25 - abs(side) * 0.3 + 0.08 * sin(x * 0.11), 0.0, 1.0);
        float back = min(v / 0.42, 1.0), over = max(v - 0.42, 0.0) / 0.58;
        vec2 p = vec2(mix(-52.0, 0.0, back), tall * pow(back * back * (3.0 - 2.0 * back), 1.25));
        // The front: a steep face at first, then a lip that rolls round.
        vec2 face = vec2(9.0 * over * (1.0 - 0.35 * over), tall * (1.0 - over * over * (3.0 - 2.0 * over)));
        float turn = over * 3.7 - 0.25, r = tall * 0.44;
        vec2 lip = vec2(r * (sin(turn) + 0.25) * 1.25 + over * 3.0, tall - r * (1.0 - cos(turn)) * 0.92);
        p = mix(p, mix(face, lip, own), step(0.42, v));
        return vec3(x, p.y, p.x - side * side * 34.0);
      }
      void main() {
        float v = uv.y; on = vec2(position.x, v);
        vec3 p = shape(position.x, v), dx = shape(position.x + 0.8, v) - p, dv = v < 0.99 ? shape(position.x, v + 0.01) - p : p - shape(position.x, v - 0.01);
        up = normalize(mat3(modelMatrix) * cross(dv, dx)); lift = p.y;
        vec4 w = modelMatrix * vec4(p, 1.0); spot = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float time, high, curl, foam; uniform vec3 sun; varying vec3 spot, up; varying vec2 on; varying float lift; ${noise}
      void main() {
        vec3 to = normalize(cameraPosition - spot), n = normalize(up);
        if (dot(n, to) < 0.0) n = -n;
        // Water is drawn up the face in long streaks.
        float along = on.y * 26.0 - time * 5.0, streak = noise3(vec3(on.x * 0.55, along * 0.32, 1.0)) * 0.6 + noise3(vec3(on.x * 1.5, along * 0.6, 4.0)) * 0.4;
        n = normalize(n + (vec3(streak, noise3(vec3(on.x * 0.4, along * 0.5, 8.0)), 0.5) - 0.5) * 0.5);
        float share = clamp(lift / max(high, 0.1), 0.0, 1.0), front = smoothstep(0.40, 0.46, on.y);
        // The top is thin, and the sky shines through it.
        vec3 color = mix(vec3(0.0, 0.17, 0.30), vec3(0.02, 0.46, 0.50), smoothstep(0.0, 0.75, share));
        color = mix(color, vec3(0.16, 0.80, 0.70), smoothstep(0.55, 1.0, share) * 0.75) * (0.78 + 0.4 * streak);
        float glance = 0.03 + 0.7 * pow(1.0 - max(dot(n, to), 0.0), 4.0);
        color = mix(color, vec3(0.60, 0.82, 0.90), glance);
        color += vec3(1.0, 0.93, 0.78) * pow(max(dot(reflect(-to, n), sun), 0.0), 90.0) * 2.0;
        // White along the edge that falls, in lines down the face, and at last everywhere.
        float fine = noise3(vec3(on.x * 1.1, on.y * 30.0 - time * 6.0, time)) * 0.55 + noise3(vec3(on.x * 2.7, on.y * 70.0 - time * 9.0, time)) * 0.45;
        float white = smoothstep(0.86 - curl * 0.12, 1.0, on.y + fine * 0.12) + smoothstep(0.66, 0.86, streak) * front * 0.55 + smoothstep(0.93, 1.0, share) * smoothstep(0.35, 0.6, fine) * 0.7;
        white = clamp(white + foam * smoothstep(0.15, 0.65, fine + foam * 0.6), 0.0, 1.0);
        color = mix(color, vec3(0.90, 0.96, 0.98) * (0.72 + 0.38 * fine), white);
        // It has no edge where it comes out of the sea.
        float cover = smoothstep(0.2, 2.6, lift) * mix(0.93, 1.0, white) * smoothstep(${(WIDE / 2).toFixed(1)}, ${(WIDE / 2 - 60).toFixed(1)}, abs(on.x)) * (1.0 - smoothstep(0.75, 1.0, foam) * smoothstep(0.3, 0.7, 1.0 - fine));
        gl_FragColor = vec4(color, cover);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  wall.position.y = WATER - .6;
  wall.frustumCulled = wall.visible = false;
  wall.userData.moves = true;
  sea.add(wall);
  // Clouds of fine drops over its edge and where it falls
  const spray = createPuffs(sea, detailed ? 230 : 110, { rise: -9, drag: 1.1, swirl: 10, firm: 0, light: 0xffffff, shadow: 0xa9d3e2 }), white = new THREE.Color(.95, 1.03, 1.06);
  let t = LONG, thrown = 0;
  return {
    /** How far the sea stands above its usual height near the shore. */
    swash: 0,
    call() { if (t > FALLEN) { t = 0; thrown = 0; } },
    step(passed: number) {
      const sprayed = spray.step(passed);
      if (t >= LONG) { this.swash = 0; return sprayed; }
      t = Math.min(LONG, t + passed);
      const { z, high, curl } = stand(t);
      wall.visible = high > .01;
      wall.position.z = z;
      u.time.value = t;
      u.high.value = high * HIGH;
      u.curl.value = curl;
      u.foam.value = smoothstep(t, FALLEN - .5, FALLEN + .4);
      // The sea draws back before the wave, runs up the beach after it, and slowly leaves again.
      this.swash = -.9 * smoothstep(t, .3, 1.3) * (1 - smoothstep(t, 1.5, 2.1)) + 2.15 * smoothstep(t, 1.9, 2.9) * (1 - smoothstep(t, 3.1, LONG));
      const many = detailed ? 95 : 48;
      for (thrown += t > BREAKS - .1 && t < FALLEN + .35 ? passed * many : 0; thrown >= 1; thrown--) {
        const fell = t > FALLEN - .3, x = (Math.random() - .5) * 130, y = fell ? beach(x, z + 8) + 2.4 : WATER + high * HIGH * (.82 + Math.random() * .2);
        spray.add({
          x, y, z: z - x * x / WIDE / WIDE * 136 + (fell ? 8 + Math.random() * 6 : 2 + curl * 9), vx: (Math.random() - .5) * 9, vy: fell ? 9 + Math.random() * 13 : 4 + Math.random() * 6, vz: fell ? 6 + Math.random() * 8 : 10,
          size: fell ? 1.6 + Math.random() * 2.2 : .9 + Math.random() * 1.3, grown: 2.4, wait: 0, life: .7 + Math.random() * .7, thick: fell ? .62 : .5, tone: white,
        });
      }
      return true;
    },
  };
}
