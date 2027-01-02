import * as THREE from "three";
import { body, join, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { groundAt } from "@/features/perabel/solo/blocks/arcade/winter/land";
import { shown, winterLight, type Winter } from "@/features/perabel/solo/blocks/arcade/winter/night";

/** How long the deer needs to come, to look at the light in the window, and to go, in seconds */
const WAY = { comes: 7, looks: 5, goes: 8 } as const, WHOLE = WAY.comes + WAY.looks + WAY.goes;
const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** A stag that steps out of the woods, stops, looks at the house, and goes on. */
export function createDeer(parent: THREE.Object3D, winter: Winter, { from, rest, to, z, size }: { from: number; rest: number; to: number; z: number; size: number }) {
  const fur = new THREE.ShaderMaterial({ uniforms: winter, vertexShader: "varying vec3 here, out_, own; void main() { vec4 p = modelMatrix * vec4(position, 1.0); here = p.xyz; own = position; out_ = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `varying vec3 here, out_, own; ${winterLight} void main() { vec3 n = normalize(out_); vec3 tone = mix(vec3(0.40, 0.25, 0.15), vec3(0.72, 0.62, 0.50), smoothstep(0.1, -0.5, n.y)) * (0.75 + 0.5 * noise3(own * vec3(9.0, 14.0, 14.0))); gl_FragColor = vec4(throughAir(litOutside(tone, n, here) * 1.25, here), 1.0);
      ${shown}
      }` });
  const stag = new THREE.Group(), add = (shape: THREE.BufferGeometry, on: THREE.Object3D) => { const mesh = new THREE.Mesh(shape, fur); mesh.userData.moves = true; mesh.userData.mirrored = 0; on.add(mesh); return mesh; };
  add(stem([[-1.45, 2.75, 0], [-1, 2.95, 0], [0, 2.85, 0], [.95, 3, 0], [1.4, 3.15, 0]], t => .18 + .5 * Math.sin(Math.PI * (.1 + t * .82)) ** .8, 26, 16), stag);
  add(stem([[-1.4, 2.95, 0], [-1.68, 2.9, 0], [-1.78, 2.6, 0]], t => .13 * (1 - t * .6), 8, 8), stag);
  const neck = new THREE.Group(); neck.position.set(1.25, 3.2, 0); stag.add(neck);
  add(stem([[-.1, -.15, 0], [.35, .65, 0], [.7, 1.35, 0]], t => .42 - .2 * t, 14, 12), neck);
  const head = new THREE.Group(); head.position.set(.72, 1.4, 0); neck.add(head);
  add(stem([[-.14, .06, 0], [.2, .06, 0], [.6, -.1, 0], [.86, -.2, 0]], t => .1 + .15 * Math.sin(Math.PI * (.25 + t * .62)), 16, 12), head);
  const horns: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    horns.push(stem([[-.1, .2, s * .1], [-.3, .7, s * .42], [-.1, 1.25, s * .66], [.18, 1.7, s * .56]], t => .055 * (1 - t * .7), 18, 6));
    for (const [x, y, w, dx, dy] of [[-.28, .62, .38, .36, .2], [-.18, 1.05, .6, .36, .28], [-.05, 1.35, .66, -.3, .34]]) horns.push(stem([[x, y, s * w], [x + dx * .6, y + dy * .5, s * (w + .05)], [x + dx, y + dy, s * (w + .04)]], t => .035 * (1 - t * .8), 8, 5));
    horns.push(body([[-.12, .2, .06, .05, 0], [-.3, .3, .1, .04, 0], [-.52, .34, .02, .02, 0]], 8, 8).translate(0, 0, s * .24));
  }
  add(join(horns), head);
  const legs = [[1.02, .22, 0], [1.02, -.22, Math.PI], [-1.1, .24, Math.PI * .9], [-1.1, -.24, -Math.PI * .1]].map(([x, w, phase], i) => {
    const hip = new THREE.Group(), knee = new THREE.Group(); hip.position.set(x, 2.75, w); knee.position.y = -1.3; hip.add(knee); stag.add(hip);
    add(stem([[0, .1, 0], [0, -.6, 0], [0, -1.3, 0]], t => (i > 1 ? .26 : .2) * (1 - t * .62), 10, 8), hip); add(stem([[0, 0, 0], [0, -.75, 0], [.04, -1.45, 0]], t => .075 + .03 * t * t, 8, 8), knee);
    return { hip, knee, phase };
  });
  stag.scale.setScalar(size); stag.visible = false; stag.rotation.y = to < rest ? Math.PI : 0; parent.add(stag);
  let at: number = WHOLE;
  return {
    call() { if (at >= WHOLE) at = 0; },
    step(seconds: number) {
      if (at >= WHOLE) return false;
      at += seconds; stag.visible = at < WHOLE;
      const first = smooth(at / WAY.comes), last = Math.max(0, at - WAY.comes - WAY.looks) / WAY.goes, x = from + (rest - from) * (at < WAY.comes ? 1 - (1 - at / WAY.comes) ** 1.5 : 1) + (to - rest) * last ** 1.3, stands = smooth((at - WAY.comes + .8) / .8) * (1 - smooth((at - WAY.comes - WAY.looks) / .8)), looks = smooth((at - WAY.comes) / 1.2) * (1 - smooth((at - WAY.comes - WAY.looks + 1) / 1));
      stag.position.set(x, groundAt(x, z) - .25, z); const pace = x / size * 1.5;
      for (const { hip, knee, phase } of legs) { const s = Math.sin(pace + phase); hip.rotation.z = s * .42 * (1 - stands); knee.rotation.z = -Math.max(0, Math.cos(pace + phase)) * .8 * (1 - stands); }
      stag.position.y += Math.abs(Math.sin(pace)) * .12 * (1 - stands); neck.rotation.z = -.16 + .2 * looks + .05 * Math.sin(pace) * first * (1 - stands); head.rotation.y = looks * (to < rest ? 1.25 : -1.25);
      return true;
    },
  };
}
