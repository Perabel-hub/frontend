import * as THREE from "three";
import { isSolid, paintSprites, SHEET, spriteOf, type Sprite } from "@/features/perabel/games/mahjong/effects/engine/atlas";
import { luck } from "@/features/perabel/shared/effects/clock";
import { fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** One piece that flies. Everything about its way is told when it leaves; from then on the graphics card moves it alone. */
export type Spark = {
  sprite: Sprite; x: number; y: number; z: number; vx: number; vy: number; vz: number;
  /** Seconds until it leaves, and how long it lives. */
  wait: number; life: number;
  size: number; end: number; /** Turned at first, and how fast it turns. */ angle: number; spin: number;
  color: THREE.Color; fade: THREE.Color; power: number; alpha: number;
  gravity: number; drag: number; /** How far the air carries it aside. */ air: number; /** Longer the faster it is. */ stretch: number;
  /** Where it is drawn to, how strongly from 0 to 1, and how many times it circles that place on its way. */
  tx: number; ty: number; tz: number; pull: number; swirl: number;
  /** It turns over in the air and glints, as leaves and gold do. */
  tumble: number; twinkle: number; /** It falls on the floor of the scene and stays there. */ lands: boolean;
};
const usual = { sprite: "mote" as Sprite, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wait: 0, life: 1, size: 0.05, end: -1, angle: 0, spin: 0, power: 1, alpha: 1, gravity: 0, drag: 0, air: 0, stretch: 0, tx: 0, ty: 0, tz: 0, pull: 0, swirl: 0, tumble: 0, twinkle: 0, lands: false };
const PARTS = { place: 4, way: 4, form: 4, tone: 4, late: 4, force: 4, goal: 4, more: 4 } as const;
type Part = keyof typeof PARTS;

const vertex = /* glsl */ `
attribute vec4 place, way, form, tone, late, force, goal, more;
uniform float now, floorAt, tall; uniform vec3 swirlWay;
varying vec2 spot; varying vec4 color; varying float solid, glint;
vec3 whereAt(float t) {
  float k = force.y, e = k > 0.01 ? (1.0 - exp(-k * t)) / k : t, seed = more.w;
  vec3 p = place.xyz + way.xyz * e;
  p.y -= force.x * (k > 0.01 ? (t - e) / k : 0.5 * t * t);
  float much = force.z * t;
  p += much * vec3(sin(t * 2.1 + seed * 40.0) + 0.5 * sin(t * 4.7 + seed * 91.0), 0.6 * sin(t * 2.7 + seed * 63.0), cos(t * 1.9 + seed * 77.0) + 0.5 * cos(t * 5.1 + seed * 23.0));
  if (abs(goal.w) > 0.0) {
    float u = clamp(t / way.w, 0.0, 1.0); u = u * u * (3.0 - 2.0 * u) * abs(goal.w);
    vec3 off = p - goal.xyz; float a = more.x * 6.2832 * u, c = cos(a), s = sin(a);
    off = off * c + cross(swirlWay, off) * s + swirlWay * dot(swirlWay, off) * (1.0 - c);
    p = goal.xyz + off * (1.0 - u);
  }
  if (more.y > 0.5 && p.y < floorAt) p.y = floorAt + min(0.25, (floorAt - p.y) * 0.22) * exp(-t * 1.6);
  return p;
}
void main() {
  float t = now - place.w, u = t / way.w;
  if (t < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float cell = floor(abs(form.x) + 0.5) - 1.0; solid = step(0.0, form.x);
  vec3 at = whereAt(t); vec4 seen = viewMatrix * modelMatrix * vec4(at, 1.0);
  float size = mix(form.y, form.z, 1.0 - (1.0 - u) * (1.0 - u)) * length(modelMatrix[0].xyz);
  vec2 corner = position.xy, off;
  float turn = form.w + late.w * t, flip = more.z * (t * 1.7 + more.w * 20.0);
  glint = 1.0;
  if (more.z > 0.0) { float side = cos(flip); corner.y *= mix(1.0, side, 0.92); glint = 0.55 + 1.5 * pow(abs(sin(flip + 0.7)), 9.0) + 0.25 * side; }
  if (force.w > 0.0) {
    vec3 next = mat3(viewMatrix) * mat3(modelMatrix) * (whereAt(t + 0.016) - at) / 0.016; vec2 run = next.xy; float fast = length(run);
    vec2 ahead = fast > 1e-3 ? run / fast : vec2(1.0, 0.0);
    off = ahead * corner.x * (size + fast * force.w) + vec2(-ahead.y, ahead.x) * corner.y * size;
  } else { float c = cos(turn), s = sin(turn); off = mat2(c, s, -s, c) * corner * size; }
  seen.xy += off; gl_Position = projectionMatrix * seen;
  spot = (vec2(mod(cell, ${SHEET.columns}.0), ${SHEET.rows - 1}.0 - floor(cell / ${SHEET.columns}.0)) + position.xy * 0.49 + 0.5) / vec2(${SHEET.columns}.0, ${SHEET.rows}.0);
  float shown = smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.55, 1.0, u));
  if (tone.w < 0.0) shown *= 0.55 + 0.45 * sin(t * -tone.w + more.w * 50.0);
  color = vec4(mix(tone.rgb, late.rgb, u), shown * goal_alpha());
}`;
const fragment = /* glsl */ `
uniform sampler2D sheet; varying vec2 spot; varying vec4 color; varying float solid, glint;
void main() {
  vec4 ink = texture2D(sheet, spot); float a = ink.a * color.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(ink.rgb * color.rgb * color.a * glint, 1.0);
  ${fxOut}
  gl_FragColor.a = a * solid;
}`;

/** Thousands of pieces in one draw call. Leaves, stones and smoke cover what is behind them, and light adds to it. */
export function createSparks(parent: THREE.Object3D, most: number, { floor = -1e3, order = 8, depth = true } = {}) {
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  const parts = {} as Record<Part, THREE.InstancedBufferAttribute>;
  for (const name of Object.keys(PARTS) as Part[]) shape.setAttribute(name, parts[name] = new THREE.InstancedBufferAttribute(new Float32Array(most * PARTS[name]), PARTS[name]).setUsage(THREE.DynamicDrawUsage));
  parts.way.array.fill(0.0001);
  shape.instanceCount = 0;
  const sheet = paintSprites(), uniforms = { now: { value: 0 }, floorAt: { value: floor }, sheet: { value: sheet }, tall: { value: 1 }, swirlWay: { value: new THREE.Vector3(0, 0, 1) } };
  // How strongly a piece covers is kept in the whole part of its pull, because every place is taken.
  const material = new THREE.ShaderMaterial({ vertexShader: vertex.replace("goal_alpha()", "opacity"), fragmentShader: fragment, uniforms, transparent: true, depthWrite: false, depthTest: depth, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  material.vertexShader = `attribute float opacity;\n${material.vertexShader}`;
  const opacity = new THREE.InstancedBufferAttribute(new Float32Array(most), 1).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute("opacity", opacity);
  const mesh = new THREE.Mesh(shape, material);
  mesh.frustumCulled = false; mesh.renderOrder = order; mesh.userData.unlit = mesh.userData.moves = true;
  parent.add(mesh);
  const one: Spark = { ...usual, color: new THREE.Color(), fade: new THREE.Color() };
  let next = 0, time = 0, until = 0, dirty = -1, sent = 0;
  const ends = new Float32Array(most);
  /** Tells the graphics card about the pieces that are new. */
  function flush() {
    if (dirty < 0) return;
    const count = sent >= most ? most : (next - dirty + most) % most || most;
    for (const part of [...Object.values(parts), opacity]) {
      part.clearUpdateRanges();
      if (dirty + count <= most) part.addUpdateRange(dirty * part.itemSize, count * part.itemSize);
      else { part.addUpdateRange(dirty * part.itemSize, (most - dirty) * part.itemSize); part.addUpdateRange(0, (dirty + count - most) * part.itemSize); }
      part.needsUpdate = true;
    }
    dirty = -1; sent = 0;
  }
  return {
    mesh, uniforms,
    /** Sends so many at once; `make` changes what is special about each of them. */
    emit(count: number, make: (spark: Spark, index: number) => void) {
      for (let i = 0; i < count; i++) {
        Object.assign(one, usual); one.color.set(0xffffff); one.fade.set(0x000000); one.fade.r = -1;
        make(one, i);
        const at = next, { color, fade, power } = one, solid = isSolid(one.sprite), end = one.end < 0 ? one.size : one.end;
        if (fade.r < 0) fade.copy(color);
        parts.place.setXYZW(at, one.x, one.y, one.z, time + one.wait);
        parts.way.setXYZW(at, one.vx, one.vy, one.vz, Math.max(0.02, one.life));
        parts.form.setXYZW(at, (spriteOf(one.sprite) + 1) * (solid ? 1 : -1), one.size, end, one.angle);
        parts.tone.setXYZW(at, color.r * power, color.g * power, color.b * power, one.twinkle ? -one.twinkle : 0);
        parts.late.setXYZW(at, fade.r * power, fade.g * power, fade.b * power, one.spin);
        parts.force.setXYZW(at, one.gravity, one.drag, one.air, one.stretch);
        parts.goal.setXYZW(at, one.tx, one.ty, one.tz, one.pull);
        parts.more.setXYZW(at, one.swirl, Number(one.lands), one.tumble, luck.next());
        opacity.setX(at, one.alpha);
        ends[at] = time + one.wait + one.life; until = Math.max(until, ends[at]);
        if (dirty < 0) dirty = at;
        sent++; next = (next + 1) % most; shape.instanceCount = Math.max(shape.instanceCount, at + 1);
      }
    },
    /** Goes on to this second. Returns whether anything still flies. */
    step(now: number) { time = now; uniforms.now.value = now; flush(); mesh.visible = now < until; return now < until; },
    get time() { return time; },
    /** How many fly now. Only asked while somebody measures. */
    get alive() { let n = 0; for (let i = 0; i < shape.instanceCount; i++) if (ends[i] > time) n++; return n; },
    clear() { ends.fill(0); parts.way.array.fill(0.0001); parts.way.clearUpdateRanges(); parts.way.needsUpdate = true; until = 0; next = 0; shape.instanceCount = 0; dirty = -1; sent = 0; },
    dispose() { mesh.removeFromParent(); shape.dispose(); material.dispose(); sheet.dispose(); },
  };
}
export type Sparks = ReturnType<typeof createSparks>;
