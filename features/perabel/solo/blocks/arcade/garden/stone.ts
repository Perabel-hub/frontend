import * as THREE from "three";
import { box, lathe, rod, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { dent, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { WATER } from "@/features/perabel/solo/blocks/arcade/garden/ground";
import type { Batch } from "@/features/perabel/solo/blocks/arcade/outdoors/batch";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";

/** Finishes of whatever was built in the garden. Each of them grows old from its place in the world: rain runs down, moss sits on top and in the shade, and what stands at the water is wet. */
export function createFinishes(outdoors: Outdoors, base: number) {
  const level = (base + WATER).toFixed(1), flat = "vec3 side = abs(n); vec2 q = side.y > 0.7 ? p.xz : side.x > side.z ? p.zy : p.xy;";
  const wood = (key: string, more = "") => outdoors.paint(key, {
    tinted: true, grained: true,
    look: /* glsl */ `float own = vGrain.w * 61.0; vec3 g = vec3(vGrain.x * 0.09, vGrain.yz + own); float rings = noise3(vec3(g.x, g.yz * 1.9 + noise3(vec3(g.x * 2.0, g.yz * 0.5)) * 1.8)), fibre = noise3(vec3(vGrain.x * 0.5, g.yz * 6.5)), old = noise3(p * 0.16 + own);
      tone *= (0.62 + 0.5 * rings) * (0.78 + 0.44 * fibre); float split = smoothstep(0.72, 0.8, noise3(vec3(vGrain.x * 0.14, g.yz * 3.4 + 4.0))); tone *= 1.0 - 0.62 * split; tone = mix(tone, vec3(dot(tone, vec3(0.33))) * vec3(1.06, 1.0, 0.94), smoothstep(0.45, 0.75, old) * 0.5); bumps = rings * 0.07 + fibre * 0.04 - split * 0.1; rough = 0.7;
      float damp = smoothstep(3.6, 0.2, p.y - (${level}) + noise3(p) * 1.4); tone = mix(tone, tone * vec3(0.55, 0.62, 0.45), damp); wet = damp * 0.7; ${more}`,
  });
  return {
    /** Granite: crystals of three colours, worn edges, moss in every hollow */
    granite: outdoors.paint("granite", {
      tinted: true,
      look: /* glsl */ `float broad = noise3(p * 0.23), mid = noise3(p * 0.8 + 3.0), fine = noise3(p * 3.4), grain = noise3(p * 9.0); tone *= 0.62 + 0.42 * broad + 0.3 * mid; tone *= 1.0 + (step(0.68, grain) * 0.3 - step(grain, 0.3) * 0.34) * smoothstep(0.3, 0.06, dotSize);
        float crack = 1.0 - smoothstep(0.0, 0.05, abs(noise3(p * vec3(0.42, 0.3, 0.42) + 11.0) - 0.5)); tone *= 1.0 - 0.45 * crack; bumps = mid * 0.42 + fine * 0.13 - crack * 0.2; rough = 0.82;
        tone = mix(tone, vec3(0.55, 0.54, 0.42), smoothstep(0.66, 0.76, noise3(p * 1.3 + 30.0)) * 0.5);
        float moss = smoothstep(0.34, 0.62, n.y * 0.62 + broad * 0.5 + mid * 0.25 - 0.28 + crack * 0.3); tone = mix(tone, mix(vec3(0.11, 0.17, 0.03), vec3(0.30, 0.36, 0.09), fine), moss * 0.88); bumps += moss * fine * 0.3; rough = mix(rough, 0.95, moss);
        float damp = smoothstep(2.6, 0.1, p.y - (${level}) + mid * 1.2); wet = damp * 0.9; tone = mix(tone, vec3(0.09, 0.12, 0.05), damp * 0.35);`,
    }),
    /** The rocks at the waterfall never dry. */
    cliff: outdoors.paint("cliff", {
      tinted: true,
      look: /* glsl */ `float broad = noise3(p * 0.17), mid = noise3(p * 0.62 + 3.0), fine = noise3(p * 2.6), beds = noise3(vec3(p.x * 0.14, p.y * 0.75 + broad * 4.0, p.z * 0.14)); tone *= (0.5 + 0.5 * beds) * (0.72 + 0.5 * mid) * (0.82 + 0.36 * fine); float crack = 1.0 - smoothstep(0.0, 0.07, abs(noise3(p * vec3(0.34, 0.16, 0.34) + 7.0) - 0.5)); tone *= 1.0 - 0.55 * crack; bumps = beds * 0.7 + mid * 0.5 + fine * 0.14 - crack * 0.4;
        float moss = smoothstep(0.42, 0.66, n.y * 0.6 + broad * 0.55 + mid * 0.2 - 0.18); tone = mix(tone, mix(vec3(0.09, 0.16, 0.03), vec3(0.26, 0.35, 0.08), fine), moss * 0.9); wet = (1.0 - moss * 0.6) * smoothstep(22.0, 6.0, length(p.xz - vec2(-77.0, -144.0))) * 0.95; rough = 0.8;`,
    }),
    timber: wood("timber"),
    /** Paper with a small flame behind it, which never burns evenly */
    flame: outdoors.paint("flame", { clear: true, look: /* glsl */ `float own = dot(floor(p.xz * 0.12), vec2(1.7, 2.3)), burn = 0.82 + 0.12 * sin(time * 2.1 + own) + 0.1 * noise3(vec3(time * 5.0, own, 1.0)); glow = vec3(1.0, 0.52, 0.17) * 2.3 * burn * (0.75 + 0.4 * noise3(p * 2.2)); tone = vec3(0.3);` }),
    plaster: outdoors.paint("old plaster", {
      tinted: true,
      look: /* glsl */ `${flat} float broad = noise3(p * 0.11), mid = noise3(p * 0.5 + 2.0), fine = noise3(p * 2.7), runs = noise3(vec3(q.x * 0.9, q.y * 0.07, 5.0)) * 0.7 + noise3(vec3(q.x * 2.6, q.y * 0.16, 9.0)) * 0.3; tone *= 0.8 + 0.22 * broad + 0.12 * fine; tone = mix(tone, tone * vec3(0.52, 0.48, 0.42), smoothstep(0.5, 0.78, runs) * 0.75);
        float low = p.y - (${(base - 3).toFixed(1)}); tone = mix(tone, vec3(0.27, 0.27, 0.16), smoothstep(5.5, 0.5, low + (mid - 0.5) * 5.0) * 0.75); float off = smoothstep(0.69, 0.73, mid * 0.75 + fine * 0.25); tone = mix(tone, vec3(0.42, 0.29, 0.18) * (0.8 + 0.4 * fine), off); float crack = 1.0 - smoothstep(0.0, 0.022, abs(noise3(p * 0.37 + 15.0) - 0.5)); tone *= 1.0 - 0.4 * crack; bumps = fine * 0.06 - off * 0.25 - crack * 0.12;`,
    }),
    /** Burnt clay, grey and a little blue, with pale edges and moss between the rows */
    tile: outdoors.paint("roof tile", {
      tinted: true, vertexHead: "varying vec2 vRoof;", move: "vRoof = uv;", head: "varying vec2 vRoof;",
      look: /* glsl */ `float own = hash12(floor(vRoof)), fine = noise3(p * 1.9), seen = smoothstep(1.0, 0.3, length(fwidth(vRoof))); vec2 in_ = fract(vRoof); tone *= (0.72 + 0.5 * own * seen + 0.2 * fine); ao = mix(0.8, 0.35 + 0.65 * smoothstep(0.0, 0.3, in_.y) * (0.45 + 0.55 * sin(in_.x * 3.1416)), seen); tone *= ao + 0.25;
        float moss = smoothstep(0.6, 0.78, noise3(p * 0.21 + 8.0) + (0.5 - in_.y) * 0.12); tone = mix(tone, vec3(0.20, 0.23, 0.08) * (0.6 + 0.8 * fine), moss * 0.75); rough = mix(0.52, 0.95, moss); bumps = fine * 0.05;`,
    }),
    iron: outdoors.paint("old iron", { tinted: true, look: "float rust = noise3(p * 1.6); tone *= 0.7 + 0.5 * noise3(p * 4.0); tone = mix(tone, vec3(0.34, 0.16, 0.07), smoothstep(0.55, 0.75, rust) * 0.6); rough = 0.45; bumps = rust * 0.05;" }),
    bamboo: outdoors.paint("cut bamboo", { tinted: true, grained: true, look: "float knot = abs(fract(vGrain.x * 0.31 + vGrain.w * 7.0) - 0.5); tone *= 0.78 + 0.4 * noise3(vec3(vGrain.x * 0.2, p.x * 3.0 + p.z * 3.0, vGrain.w * 40.0)); tone *= 1.0 - 0.45 * smoothstep(0.03, 0.0, knot); tone = mix(tone, vec3(0.3, 0.27, 0.2), smoothstep(0.55, 0.8, noise3(p * 0.3)) * 0.5); bumps = smoothstep(0.05, 0.0, knot) * 0.14; rough = 0.55;" }),
  };
}
export type Finishes = ReturnType<typeof createFinishes>;

/** A rock that no other looks like: a lump with flat breaks and rounded edges. */
export function rock(r: number, seed: number, fine = 3, [sx, sy, sz]: Place3 = [1.15, .8, 1]) {
  const random = seeded(Math.abs(Math.round(seed * 13)) + 3), cuts = Array.from({ length: 9 }, () => ({ n: new THREE.Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize(), d: .62 + random() * .34 }));
  const made = dent(lump(1, fine), at => { let far = 1; for (const { n, d } of cuts) { const k = at.dot(n); if (k > d * far) far = d / k; } return far * (1 + .05 * Math.sin(at.x * 5 + seed) * Math.sin(at.y * 6) + .03 * Math.sin(at.z * 13 + at.x * 9)); }).scale(r * sx, r * sy, r * sz);
  made.computeVertexNormals();
  return made;
}
const bevel = (w: number, h: number, d: number, sides: number, lean = 1) => lathe([[0, 0], [w * .94, 0], [w, h * .12], [w * lean, h * .88], [w * lean * .94, h], [0, h]], sides).scale(1, 1, d / w);

export type Lantern = "tall" | "snow" | "low" | "small";
/** Stone lanterns as they stand in old gardens: on a tall post, on three legs at the water under a wide hat, or low on the ground. Returns where its light is. */
export function lantern(batch: Batch, { granite, flame }: Finishes, kind: Lantern, seed: number): Place3 {
  const tint = [0xb9b3a8, 0xa8a59d, 0xc2b8a6][Math.floor(seed * 7) % 3], roof = (r: number, h: number, sides: number): THREE.BufferGeometry => { const made = lathe([[0, h], [r * .2, h * .92], [r * .55, h * .42], [r * .98, h * .1], [r * 1.02, 0], [r * .9, -h * .12], [0, -h * .05]], sides * 4), p = made.getAttribute("position"); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), far = Math.hypot(p.getX(i), p.getZ(i)) / r, corner = Math.cos(a * sides) ; p.setXYZ(i, p.getX(i) * (1 + .07 * corner * far), p.getY(i) + Math.max(0, corner) ** 3 * far ** 3 * h * .2, p.getZ(i) * (1 + .07 * corner * far)); } made.computeVertexNormals(); return made; };
  const house = (y: number, r: number, h: number) => { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; batch.add(granite, box(r * .34, h, r * .34), [Math.cos(a) * r * .84, y + h / 2, Math.sin(a) * r * .84], { turn: [0, -a, 0], tint }); } batch.add(flame, rod(r * .66, h * .92, r * .66, 12), [0, y + h / 2, 0]); };
  const jewel = (y: number, r: number) => batch.add(granite, lathe([[0, 0], [r, .1 * r], [r * .8, r * .5], [r * .5, r * .7], [r * .95, r * 1.3], [r * .6, r * 2], [0, r * 2.7]], 16), [0, y, 0], { tint });
  if (kind === "tall") { batch.add(granite, bevel(3.4, 1.6, 3.4, 6), [0, -.6, 0], { tint }); batch.add(granite, bevel(2.6, 1.3, 2.6, 12, .8), [0, .9, 0], { tint }); batch.add(granite, lathe([[1.5, 0], [1.25, .8], [1.15, 4.6], [1.4, 5], [1.4, 5.5], [1.15, 5.9], [1.2, 10], [1.5, 10.6]], 18), [0, 2, 0], { tint }); batch.add(granite, bevel(1.7, 1.7, 1.7, 12, 1.7), [0, 12.4, 0], { tint }); house(14.1, 2.3, 3.4); batch.add(granite, roof(4.3, 2.6, 6), [0, 17.6, 0], { tint }); jewel(20, .9); return [0, 15.8, 0]; }
  if (kind === "snow") { for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; batch.add(granite, stem([[Math.cos(a) * 4, -2, Math.sin(a) * 4], [Math.cos(a) * 3.7, 1.6, Math.sin(a) * 3.7], [Math.cos(a) * 1.6, 3.6, Math.sin(a) * 1.6]], () => .85, 12, 8), [0, 0, 0], { tint }); } batch.add(granite, bevel(2.9, 1.1, 2.9, 12, 1.15), [0, 3.3, 0], { tint }); house(4.4, 2.6, 2.8); batch.add(granite, roof(6.2, 2.5, 8), [0, 7.5, 0], { tint }); jewel(9.8, .9); return [0, 5.8, 0]; }
  if (kind === "low") { batch.add(granite, rock(3, seed, 3, [1.1, .5, 1]), [0, 0, 0], { tint }); house(1.2, 1.9, 2.3); batch.add(granite, roof(3.9, 1.9, 6), [0, 3.8, 0], { tint }); jewel(5.5, .7); return [0, 2.4, 0]; }
  batch.add(granite, rod(.9, 4.4, .7, 8), [0, 1.8, 0], { tint }); batch.add(granite, bevel(1.2, .8, 1.2, 4, 1.3), [0, 4, 0], { tint }); house(4.8, 1.3, 1.9); batch.add(granite, roof(2.5, 1.5, 4), [0, 6.9, 0], { tint }); return [0, 5.7, 0];
}
/** Flat stones, one on the other, as people leave them at the water. */
export function cairn(batch: Batch, { granite }: Finishes, seed: number) { const random = seeded(seed); let y = 0; for (let i = 0; i < 6; i++) { const r = 2.1 * .76 ** i, h = r * .62; batch.add(granite, rock(r, seed + i * 3.7, 3, [1.1, .36, 1]), [(random() - .5) * r * .3, y + h * .45, (random() - .5) * r * .3], { turn: [0, random() * 6, 0], tint: [0x9f9a90, 0xb4a994, 0x85827c][i % 3] }); y += h; } }
