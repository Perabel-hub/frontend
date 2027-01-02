import * as THREE from "three";
import { group, tube } from "@/features/perabel/games/table/stage/shapes";
import { bends } from "@/features/perabel/solo/blocks/arcade/dolphin";
import type { Giant } from "@/features/perabel/solo/blocks/arcade/lagoon/shoals";
import { fin, join } from "@/features/perabel/solo/blocks/arcade/models";
import { whaleShape } from "@/features/perabel/solo/blocks/arcade/whale";

/** How long a whale needs to pass, in seconds, and how far to both sides its way goes */
export const PASS = 15, FAR = 150;
/** A ray as wide as a house: a flat body that runs out into wings, two lobes before its mouth, and a tail like a whip */
function mantaShape() {
  const wing = new THREE.PlaneGeometry(2, 2, 44, 72).rotateX(-Math.PI / 2), at = wing.getAttribute("position");
  for (let i = 0; i < at.count; i++) { const u = at.getZ(i), x = at.getX(i), w = Math.abs(u), front = 1.25 - .15 * w - 1.15 * w ** 2.2 + .1 * Math.exp(-((w - .2) ** 2) * 90), rear = -1.15 + .95 * Math.sin(Math.min(1, w * 1.15) * 1.57) - 1.02 * w ** 3, thick = .3 * Math.exp(-w * 4.2) + .05 * (1 - w); at.setXYZ(i, THREE.MathUtils.lerp(rear, front, (x + 1) / 2), thick * (1 - x * x) ** .6, u * 2.7); }
  const under = wing.clone(), low = under.getAttribute("position"); for (let i = 0; i < low.count; i++) low.setY(i, -low.getY(i) * .7); const index = under.index!; for (let i = 0; i < index.count; i += 3) { const a = index.getX(i); index.setX(i, index.getX(i + 1)); index.setX(i + 1, a); }
  return join([wing, under, tube([[-1.1, .04, 0], [-2.2, .07, .06], [-3.7, .02, -.1]], .028), ...[-1, 1].map(s => fin([[1.2, 0, s * .36, .92, 0, s * .3, .12], [1.45, -.04, s * .36, 1.2, -.05, s * .28, .09], [1.72, -.12, s * .26, 1.56, -.13, s * .2, .03]], 12, 12))]);
}
/** What is so large that it comes only for great moments: a whale with its calves, and a giant ray */
export function createGiants(parent: THREE.Object3D, detailed: boolean) {
  const shape = whaleShape(detailed ? .8 : .5), narrow = innerWidth < innerHeight;
  const whales = [1, .5, .36].map((much, i) => {
    const skin = new THREE.MeshPhysicalMaterial({ color: 0xc4d4de, vertexColors: true, roughness: .5, clearcoat: 0 }); skin.userData.alive = 3; const { bend, beat } = bends(skin, "whale"), root = group(parent, [0, 0, 0]), mesh = new THREE.Mesh(shape, skin);
    mesh.scale.setScalar(5.4 * much * (narrow ? .7 : 1)); mesh.frustumCulled = false; mesh.userData.moves = root.userData.moves = true; root.add(mesh); root.position.y = -900; return { much, root, mesh, bend, beat, at: { at: new THREE.Vector3(0, 0, 0), wide: 34 * much, here: false } as Giant, late: i * 1.1 };
  });
  const flap = { value: 0 }, coat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55, side: THREE.DoubleSide }), ray = group(parent, [0, 0, 0]);
  coat.userData.own = true; coat.customProgramCacheKey = () => "manta"; coat.onBeforeCompile = shader => {
    shader.uniforms.flap = flap; shader.vertexShader = `uniform float flap; varying vec3 vFlat;\n${shader.vertexShader}`.replace("#include <begin_vertex>", "vec3 transformed = position; vFlat = position; float out_ = abs(position.z) / 2.7; transformed.y += (sin(flap - out_ * 1.5 + position.x * 0.3) * 0.95 + 0.12) * out_ * out_; transformed.z *= 1.0 - 0.1 * out_ * abs(sin(flap - out_));");
    shader.fragmentShader = `varying vec3 vFlat;\n${shader.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
      { float w = abs(vFlat.z), up = inverseTransformDirection(normalize(vNormal), viewMatrix).y * (gl_FrontFacing ? 1.0 : -1.0), patchy = smoothstep(0.34, 0.1, length((vec2(vFlat.x - 0.62 + w * 0.25, w - 0.62)) * vec2(1.0, 0.55))); vec3 back = mix(vec3(0.045, 0.075, 0.105), vec3(0.62, 0.68, 0.70), patchy); vec3 belly = mix(vec3(0.84, 0.87, 0.86), vec3(0.20, 0.24, 0.27), smoothstep(1.5, 2.6, w + max(0.0, -vFlat.x) * 0.5));
        float spots = step(0.93, fract(sin(dot(floor(vFlat.xz * 9.0), vec2(12.98, 78.23))) * 43758.5)) * step(vFlat.x, 0.2) * step(w, 0.9); belly *= 1.0 - 0.75 * spots; for (int i = 0; i < 5; i++) belly *= 1.0 - 0.6 * smoothstep(0.035, 0.0, abs(vFlat.x - 0.62 + float(i) * 0.13)) * smoothstep(0.1, 0.16, w) * smoothstep(0.42, 0.34, w); diffuseColor.rgb = mix(belly, back, smoothstep(-0.15, 0.15, up)); }`);
  };
  const manta = new THREE.Mesh(mantaShape(), coat), rayAt: Giant = { at: new THREE.Vector3(), wide: 17, here: false }; manta.scale.setScalar(narrow ? 4 : 6.4); manta.frustumCulled = false; manta.userData.moves = ray.userData.moves = true; ray.add(manta); ray.position.y = -900;
  let t = Infinity, side = 1, many = 1, glide = Infinity, from = 1, drawn = 0;
  return {
    /** What the fish keep away from */ giants: [...whales.map(({ at }) => at), rayAt] as readonly Giant[],
    /** A whale passes behind the board, or a whole family. */
    whale(family: boolean) { if (t < PASS + 2) return; t = 0; side = Math.random() < .5 ? -1 : 1; many = family ? 3 : 1; },
    ray() { if (glide < 13) return; glide = 0; from = Math.random() < .5 ? -1 : 1; },
    /** Returns whether one of them is on its way. */
    step(seconds: number) {
      // They are drawn far below at first, so that nothing has to be prepared in the middle of a game.
      if (drawn < 4 && ++drawn === 4) { for (const { root, at } of whales) root.visible = at.here; ray.visible = rayAt.here; }
      if (t < PASS + 4) {
        t += seconds;
        for (const [i, { much, root, mesh, bend, beat, at, late }] of whales.entries()) {
          const u = (t - late) / PASS, here = i < many && u > 0 && u < 1; root.visible = at.here = here; if (!here) continue;
          // It comes out of the blue, passes behind the board a little nearer, and sinks away again.
          const x = (u * 2 - 1) * FAR * side, near = Math.sin(Math.PI * u), stroke = t * 1.25 / Math.sqrt(much) + i; root.position.set(x - side * i * 17, 10 + near * 5 - i * 7 + Math.sin(stroke - 1.2) * .9, -88 + near * 36 + i * 8); root.rotation.set(0, side > 0 ? Math.cos(Math.PI * u) * .22 : Math.PI + Math.cos(Math.PI * u) * -.22, 0);
          mesh.rotation.set(side * near * .2, 0, Math.cos(Math.PI * u) * .1 + Math.sin(stroke) * .035); bend.value = .012 + Math.sin(stroke - .5) * .018; beat.value = Math.sin(stroke) * .34; at.at.copy(root.position);
        }
      }
      if (glide < 13) {
        glide += seconds; const u = glide / 13; ray.visible = rayAt.here = u < 1; flap.value += seconds * 2.1;
        const a = u * Math.PI; ray.position.set(-Math.cos(a) * 92 * from, 9 + Math.sin(a * 2) * 4, -62 + Math.sin(a) * 30); ray.rotation.set(0, Math.atan2(-Math.cos(a) * 30, Math.sin(a) * 92 * from), 0); manta.rotation.set(from * Math.sin(a) * .42, 0, Math.cos(a * 2) * .12); rayAt.at.copy(ray.position);
      }
      return t < PASS + 4 || glide < 13;
    },
  };
}
export type Giants = ReturnType<typeof createGiants>;
