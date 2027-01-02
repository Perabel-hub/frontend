import * as THREE from "three";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { body, fin, join } from "@/features/perabel/solo/blocks/arcade/models";

/** Something large that fish keep away from: where it is, and how far its fear reaches */
export type Giant = { at: THREE.Vector3; wide: number; here: boolean };
type Kind = { color: number; stripe: string; marks: number; many: number; size: number; tall: number; home: readonly [number, number, number]; roam: number; pace: number; close: number };
/** Clownfish by their anemones, two shoals of blue ones, angelfish, a cloud of silver ones, and a few loners */
const KINDS: readonly Kind[] = [
  { color: 0xe8641e, stripe: "#fff6ea", marks: 0, many: 14, size: .78, tall: 1, home: [-27, -5, -12], roam: 7, pace: 3, close: 2.4 },
  { color: 0x3a9be0, stripe: "#ffe27a", marks: 1, many: 44, size: .5, tall: .92, home: [33, 5, -26], roam: 14, pace: 6, close: 1.9 },
  { color: 0xe6b048, stripe: "#26304a", marks: 2, many: 12, size: 1.05, tall: 1.45, home: [-4, 15, -36], roam: 30, pace: 4, close: 3.6 },
  { color: 0xa9c4d2, stripe: "#f4fbff", marks: 3, many: 84, size: .5, tall: .74, home: [-22, 14, -52], roam: 34, pace: 8, close: 2 },
  { color: 0x7a5fc0, stripe: "#ffd86a", marks: 1, many: 7, size: .8, tall: 1.2, home: [26, -4, -9], roam: 8, pace: 2.6, close: 4 },
];
const HALF = 20, DEEP = -7;

function fishShape() {
  const flesh = body([[1.32, -.03, 0, 0, 0], [1.24, -.02, .09, .08, .06], [1, 0, .27, .25, .15], [.62, .02, .46, .43, .23], [.15, .03, .58, .55, .26], [-.35, .03, .52, .5, .21], [-.8, .02, .31, .31, .12], [-1.08, .01, .17, .18, .06], [-1.2, 0, .15, .16, .03], [-1.24, 0, 0, 0, 0]], 20, 12);
  const web = (rows: Parameters<typeof fin>[0]) => { const made = fin(rows, 3, 6), uv = made.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setXY(i, .97, uv.getX(i)); return made; };
  return join([flesh, web([[-1.12, .1, 0, -1.3, -.02, 0, .08], [-1.32, .42, 0, -1.7, .26, 0, .05], [-1.6, .72, 0, -1.86, .7, 0, .02]]), web([[-1.12, -.1, 0, -1.3, .02, 0, .08], [-1.32, -.42, 0, -1.7, -.26, 0, .05], [-1.6, -.72, 0, -1.86, -.7, 0, .02]]),
    web([[.5, .46, 0, -.75, .3, 0, .07], [.22, .78, 0, -.82, .56, 0, .04], [-.1, .92, 0, -.9, .74, 0, .02]]), web([[-.05, -.5, 0, -.72, -.3, 0, .06], [-.3, -.76, 0, -.86, -.56, 0, .02]]),
    ...[-1, 1].map(s => web([[.42, -.08, s * .2, .3, -.24, s * .2, .05], [.2, -.1, s * .44, 0, -.34, s * .42, .03], [-.02, -.14, s * .6, -.12, -.3, s * .56, .01]]))]);
}
/** Along x from the nose to the tail; from below, around the back, to below again. */
const coat = (color: number, stripe: string, kind: number) => picture(512, 256, c => {
  const tone = new THREE.Color(color), css = (light: number) => `#${tone.clone().multiplyScalar(light).getHexString()}`, round = c.createLinearGradient(0, 0, 0, 256);
  for (const [at, light] of [[0, 1.3], [.22, 1.15], [.5, .62], [.78, 1.15], [1, 1.3]] as const) round.addColorStop(at, css(light));
  c.fillStyle = round; c.fillRect(0, 0, 512, 256); c.fillStyle = stripe;
  if (kind === 1) { for (const y of [66, 190]) { c.beginPath(); c.moveTo(60, y); c.quadraticCurveTo(280, y - 24, 480, y - 6); c.lineTo(480, y + 6); c.quadraticCurveTo(280, y + 20, 60, y); c.fill(); } }
  else for (const [x, w] of kind === 0 ? [[118, 34], [260, 42], [420, 24]] : kind === 2 ? [[92, 22], [196, 34], [310, 34], [410, 24]] : [[300, 8]]) { c.fillStyle = kind === 0 ? "#1a1410" : stripe; c.beginPath(); c.ellipse(x + w / 2, 128, w / 2 + (kind === 0 ? 7 : 0), 190, 0, 0, 7); c.fill(); c.fillStyle = stripe; c.beginPath(); c.ellipse(x + w / 2, 128, w / 2, 190, 0, 0, 7); c.fill(); }
  c.lineWidth = 1.4; // Scales, the cover of the gills, and an eye on each side
  for (let x = 100, k = 0; x < 470; x += 9, k++) for (let y = k % 2 * 6; y < 256; y += 12) { c.strokeStyle = (x + y) % 5 ? "#ffffff2e" : "#0000002a"; c.beginPath(); c.arc(x, y, 6, -1.4, 1.4); c.stroke(); }
  for (const y of [64, 192]) {
    c.strokeStyle = "#00000055"; c.lineWidth = 3; c.beginPath(); c.arc(70, y, 38, -.9, .9); c.stroke();
    const eye = y + (y < 128 ? 12 : -12); for (const [r, ink] of [[12, "#f0e8d0"], [8.5, "#0c0d12"], [2.6, "#ffffff"]] as const) { c.fillStyle = ink; c.beginPath(); c.ellipse(r < 3 ? 60 : 56, eye - (r < 3 ? 3 : 0), r * .8, r, 0, 0, 7); c.fill(); }
  }
  c.fillStyle = css(.8); c.fillRect(478, 0, 34, 256); c.strokeStyle = "#ffffff55"; for (let y = 0; y < 256; y += 10) { c.beginPath(); c.moveTo(478, y); c.lineTo(512, y); c.stroke(); }
});

/** Shoals in which every fish steers for itself: it keeps with the others but not too close, follows the way of the shoal, and keeps clear of the board, the floor and whatever is large. */
export function createShoals(parent: THREE.Object3D, floor: (x: number, z: number) => number, detailed: boolean, giants: readonly Giant[]) {
  const shape = fishShape(), random = seeded(27), matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), lean = new THREE.Euler(0, 0, 0, "YZX"), at = new THREE.Vector3(), size = new THREE.Vector3();
  const shoals = KINDS.map((kind, k) => {
    const many = detailed ? kind.many : Math.ceil(kind.many * .6), map = coat(kind.color, kind.stripe, kind.marks), skin = new THREE.MeshStandardMaterial({ roughness: .34, metalness: kind.marks === 3 ? .45 : .15, side: THREE.DoubleSide, map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .16 });
    // A wave runs along the body to the tail, and the whole body bends into a turn.
    skin.userData.own = true; skin.onBeforeCompile = shader => { shader.vertexShader = `attribute vec2 swims;\n${shader.vertexShader}`.replace("#include <begin_vertex>", "vec3 transformed = position; float back = 1.3 - position.x; transformed.z += sin(swims.x + position.x * 2.0) * 0.032 * back * back + swims.y * back * back * 0.16;"); }; skin.customProgramCacheKey = () => "shoal";
    const geometry = shape.clone(), swims = new THREE.InstancedBufferAttribute(new Float32Array(many * 2), 2).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute("swims", swims);
    const mesh = new THREE.InstancedMesh(geometry, skin, many); mesh.frustumCulled = false; mesh.userData.moves = true; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(mesh);
    const place = new Float32Array(many * 3), way = new Float32Array(many * 3), own = new Float32Array(many * 3);
    for (let i = 0; i < many; i++) { for (let c = 0; c < 3; c++) { place[i * 3 + c] = kind.home[c] + (random() - .5) * 9; way[i * 3 + c] = (random() - .5) * kind.pace * (c === 1 ? .2 : 1); } own.set([.82 + random() * .36, random() * 6.283, 0], i * 3); }
    return { ...kind, many, mesh, swims, place, way, own, phase: k * 2.1, fright: 0, veer: 1, goal: new THREE.Vector3() };
  });
  return {
    /** Those near the board dart out of the way of a block. */
    dodge(side: number, much: number) { for (const { place, way, many } of shoals) for (let i = 0; i < many; i++) { const x = place[i * 3], z = place[i * 3 + 2], near = Math.exp(-(Math.max(0, Math.abs(x) - HALF) ** 2 + (z + 8) ** 2) / 320); way[i * 3] += side * near * 7 * much; way[i * 3 + 1] += Math.sin(i * 7) * near * 2 * much; } },
    /** Every shoal swings round at once. */
    wheel(much: number) { for (const one of shoals) { one.veer *= -1; one.fright = Math.max(one.fright, much); for (let i = 0; i < one.many; i++) { const k = i * 3, x = one.way[k]; one.way[k] = -one.way[k + 2] * one.veer * 1.5 - x * .6; one.way[k + 2] = x * one.veer * 1.5; } } },
    /** They are thrown apart to both sides, as the front of pressure reaches them. */
    part(radius: number, much: number, seconds: number) { for (const one of shoals) for (let i = 0; i < one.many; i++) { const k = i * 3, x = one.place[k], z = one.place[k + 2] + 4, d = Math.hypot(x, z), hit = Math.exp(-(((d - radius) / 9) ** 2)) * much * 130 * seconds; one.way[k] += (Math.abs(x) < 4 ? Math.sign(Math.sin(i * 5)) : x / d) * hit * 1.3; one.way[k + 1] += Math.sin(i * 3) * hit * .2; one.way[k + 2] += z / d * hit * .4; if (hit > .2) one.fright = Math.max(one.fright, .9); } },
    step(now: number, seconds: number) {
      for (const shoal of shoals) {
        const { many, mesh, swims, place, way, own, home, roam, pace, close, size: big, tall, goal, phase } = shoal; shoal.fright *= Math.exp(-seconds * .9);
        const t = now * .09 * shoal.veer + phase, fast = pace * (1 + shoal.fright * 1.5), keep = close * close; let mx = 0, my = 0, mz = 0, wx = 0, wy = 0, wz = 0;
        goal.set(home[0] + Math.sin(t * 1.3) * roam + Math.sin(t * 3.1 + 1) * roam * .3, home[1] + Math.sin(t * 2.3 + phase) * roam * .16, home[2] + Math.cos(t * 1.7) * roam * .55);
        for (let i = 0; i < many; i++) { const k = i * 3; mx += place[k]; my += place[k + 1]; mz += place[k + 2]; wx += way[k]; wy += way[k + 1]; wz += way[k + 2]; } mx /= many; my /= many; mz /= many; wx /= many; wy /= many; wz /= many;
        for (let i = 0; i < many; i++) {
          const k = i * 3, x = place[k], y = place[k + 1], z = place[k + 2]; let ax = (goal.x - x) * .22 + (mx - x) * .16 + (wx - way[k]) * .7, ay = (goal.y - y) * .3 + (my - y) * .2 + (wy - way[k + 1]) * .7, az = (goal.z - z) * .22 + (mz - z) * .16 + (wz - way[k + 2]) * .7;
          for (let j = 0; j < many; j++) { if (j === i) continue; const q = j * 3, dx = x - place[q], dy = y - place[q + 1], dz = z - place[q + 2], d = dx * dx + dy * dy + dz * dz; if (d < keep) { const from = (keep - d) / keep * 9 / (Math.sqrt(d) + .2); ax += dx * from; ay += dy * from * .7; az += dz * from; } }
          // Each has a mind of its own as well.
          ax += Math.sin(now * .8 + own[k + 1] * 9) * 1.3; ay += Math.sin(now * .6 + own[k + 1] * 17) * .7; az += Math.cos(now * .7 + own[k + 1] * 13) * 1.3;
          if (Math.abs(x) < HALF && z > DEEP - 7) { az -= (z - DEEP + 7) * 3.2; ax += Math.sign(x || 1) * (HALF - Math.abs(x)) * .5; } if (z > 9) az -= (z - 9) * 2;
          const low = floor(x, z) + 1.6 + big; if (y < low + 2) ay += (low + 2 - y) * 4; if (y > 27) ay -= (y - 27) * 2;
          for (const giant of giants) if (giant.here) { const dx = x - giant.at.x, dy = y - giant.at.y, dz = z - giant.at.z, d = Math.sqrt(dx * dx * .3 + dy * dy + dz * dz); if (d < giant.wide) { const from = (1 - d / giant.wide) * 46 / (d + 1); ax += dx * from * .6; ay += dy * from; az += dz * from; shoal.fright = Math.max(shoal.fright, .7); } }
          const before = Math.atan2(-way[k + 2], way[k]); let vx = way[k] + ax * seconds, vy = (way[k + 1] + ay * seconds) * Math.exp(-seconds * .5), vz = way[k + 2] + az * seconds; const v = Math.hypot(vx, vy, vz) + 1e-4, to = Math.min(v, fast * own[k] * 2.6), want = to + (Math.max(pace * .55, Math.min(to, fast * own[k])) - to) * Math.min(1, seconds * 2.4), f = want / v;
          vx *= f; vy *= f; vz *= f; way[k] = vx; way[k + 1] = vy; way[k + 2] = vz; place[k] = x + vx * seconds; place[k + 1] = Math.max(low - 1, y + vy * seconds); place[k + 2] = z + vz * seconds;
          const yaw = Math.atan2(-vz, vx); let bent = yaw - before; if (bent > Math.PI) bent -= Math.PI * 2; if (bent < -Math.PI) bent += Math.PI * 2; const rate = seconds > 0 ? Math.max(-1, Math.min(1, bent / seconds * .45)) : 0; own[k + 2] += (rate - own[k + 2]) * Math.min(1, seconds * 7);
          swims.setXY(i, (swims.getX(i) + seconds * (4 + want * 1.9 / big)) % 628.3185, own[k + 2] * .5); lean.set(own[k + 2] * .3, yaw, Math.asin(Math.max(-.7, Math.min(.7, vy / want))) * .8); const s = big * own[k];
          mesh.setMatrixAt(i, matrix.compose(at.set(place[k], place[k + 1], place[k + 2]), turn.setFromEuler(lean), size.set(s, s * tall, s)));
        }
        swims.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
      }
    },
    /** For the tests: where all of them are, three numbers for each */ places: shoals.map(({ place }) => place),
  };
}
export type Shoals = ReturnType<typeof createShoals>;
