import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";

export type Plant = "oak" | "pine" | "cypress" | "bush";
/** Twigs full of leaves, or tufts of needles, and a strip of bark at the right side for the trunks */
const twigs = (needles: boolean) => picture(512, 512, c => {
  const random = seeded(needles ? 21 : 8);
  c.clearRect(0, 0, 512, 512);
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < (needles ? 150 : 210); i++) {
    const a = random() * 6.283, r = Math.sqrt(random()) * 196, x = 222 + Math.cos(a) * r, y = 256 + Math.sin(a) * r * 1.16, light = .42 + layer * .2 + random() * .2;
    c.save(); c.translate(x, y); c.rotate(a + (random() - .5) * 2.2);
    if (needles) { c.lineWidth = 2.6; for (let k = -5; k <= 5; k++) { c.strokeStyle = `hsl(${84 + random() * 24} 34% ${light * 62}%)`; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(k * .17) * (30 + random() * 12), Math.sin(k * .17) * 34); c.stroke(); } }
    else { const long = 17 + random() * 13; c.fillStyle = `hsl(${74 + random() * 34} ${38 + random() * 18}% ${light * 60}%)`; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(long * .5, -long * .46, long, 0); c.quadraticCurveTo(long * .5, long * .46, 0, 0); c.fill(); c.strokeStyle = "#e8f0b022"; c.beginPath(); c.moveTo(0, 0); c.lineTo(long, 0); c.stroke(); }
    c.restore();
  }
  c.fillStyle = "#8a7460"; c.fillRect(462, 0, 50, 512);
  for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? "#4a3a2c66" : "#b8a08455"; c.fillRect(462 + random() * 50, random() * 512, 2, 8 + random() * 30); }
});

/** A tree of one unit in height: a trunk with a few boughs, and twigs on the outside of its crown that take the light as one round whole. */
function grow(kind: Plant, many: number, seed: number) {
  const random = seeded(seed), place: number[] = [], normal: number[] = [], uv: number[] = [], tone: number[] = [], sides: number[] = [], parts: THREE.BufferGeometry[] = [];
  const [cy, rx, ry, wide] = { oak: [.63, .36, .34, .34], pine: [.84, .46, .14, .3], cypress: [.54, .1, .47, .17], bush: [.3, .55, .42, .5] }[kind];
  const lobes = kind === "cypress" ? [[0, 0, 0, 1]] : Array.from({ length: 5 }, (_, i) => [Math.cos(i * 2.4) * .48 * (i ? 1 : 0), (random() - .4) * .55, Math.sin(i * 2.4) * .48 * (i ? 1 : 0), .58 + random() * .18]);
  const n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i < many; i++) {
    const lobe = lobes[i % lobes.length], y = 1 - (i + .5) / many * 1.85, turn = i * 2.4 + random(), r = Math.sqrt(Math.max(0, 1 - y * y)), inner = .55 + random() * .42, thin = kind === "cypress" ? Math.min(1, (1.06 - y) * .85) : 1;
    const x = (lobe[0] + Math.cos(turn) * r * lobe[3] * inner) * rx * thin, h = cy + (lobe[1] * .5 + y * (kind === "cypress" ? 1 : lobe[3]) * inner) * ry, z = (lobe[2] + Math.sin(turn) * r * lobe[3] * inner) * rx * thin;
    n.set(x / rx, (h - cy) / ry * .9 + .25, z / rx).normalize();
    a.set(random() - .5, random() - .5, random() - .5).cross(n).normalize(); b.crossVectors(n, a); up.set(random() - .5, random() - .5, random() - .5).multiplyScalar(.9); a.addScaledVector(up, .5).normalize(); b.addScaledVector(up, -.5).normalize();
    const size = wide * (.75 + random() * .5) * .5 * (kind === "cypress" ? .55 + .45 * thin : 1), shade = (.42 + .58 * THREE.MathUtils.smoothstep(h, cy - ry, cy + ry * .8)) * (.6 + .4 * inner), from = place.length / 3, flip = random() > .5 ? 1 : 0;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { place.push(x + (a.x * u + b.x * v) * size, h + (a.y * u + b.y * v) * size, z + (a.z * u + b.z * v) * size); normal.push(n.x + (a.x * u + b.x * v) * .35, n.y + (a.y * u + b.y * v) * .35, n.z + (a.z * u + b.z * v) * .35); uv.push((flip ? 1 - u : 1 + u) / 2 * .87, (v + 1) / 2); tone.push(shade, shade, shade); }
    sides.push(from, from + 1, from + 2, from, from + 2, from + 3);
  }
  const crown = new THREE.BufferGeometry();
  crown.setAttribute("position", new THREE.Float32BufferAttribute(place, 3)); crown.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3)); crown.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); crown.setAttribute("color", new THREE.Float32BufferAttribute(tone, 3)); crown.setIndex(sides); crown.normalizeNormals();
  parts.push(crown);
  const wood = (points: [number, number, number][], thickness: number) => {
    const made = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 6, thickness, 6), at = made.getAttribute("uv"), p = made.getAttribute("position"), foot = points[0][1];
    for (let i = 0; i < at.count; i++) { at.setXY(i, .92 + at.getY(i) * .06, p.getY(i) * 3); }
    made.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: p.count * 3 }, (_, i) => .5 + .4 * Math.min(1, Math.max(0, 1 - (p.getY(Math.floor(i / 3)) - foot)))), 3));
    parts.push(made);
  };
  if (kind === "oak") { wood([[0, -.12, 0], [.01, .15, 0], [-.01, .36, .01], [.02, .6, 0]], .024); for (let i = 0; i < 4; i++) wood([[0, .3 + i * .05, 0], [Math.cos(i * 1.7) * .1, .44 + i * .03, Math.sin(i * 1.7) * .1], [Math.cos(i * 1.7) * .2, .6, Math.sin(i * 1.7) * .2]], .011); }
  if (kind === "pine") { wood([[0, -.1, 0], [.03, .25, .01], [-.01, .5, 0], [.02, .8, 0]], .02); for (let i = 0; i < 6; i++) wood([[.01, .6 + i * .02, 0], [Math.cos(i * 1.1) * .12, .7 + i * .01, Math.sin(i * 1.1) * .12], [Math.cos(i * 1.1) * .3, .81, Math.sin(i * 1.1) * .3]], .009); }
  if (kind === "cypress") wood([[0, -.1, 0], [0, 0, 0], [0, .1, 0], [0, .2, 0]], .016);
  return mergeGeometries(parts)!;
}

/** Trees and bushes that each differ in size, turn and colour, and bend in the wind on their own. They are collected first, and drawn with one call for each kind and side. */
export function createWoods(parent: THREE.Object3D, time: { value: number }, detailed: boolean) {
  const planted = new Map<string, { matrix: THREE.Matrix4; tone: THREE.Color }[]>(), random = seeded(404), matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), euler = new THREE.Euler();
  const tones: Record<Plant, number[]> = { oak: [0xa9c46a, 0x8fb25c, 0xc2c86c, 0x7fa65a, 0xb0b560], pine: [0x8fb06a, 0x7da363, 0xa3b870], cypress: [0x66875a, 0x5a7d55, 0x789660], bush: [0x9fbb68, 0xb9bf74, 0x86a85e, 0xc9b878] };
  return {
    plant(kind: Plant, x: number, y: number, z: number, size: number, wide = 1) {
      euler.set((random() - .5) * .12, random() * 6.283, (random() - .5) * .12);
      const key = `${kind} ${x < 0 ? 0 : 1}`, own = tones[kind], tone = new THREE.Color(own[Math.floor(random() * own.length)]).multiplyScalar(1.35 + random() * .7), each = wide * (.85 + random() * .3);
      const list = planted.get(key) ?? []; planted.set(key, list);
      list.push({ matrix: matrix.compose(new THREE.Vector3(x, y, z), turn.setFromEuler(euler), new THREE.Vector3(size * each, size * (.9 + random() * .2), size * each)).clone(), tone });
    },
    close() {
      const looks = new Map<boolean, THREE.Material>(), shapes = new Map<Plant, THREE.BufferGeometry>();
      for (const [key, list] of planted) {
        const kind = key.split(" ")[0] as Plant, needles = kind === "pine" || kind === "cypress";
        if (!looks.has(needles)) looks.set(needles, patched(new THREE.MeshLambertMaterial({ map: twigs(needles), vertexColors: true, side: THREE.DoubleSide, alphaTest: .4 }), "twigs", {
          uniforms: { time },
          vertexHead: "uniform float time;",
          move: "{ vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float high = max(0.0, position.y), gust = 0.6 + 0.4 * sin(time * 0.5 + root.x * 0.02 + root.z * 0.03); transformed.x += (sin(time * 1.3 + root.x * 0.7) * 0.014 + 0.01) * high * high * gust * 2.0 + sin(time * 4.1 + position.y * 31.0 + root.z) * 0.004 * gust * step(uv.x, 0.9); transformed.z += sin(time * 1.1 + root.z * 0.8) * 0.014 * high * high * gust * 2.0; }",
          head: "",
          // Small pictures of leaves lose their thin parts far away, which would make a wood thin out.
          color: "{ vec2 size = vMapUv * 512.0; float level = max(0.0, 0.5 * log2(max(dot(dFdx(size), dFdx(size)), dot(dFdy(size), dFdy(size))))); diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + level * 0.3)); }",
          // Both sides take the light of the whole crown, and leaves before the sun let it through.
          normal: "normal = normalize(vNormal);",
          light: "{ vec3 view = normalize(vPlace - cameraPosition); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.9, 1.0, 0.35) * pow(max(dot(view, normalize(vec3(0.42, 0.5, -0.76))), 0.0), 2.0) * 0.5 * step(vMapUv.x, 0.9); }",
          air: "{ float away = length(cameraPosition - vPlace); float haze = 1.0 - exp(-max(0.0, away - 240.0) * 0.0009 * mix(1.25, 0.75, smoothstep(0.0, 170.0, vPlace.y + 14.0))); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.46, 0.70, 0.88), haze * 0.9); }",
        }));
        if (!shapes.has(kind)) shapes.set(kind, grow(kind, (detailed ? 1 : .5) * { oak: 64, pine: 52, cypress: 40, bush: 26 }[kind], 5));
        const made = new THREE.InstancedMesh(shapes.get(kind)!, looks.get(needles)!, list.length);
        list.forEach(({ matrix, tone }, i) => { made.setMatrixAt(i, matrix); made.setColorAt(i, tone); });
        made.userData.moves = true;
        parent.add(made);
      }
    },
  };
}
export type Woods = ReturnType<typeof createWoods>;
