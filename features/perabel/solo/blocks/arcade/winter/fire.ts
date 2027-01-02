import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import type { Place3 } from "@/features/perabel/games/table/stage/shapes";
import { added } from "@/features/perabel/solo/blocks/arcade/heavens";
import { shown } from "@/features/perabel/solo/blocks/arcade/winter/night";

/** A fire of logs: tongues that never repeat, sparks that the draught carries up, and steam from a cup near it. All of it turns to the player. */
export function createFire(hearth: THREE.Object3D, time: { value: number }, detailed: boolean) {
  const uniforms = { time, /** How much brighter and higher it burns than usual */ heat: { value: 0 }, /** To which side the sparks were pushed */ lean: { value: 0 }, /** How many sparks rise */ rising: { value: .3 } };
  const mark = (object: THREE.Object3D, order: number) => { object.userData.moves = object.userData.unlit = true; object.userData.mirrored = 0; object.renderOrder = order; object.frustumCulled = false; object.raycast = () => undefined; hearth.add(object); };
  for (let i = 0; i < (detailed ? 3 : 2); i++) {
    const flame = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 12.4).translate(0, 6.2, 0), new THREE.ShaderMaterial({ uniforms, ...added, side: THREE.DoubleSide,
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `uniform float time, heat, lean; varying vec2 at; ${noise}
        void main() {
          float own = ${(i * 7.3).toFixed(1)}, y = at.y, t = time * (1.35 + 0.2 * ${i}.0); vec2 p = vec2((at.x - 0.5) * 2.0, y); p.x -= lean * y * y * 0.35;
          // The draught bends the tongues more the higher they reach, and each place on the logs burns higher or lower for a while.
          p.x += (noise3(vec3(p.x * 1.6, y * 2.3 - t * 1.25, t * 0.35 + own)) - 0.5) * 0.95 * y + (noise3(vec3(p.x * 4.5, y * 6.0 - t * 2.6, own)) - 0.5) * 0.24 * y;
          float tall = (0.40 + 0.46 * noise3(vec3(p.x * 2.1 + own, t * 0.55, own)) + 0.16 * noise3(vec3(p.x * 5.0, t * 1.5, own + 3.0))) * (1.0 + 0.34 * heat) * (1.0 - 0.72 * p.x * p.x);
          float eaten = fbm3(vec3(p.x * 3.4, y * 2.5 - t * 1.7, t * 0.45 + own)), h = (tall - y) / max(tall, 0.05), body = h + (eaten - 0.5) * 1.35, a = smoothstep(0.06, 0.42, body) * smoothstep(1.02, 0.78, abs(p.x)), hot = smoothstep(0.35, 1.15, body + (1.0 - abs(p.x)) * 0.22);
          vec3 color = mix(vec3(0.95, 0.13, 0.015), vec3(1.9, 0.72, 0.10), smoothstep(0.05, 0.55, hot)); color = mix(color, vec3(2.5, 1.9, 0.85), smoothstep(0.55, 1.0, hot)); color = mix(color, vec3(0.20, 0.32, 1.1), exp(-y * 20.0) * 0.4);
          gl_FragColor = vec4(color * a * smoothstep(0.0, 0.06, y) * (0.5 + 0.35 * heat) * ${(1 - i * .26).toFixed(2)}, 0.0);
          ${shown}
        }` }));
    flame.position.set((i - 1) * .7, 1.5, .2 + i * .6); flame.rotation.y = (i - 1) * .1; mark(flame, 1 + i);
  }
  const many = detailed ? 90 : 34, seeds = new Float32Array(many * 3); for (let i = 0; i < seeds.length; i++) seeds[i] = (Math.sin(i * 78.233 + 1.7) * 43758.5453 % 1 + 1) % 1;
  const sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(seeds, 3)), new THREE.ShaderMaterial({ uniforms: { ...uniforms, tall: { value: 900 } }, ...added,
    vertexShader: /* glsl */ `uniform float time, heat, lean, rising, tall; varying vec3 tone;
      void main() { vec3 s = position; float pace = 0.28 + 0.34 * s.x, u = fract(s.y + time * pace), round_ = floor(s.y + time * pace), own = fract(s.z + round_ * 0.618), there = step(s.x * 0.98, rising + heat * 0.5);
        vec3 at = vec3((own - 0.5) * 8.0 * (1.0 - 0.3 * u) + sin(u * 9.0 + own * 30.0) * 0.7 * u + lean * u * 4.0, 2.0 + u * (8.0 + 5.0 * own + heat * 3.0), 1.2 + s.x * 2.6 + sin(u * 7.0 + own * 12.0) * 0.4);
        tone = mix(vec3(3.0, 1.7, 0.5), vec3(1.2, 0.16, 0.02), smoothstep(0.1, 0.85, u)) * there * smoothstep(0.0, 0.06, u) * smoothstep(1.0, 0.6, u) * (0.6 + 0.4 * sin(time * 17.0 + own * 90.0)); vec4 p = modelViewMatrix * vec4(at, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(projectionMatrix[1][1] * tall * (0.10 + 0.12 * own) / -p.z, 1.5, 9.0); }`,
    fragmentShader: `varying vec3 tone; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(tone * smoothstep(1.0, 0.0, d), 0.0);
      ${shown}
      }` }));
  mark(sparks, 4);
  return { ...uniforms };
}
export type Fire = ReturnType<typeof createFire>;

/** Steam over the cocoa. A turn of the block twists its strands. */
export function createCocoaSteam(parent: THREE.Object3D, time: { value: number }, at: Place3) {
  const twist = { value: 0 }, stir = { value: 0 };
  const steam = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 8.4).translate(0, 4.2, 0), new THREE.ShaderMaterial({ uniforms: { time, twist, stir }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: "varying vec2 at; void main() { at = vec2((uv.x - 0.5) * 2.0, uv.y); vec3 foot = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec2 to = normalize(cameraPosition.xz - foot.xz); gl_Position = projectionMatrix * viewMatrix * vec4(foot + vec3(to.y, 0.0, -to.x) * position.x + vec3(0.0, position.y, 0.0), 1.0); }",
    fragmentShader: /* glsl */ `varying vec2 at; uniform float time, twist, stir; ${noise}
      void main() { float y = at.y, t = time * 0.42, all = 0.0;
        for (int i = 0; i < 3; i++) { float k = float(i), own = k * 7.3, way = (k - 1.0) * 0.16 * (0.5 + y) + (noise3(vec3(y * 2.4 - t, own, t * 0.3)) - 0.5) * (0.2 + 1.3 * y) * (1.0 + stir);
          // Strands that are twisted wind around each other like a screw.
          way = mix(way, sin(y * 11.0 - time * 3.4 * sign(twist) + k * 2.094) * (0.10 + 0.34 * y), min(1.0, abs(twist))); float wide = mix(0.05, 0.40, y * y * 0.8 + 0.2 * y), d = (at.x * 0.9 - way) / wide, curl = noise3(vec3(d * 1.3 + own, y * 5.0 - t * 2.2, t * 0.6 + k));
          all += (exp(-d * d * 1.7) * 0.34 + exp(-pow(abs(d + (curl - 0.5) * 2.0) - 0.8, 2.0) * mix(46.0, 7.0, y)) * 0.5) * smoothstep(0.18, 0.72, curl) * mix(1.0, 0.42, y); }
        gl_FragColor = vec4(vec3(1.0, 0.80, 0.62), clamp(all * smoothstep(0.0, 0.06, y) * pow(1.0 - y, 1.3) * smoothstep(1.0, 0.7, abs(at.x)) * (0.5 + 0.3 * stir), 0.0, 0.8));
        ${shown}
      }` }));
  steam.position.set(...at); steam.userData.moves = steam.userData.unlit = true; steam.userData.mirrored = 0; steam.renderOrder = 3; steam.frustumCulled = false; steam.raycast = () => undefined; parent.add(steam);
  return { twist, stir };
}
