// Throws yut sticks with real physics, keeps the good ones and writes them to public/yutnori/throws.bin.
// The server decides how many sticks show their flat side; the game then plays a throw from here that ends just so.
// Usage: node tools/yut-throws/build.mjs [seconds per kind]
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { Body, ContactMaterial, ConvexPolyhedron, Material, Plane, Box, Vec3, World } from "cannon-es";

/** The size of a stick, as in `yut-sticks.ts`. The flat side is at +LOW above the middle of its weight. */
const HALF = 0.875, R = 0.215, CUT = 0.03, SIDES = 10, TAPER = 0.86;
const STEP = 1 / 360, EVERY = 6, GRAVITY = 62;
/** Kinds 0-4 are the number of flat sides; 5-9 are the same with one stick that leaves the board. */
const KEEP = 8, KEEP_FALLEN = 3, EDGE = 4.45, MIDDLE = -0.6, FLOOR = -0.55;

// The cross-section: a flat side on top and a round one below, moved so that its middle of weight is at 0.
const ring = [];
for (let i = 0; i <= SIDES; i++) { const a = Math.PI + Math.PI * i / SIDES; ring.push([Math.cos(a) * R, Math.sin(a) * R * 1.12]); }
ring.push([R * 0.98, CUT], [-R * 0.98, CUT]);
let area = 0, low = 0;
ring.forEach(([x, y], i) => { const [p, q] = ring[(i + 1) % ring.length], c = x * q - p * y; area += c / 2; low += (y + q) * c / 6; });
low /= area;
export const FLAT = CUT - low;
function shape() {
  const n = ring.length, points = [], faces = [];
  // Counted against the clock when seen from outside, as the solver wants it.
  for (const s of [-1, 1]) for (const [x, y] of ring) points.push(new Vec3(x * TAPER, (y - low) * TAPER, s * HALF));
  for (const s of [-1, 1]) for (const [x, y] of ring) points.push(new Vec3(x, y - low, s * HALF * 0.72));
  const end = (from) => Array.from({ length: n }, (_, i) => from + i);
  faces.push(end(0).reverse(), end(n));
  const band = (a, b) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; faces.push([a + i, a + j, b + j, b + i]); } };
  band(0, 2 * n); band(2 * n, 3 * n); band(3 * n, n);
  return new ConvexPolyhedron({ vertices: points, faces });
}
const seeded = (seed) => { let now = seed * 48271 % 2147483647 || 7; return () => (now = now * 16807 % 2147483647) / 2147483647; };

function attempt(seed, falls) {
  const random = seeded(seed), near = (a, b) => a + random() * (b - a), world = new World({ gravity: new Vec3(0, -GRAVITY, 0), allowSleep: false });
  world.solver.iterations = 12;
  const wood = new Material("wood"), ground = new Material("ground");
  world.addContactMaterial(new ContactMaterial(wood, ground, { friction: 0.34, restitution: 0.36 }));
  if (falls) {
    const board = new Body({ mass: 0, material: ground, shape: new Box(new Vec3(EDGE, 0.5, EDGE)) }); board.position.set(0, -0.5, MIDDLE); world.addBody(board);
    const table = new Body({ mass: 0, material: ground, shape: new Plane() }); table.quaternion.setFromEuler(-Math.PI / 2, 0, 0); table.position.set(0, FLOOR, 0); world.addBody(table);
  } else { const table = new Body({ mass: 0, material: ground, shape: new Plane() }); table.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(table); }
  let time = 0; const hits = [], form = shape();
  const sticks = [0, 1, 2, 3].map((i) => {
    const body = new Body({ mass: 1, material: wood, linearDamping: 0.05, angularDamping: 0.24, collisionFilterGroup: 2, collisionFilterMask: 1 }); body.addShape(form);
    body.position.set((i - 1.5) * 0.27 + near(-0.02, 0.02), 0.85 + i % 2 * 0.46, 1.5 + near(-0.12, 0.12));
    body.quaternion.setFromEuler(near(-0.2, 0.2), near(-0.25, 0.25), near(0, 6.28));
    const out = falls && i === 3;
    body.velocity.set((i - 1.5) * near(0.1, 1.1) + near(-0.7, 0.7) + (out ? near(7, 9.5) : 0), near(13.2, 16.8), near(-6, -2.8));
    // Each turns over itself and rolls round its length at its own pace.
    const over = near(5, 13) * (random() < 0.78 ? -1 : 1), roll = near(6, 21) * (random() < 0.5 ? -1 : 1);
    body.angularVelocity.set(over, near(-4.5, 4.5), roll);
    world.addBody(body); return body;
  });
  const note = (i, mate, power, { x, z }) => { if (power > (mate >= 0 ? 0.9 : 0.7) && !hits.some((h) => h[1] === i && h[2] === mate && time - h[0] < 0.035)) hits.push([time, i, mate, power, x, z]); };
  sticks.forEach((body, i) => body.addEventListener("collide", ({ contact }) => note(i, -1, Math.abs(contact.getImpactVelocityAlongNormal()), body.position)));
  // Sticks meet as round bars: the nearest points of the two push each other apart.
  const u = new Vec3(), v = new Vec3(), w = new Vec3(), way = new Vec3(), ra = new Vec3(), rb = new Vec3(), va = new Vec3(), vb = new Vec3(), push = new Vec3(), LONG = HALF - 0.1, NEAR = 0.36;
  function meet(i, j) {
    const a = sticks[i], b = sticks[j]; a.position.vsub(b.position, w); if (w.lengthSquared() > 4 * HALF * HALF) return;
    a.quaternion.vmult(new Vec3(0, 0, 1), u); b.quaternion.vmult(new Vec3(0, 0, 1), v);
    const uv = u.dot(v), uw = u.dot(w), vw = v.dot(w), d = 1 - uv * uv, lim = (x) => Math.min(LONG, Math.max(-LONG, x));
    let s = d < 1e-4 ? 0 : lim((uv * vw - uw) / d); const t = lim(vw + s * uv); s = lim(t * uv - uw);
    u.scale(s, ra); v.scale(t, rb); way.copy(w); way.vadd(ra, way); way.vsub(rb, way); const far = way.length(); if (far >= NEAR || far < 1e-5) return;
    way.scale(1 / far, way); a.getVelocityAtWorldPoint(ra.vadd(a.position), va); b.getVelocityAtWorldPoint(rb.vadd(b.position), vb);
    const speed = va.vsub(vb).dot(way), arm = (r, body) => { r.cross(way, push); body.invInertiaWorld.vmult(push, push); return push.cross(r).dot(way); };
    if (speed < 0) { const much = -(1 + (speed < -1 ? 0.45 : 0)) * speed / (2 + arm(ra, a) + arm(rb, b)); a.applyImpulse(way.scale(much), ra); b.applyImpulse(way.scale(-much), rb); note(i, j, -speed, { x: (a.position.x + b.position.x) / 2, z: (a.position.z + b.position.z) / 2 }); }
    const apart = (NEAR - far) * 0.12; a.position.addScaledVector(apart, way, a.position); b.position.addScaledVector(-apart, way, b.position);
  }
  const frames = [], firsts = [9, 9, 9, 9], rests = [0, 0, 0, 0]; let top = 0, calm = 0;
  for (let step = 0; time < 1.7 && calm < 0.05; step++) {
    if (step % EVERY === 0) for (const { position: p, quaternion: q } of sticks) frames.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w);
    world.step(STEP); time += STEP; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 4; j++) meet(i, j);
    let still = true;
    sticks.forEach((b, i) => {
      top = Math.max(top, b.position.y);
      // A little drag near the end: wood on hanji does not rock for long.
      const slow = b.velocity.length() + b.angularVelocity.length() * 0.16; const low = b.position.y < 0.3 || (falls && i === 3 && b.position.y < FLOOR + 0.3); if (low && time > 0.6 && slow < 5) { b.angularVelocity.scale(0.975, b.angularVelocity); b.velocity.scale(0.985, b.velocity); }
      if (slow > 0.4) { still = false; rests[i] = time; }
    });
    for (const [at, i, mate] of hits) if (mate < 0 && firsts[i] === 9) firsts[i] = at;
    calm = still ? calm + STEP : 0;
  }
  if (calm < 0.05 || time < 1.0 || time > 1.5) return time < 1 ? "short" : calm < 0.05 ? "never" : "long";
  if (top > 3.7 || top < 2.3) return "high";
  const up = new Vec3(), along = new Vec3(), ends = [];
  let flats = 0;
  for (const [i, b] of sticks.entries()) {
    b.quaternion.vmult(new Vec3(0, 1, 0), up); b.quaternion.vmult(new Vec3(0, 0, 1), along);
    if (Math.abs(up.y) < 0.95 || Math.abs(along.y) > 0.05) return "lean";
    const out = falls && i === 3;
    if (out ? b.position.x < EDGE + 0.45 || b.position.x > EDGE + 1.35 || Math.abs(b.position.z) > 2.2 || b.position.y > 0 : Math.abs(b.position.x) > 2.05 || b.position.z > 1.35 || b.position.z < -2.2) return "far";
    if (up.y > 0) flats++;
    ends.push({ x: b.position.x, z: b.position.z, a: Math.atan2(along.x, along.z), up: up.y > 0 });
  }
  // Nothing lies on or against something else.
  const clear = (a, b) => { for (const t of [a.a, b.a]) for (const [nx, nz] of [[Math.sin(t), Math.cos(t)], [Math.cos(t), -Math.sin(t)]]) { const wide = (e) => Math.abs(nx * Math.sin(e.a) + nz * Math.cos(e.a)) * (HALF + 0.05) + Math.abs(nx * Math.cos(e.a) - nz * Math.sin(e.a)) * (R + 0.05); if (Math.abs((a.x - b.x) * nx + (a.z - b.z) * nz) > wide(a) + wide(b)) return true; } return false; };
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) if (!clear(ends[i], ends[j])) return "touch";
  for (let k = 0; k < frames.length; k += 7) if (frames[k + 1] < 0.6 && (k / 7 % 4 !== 3 || !falls) && Math.hypot(frames[k], frames[k + 2] - MIDDLE) > 3.3) return "roams";
  const spread = (list) => Math.max(...list) - Math.min(...list), sorted = [...rests].sort((a, b) => a - b);
  if (spread(firsts.slice(0, falls ? 3 : 4)) < 0.05 || sorted[3] - sorted[0] < 0.1) return "together";
  // How differently they lie, how many knock in the air and how far they are from each other
  let turn = 9; for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) { const d = Math.abs(ends[i].a - ends[j].a) % Math.PI; turn = Math.min(turn, Math.min(d, Math.PI - d)); }
  const air = hits.filter(([at, , mate]) => mate >= 0 && at < 0.5).length, score = Math.min(0.5, turn) * 1.4 + Math.min(3, air) * 0.25 - Math.abs(time - 1.28) * 1.2 - Math.abs(top - 3) * 0.3 + Math.min(0.3, spread(firsts)) - Math.hypot(ends.reduce((s, e) => s + e.x, 0), ends.reduce((s, e) => s + e.z - MIDDLE, 0)) * 0.05;
  return { seed, flats, score, time, top, hits, frames, turn, air, ends };
}

if (isMainThread && process.argv[1]?.endsWith("build.mjs")) {
  const seconds = Number(process.argv[2] ?? 60), many = Math.max(2, availableParallelism() - 2), found = Array.from({ length: 10 }, () => []), why = {}; let tried = 0;
  await Promise.all(Array.from({ length: many }, (_, n) => new Promise((done) => new Worker(new URL(import.meta.url), { workerData: { n, many, seconds } }).on("message", (m) => { tried += m.tried; for (const [k, v] of Object.entries(m.why)) why[k] = (why[k] ?? 0) + v; for (const one of m.good) found[one.kind].push(one); }).on("exit", done).on("error", (e) => { throw e; }))));
  console.log(`${tried} throws`, why, found.map((list) => list.length).join(" "));
  const picked = found.flatMap((list, kind) => list.sort((a, b) => b.score - a.score).slice(0, kind < 5 ? KEEP : KEEP_FALLEN).map((one) => ({ ...one, kind })));
  for (const one of picked) console.log(one.kind, one.seed, one.time.toFixed(2), "top", one.top.toFixed(1), "turn", one.turn.toFixed(2), "air", one.air, "hits", one.hits.length, one.score.toFixed(2));
  // Head: how many; then for each: kind, frames, hits. Places are kept in 1/4096, turns in 1/32767, hits as [ms, stick, other, power * 100, x, z].
  const size = 2 + picked.length * 3 + picked.reduce((sum, { frames, hits }) => sum + frames.length + hits.length * 6, 0), data = new Int16Array(size); let at = 0;
  data[at++] = picked.length; data[at++] = Math.round(1000 * STEP * EVERY * 100);
  for (const { kind, frames, hits } of picked) { data[at++] = kind; data[at++] = frames.length / 28; data[at++] = hits.length; }
  for (const { frames, hits } of picked) {
    frames.forEach((value, i) => { data[at++] = Math.round(value * (i % 7 < 3 ? 4096 : 32767)); });
    for (const [time, one, mate, power, x, z] of hits) for (const value of [time * 1000, one, mate, Math.min(300, power * 10), x * 4096, z * 4096]) data[at++] = Math.round(value);
  }
  writeFileSync(new URL("../../public/yutnori/throws.bin", import.meta.url), Buffer.from(data.buffer));
  console.log(`${(size * 2 / 1024).toFixed(0)} KB, flat side ${FLAT.toFixed(4)} above the middle`);
} else if (!isMainThread) {
  const { n, many, seconds } = workerData, until = Date.now() + seconds * 1000, good = [], why = {}; let tried = 0;
  for (let seed = n + 1; Date.now() < until; seed += many) {
    const falls = tried % 3 === 2, made = attempt(seed, falls); tried++;
    if (typeof made === "string") why[made] = (why[made] ?? 0) + 1; else good.push({ ...made, kind: made.flats + (falls ? 5 : 0) });
  }
  const best = []; for (let k = 0; k < 10; k++) best.push(...good.filter((one) => one.kind === k).sort((a, b) => b.score - a.score).slice(0, 12));
  parentPort.postMessage({ tried, why, good: best });
}
