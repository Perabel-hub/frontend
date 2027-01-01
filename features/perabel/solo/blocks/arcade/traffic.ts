import * as THREE from "three";
import { box, group, lathe, put, rod, slab, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { weld } from "@/features/perabel/games/table/stage/weld";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import { body, dent, fin, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

const { smoothstep, lerp } = THREE.MathUtils;
const between = (from: number, to: number) => from + Math.random() * (to - from);
/** Welds one thing that moves as a whole; its own moving parts are joined for themselves. */
function whole(it: THREE.Object3D, parts: THREE.Object3D[] = []) {
  it.userData.moves = false;
  for (const part of parts) { weld(part); part.userData.moves = true; }
  weld(it);
  it.userData.moves = true;
  return it;
}

/** Somebody small and green with large eyes. Its feet are never seen. */
function createAlien(parent: THREE.Object3D, stuff: Stuff, tone: number) {
  const it = group(parent, [0, 0, 0]), skin = stuff("skin", tone, .45, {}, { fine: .8, scatter: 0xc8ff9a }), eye = new THREE.MeshPhysicalMaterial({ color: 0x07090d, roughness: .06, clearcoat: 1 }), shine = new THREE.MeshBasicMaterial({ color: 0xffffff }), suit = stuff("cloth", 0x6a5bd0, .7, {}, { fine: 1.2 });
  put(it, dent(lump(1.5, 14), at => 1 + .2 * smoothstep(at.y, -.4, 1.4) - .22 * smoothstep(-at.y, .2, 1.5)).scale(1.15, 1, .95), skin, [0, 2.6, 0]);
  for (const s of [-1, 1]) {
    put(it, new THREE.SphereGeometry(.56, 26, 18).scale(.8, 1.1, .5), eye, [s * .68, 2.66, 1.18], { y: s * .42, z: -s * .35 });
    put(it, new THREE.SphereGeometry(.13, 12, 8), shine, [s * .68 + .12, 2.98, 1.5]);
    put(it, stem([[s * .5, 4, 0], [s * .75, 4.7, .1], [s * 1.2, 5.1, .2]], t => .09 * (1.2 - t * .5), 14, 8), skin);
    put(it, new THREE.SphereGeometry(.23, 14, 10), stuff("glaze", 0xffe14d, .3, { emissive: 0xffc21a, emissiveIntensity: 1.6 }), [s * 1.24, 5.16, .2]);
  }
  put(it, stem([[-.42, 1.78, 1.12], [0, 1.6, 1.24], [.42, 1.78, 1.12]], t => .065 * Math.sin(Math.PI * (.1 + t * .8)), 16, 8), eye);
  put(it, stem([[0, -2.4, 0], [0, -1, 0], [0, .4, 0], [0, 1.5, 0]], t => .95 - t * .55, 20, 20), suit);
  put(it, new THREE.TorusGeometry(.5, .12, 10, 26).rotateX(Math.PI / 2), stuff("glaze", 0xffc94a, .3), [0, 1.25, 0]);
  const arms = [-1, 1].map(s => {
    const arm = group(it, [s * .55, .9, 0]);
    put(arm, stem([[0, 0, 0], [s * .8, .1, .2], [s * 1.5, .8, .4], [s * 1.7, 1.7, .5]], t => .2 * (1.1 - t * .45), 20, 10), skin);
    for (let k = -1; k < 2; k++) { put(arm, stem([[s * 1.7, 1.6, .5], [s * 1.7 + k * .28, 2.05, .55], [s * 1.7 + k * .4, 2.4, .6]], () => .09, 8, 8), skin); put(arm, new THREE.SphereGeometry(.17, 10, 8), skin, [s * 1.7 + k * .4, 2.44, .6]); }
    return arm;
  });
  whole(it, arms);
  return { it, arms };
}

/** The glow behind an engine; `strength` is how hard it works. */
function plume(parent: THREE.Object3D, [x, y, z]: Place3, r: number, long: number, color: number) {
  const made = new THREE.Mesh(new THREE.CylinderGeometry(.12, 1, 1, 20, 8, true).translate(0, .5, 0).rotateZ(Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { color: { value: new THREE.Color(color) }, strength: { value: 1 }, time: { value: 0 } },
    vertexShader: "varying float on; varying vec3 up, eye; void main() { on = -position.x; up = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); eye = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: `varying float on; varying vec3 up, eye; uniform vec3 color; uniform float strength, time;
      void main() {
        float fade = pow(1.0 - on, 2.2) * (0.86 + 0.14 * sin(time * 60.0 - on * 22.0)), core = pow(abs(dot(normalize(up), eye)), 2.0);
        gl_FragColor = vec4(mix(color, vec3(1.0), core * pow(1.0 - on, 6.0)) * fade * core * strength * 1.7, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  made.position.set(x, y, z);
  made.scale.set(long, r, r);
  made.userData.moves = true;
  parent.add(made);
  return made.material;
}

/** What flies past now and then: a fighter, a freighter and a saucer. */
type Craft = { root: THREE.Object3D; kind: "fighter" | "freighter" | "saucer"; flames: THREE.ShaderMaterial[]; spin?: THREE.Object3D; way: THREE.CatmullRomCurve3; t: number; lasts: number; said: boolean };

/** Ships that pass and aliens that pop up beside the machine, each time somewhere else; a great clear calls them all. */
export function createTraffic(space: THREE.Object3D, stuff: Stuff, tell: Tell) {
  const narrow = innerWidth < innerHeight, hull = stuff("brushed", 0xdfe4ea, .36, { metalness: .5 }, { fine: .5 }), dark = stuff("plastic", 0x2a313d, .45), red = stuff("glaze", 0xe2452f, .3), glass = new THREE.MeshPhysicalMaterial({ color: 0x1c3a5c, metalness: .7, roughness: .06, clearcoat: 1 }), lit = stuff("glaze", 0x9fe8ff, .2, { emissive: 0x6fdcff, emissiveIntensity: 2.2 }), warm = stuff("glaze", 0xffd9a0, .2, { emissive: 0xffb85c, emissiveIntensity: 2 });
  const crafts: Craft[] = [], craft = (kind: Craft["kind"]) => { const root = group(space, [0, 0, 0]); root.visible = false; const each: Craft = { root, kind, flames: [], way: new THREE.CatmullRomCurve3([new THREE.Vector3()]), t: 1, lasts: 1, said: false }; crafts.push(each); return each; };
  for (let n = 0; n < 3; n++) {
    const { root, flames } = craft("fighter"), paint = n === 1 ? stuff("glaze", 0x2f8fd8, .3) : n ? stuff("glaze", 0xf2b233, .3) : red;
    put(root, body([[7, 0, 0, 0, 0], [6.4, 0, .18, .16, .2], [4, 0, .5, .4, .55], [1, .05, .95, .7, 1.05], [-2, .05, 1, .75, 1.3], [-4.6, 0, .8, .7, 1.2], [-4.9, 0, .55, .5, .9], [-4.9, 0, 0, 0, 0]], 46, 26), hull);
    put(root, body([[3.6, .45, 0, 0, 0], [3.2, .42, .3, .2, .28], [1.8, .6, .66, .3, .5], [.2, .75, .5, .3, .5], [-1, .8, 0, 0, 0]], 26, 18), glass);
    for (const s of [-1, 1]) {
      put(root, fin([[.8, 0, s * .8, -4, 0, s * .9, .34], [-1.4, -.25, s * 3.6, -4.3, -.25, s * 3.6, .2], [-3.1, -.45, s * 5.8, -4.7, -.45, s * 5.8, .08]], 16, 14), hull);
      put(root, fin([[-1.9, -.26, s * 3.7, -3.1, -.26, s * 3.7, .26], [-3.2, -.45, s * 5.6, -3.9, -.45, s * 5.6, .13]], 10, 12), paint);
      put(root, fin([[-2.4, .6, s * .8, -4.6, .6, s * .8, .2], [-4, 2.5, s * 1.5, -5.3, 2.5, s * 1.5, .06]], 12, 12), paint);
      put(root, rod(.13, 3.6, .1, 10).rotateZ(Math.PI / 2), dark, [-1.2, -.5, s * 5.8]);
      put(root, rod(.56, 1.6, .64, 20).rotateZ(Math.PI / 2), dark, [-4.9, 0, s * .8]); put(root, new THREE.CircleGeometry(.5, 20).rotateY(-Math.PI / 2), lit, [-5.72, 0, s * .8]);
      flames.push(plume(root, [-5.7, 0, s * .8], .52, 7.5, 0x4cc4ff));
      put(root, new THREE.SphereGeometry(.14, 10, 8), s < 0 ? red : lit, [-4, -.4, s * 5.9]);
    }
    for (let i = 0; i < 5; i++) put(root, slab(.7, 1.2 - i * .12, .14, .12, .04), i % 2 ? dark : paint, [-1.6 - i * .6, 1.12 - i * .04, 0]);
    whole(root);
  }
  {
    // A freighter: a bridge with lit windows, a long spine with boxes of many colours, and four engines
    const { root, flames } = craft("freighter"), colors = [0xd9532f, 0x2f7fb5, 0xe0a92e, 0x5f8f4e, 0x8a8f98].map(color => stuff("plastic", color, .55, {}, { fine: .8 }));
    put(root, body([[15.5, 0, 0, 0, 0], [15, 0, 1, 1, 1.2], [12, .3, 2.1, 1.7, 2.3], [8.6, .3, 2.3, 1.9, 2.5], [8.2, .3, 0, 0, 0]], 30, 26), hull);
    put(root, slab(3.4, 3.2, 1.8, .6, .2), hull, [10, 4, 0]); put(root, slab(1.2, 2.9, .8, .3, .1), glass, [11.5, 3.6, 0]);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) put(root, new THREE.SphereGeometry(.17, 10, 8), warm, [9 + i * .8, .8, s * (2.42 - Math.max(0, i - 4) * .22)]);
    put(root, rod(.7, 24, .7, 12).rotateZ(Math.PI / 2), dark, [-2.5, 0, 0]);
    for (let i = 0; i < 6; i++) for (const y of [-1, 1]) for (const s of [-1, 1]) { const at: Place3 = [6 - i * 3, y * 1.5, s * 1.5]; put(root, box(2.7, 2.6, 2.6), colors[(i * 7 + y + s * 3 + 8) % 5], at); for (let k = -1; k < 2; k++) put(root, box(.12, 2.72, 2.72), dark, [at[0] + k * .95, at[1], at[2]]); }
    put(root, slab(3.4, 7, 5.6, .8, .3), hull, [-13.4, 2.8, 0]);
    for (const y of [-1.5, 1.5]) for (const s of [-1, 1]) { put(root, lathe([[.8, 0], [1.2, -1.4], [1.1, -1.5], [.7, -.1]], 24), dark, [-15.2, y, s * 1.9], { z: -Math.PI / 2 }); put(root, new THREE.CircleGeometry(.85, 20).rotateY(-Math.PI / 2), warm, [-15.4, y, s * 1.9]); flames.push(plume(root, [-16.4, y, s * 1.9], 1.05, 9, 0xff9a3c)); }
    put(root, rod(.06, 4, .06, 6), hull, [9.2, 5.6, .8]); put(root, new THREE.SphereGeometry(.2, 10, 8), red, [9.2, 7.6, .8]);
    whole(root);
  }
  const saucer = craft("saucer"), pilot = group(saucer.root, [0, .3, 0]), ring = saucer.spin = group(saucer.root, [0, 0, 0]);
  put(saucer.root, lathe([[0, -1.3], [1.6, -1.25], [3, -.9], [6.6, -.1], [6.9, .12], [6.6, .34], [3.4, 1.05], [2.6, 1.15], [0, 1.15]], 72), hull);
  put(saucer.root, new THREE.TorusGeometry(2.75, .2, 12, 50).rotateX(Math.PI / 2), dark, [0, 1.15, 0]);
  put(saucer.root, lathe([[0, -1.55], [1.1, -1.5], [1.5, -1.25]], 40), lit);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; put(ring, new THREE.SphereGeometry(.3, 12, 10), [lit, warm, stuff("glaze", 0xff6ac8, .2, { emissive: 0xff3fb0, emissiveIntensity: 2 })][i % 3], [Math.cos(a) * 5.6, .5, Math.sin(a) * 5.6]); }
  const driver = createAlien(pilot, stuff, 0x7ed957);
  driver.it.scale.setScalar(.62);
  driver.it.position.y = .7;
  const dome = put(saucer.root, new THREE.SphereGeometry(2.7, 36, 20, 0, 7, 0, 1.6).scale(1, 1.25, 1), new THREE.MeshPhysicalMaterial({ color: 0xbfefff, roughness: .04, transparent: true, opacity: .22, clearcoat: 1, depthWrite: false }), [0, 1.15, 0]);
  dome.userData.moves = pilot.userData.moves = true;
  dome.renderOrder = 2;
  whole(saucer.root, [ring]);

  // Places from which somebody can look out: behind the sun sails, or from the edges behind the glass on an upright screen
  const hiding = narrow ? [{ from: [-16, 2, -9], to: [-6, 4, -9], lean: -.5 }, { from: [16, 1, -9], to: [6.5, 3, -9], lean: .5 }, { from: [-4, -24, -9], to: [-4, -9, -9], lean: -.1 }]
    : [{ from: [-20, -3, -3.4], to: [-20, 4.6, -3.4], lean: .12 }, { from: [20, -3, -3.4], to: [20, 4.6, -3.4], lean: -.12 }, { from: [-20, -4, -3.4], to: [-27, -1, -3.4], lean: .7 }, { from: [20, -4, -3.4], to: [27, -1, -3.4], lean: -.7 }];
  const aliens = [0x7ed957, 0xb58cff, 0x57d9c4].map(tone => { const each = createAlien(space, stuff, tone); each.it.visible = false; return { ...each, t: Infinity, lasts: 3.4, glad: false, spot: hiding[0], size: narrow ? .8 : 1.25 }; });
  const at = new THREE.Vector3(), next = new THREE.Vector3(), before = new THREE.Vector3(), aim = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3();
  const from = new THREE.Vector3(), to = new THREE.Vector3();

  /** Sends one of them on a way of its own, from one side of the picture to the other. */
  function send(each: Craft, wait = 0, lane?: { side: number; y: number; z: number }) {
    const side = lane?.side ?? (Math.random() < .5 ? -1 : 1), slow = each.kind === "freighter", z = lane?.z ?? (slow ? between(-150, -105) : each.kind === "saucer" ? between(-34, -20) : between(-90, -28)), wide = (50 - z) * (narrow ? .3 : .68) + 18, y = lane?.y ?? between(-.06, .2) * (50 - z);
    const points = each.kind === "saucer"
      // It comes in, stops to look on both sides of the board, and is gone at once.
      ? [[-side * wide, y + 8, z - 40], [-side * wide * (narrow ? .2 : .42), y + 1, z], [-side * wide * (narrow ? .12 : .38), y - 2, z + 2], [side * wide * (narrow ? .14 : .36), y + 5, z], [side * wide * (narrow ? .16 : .4), y + 1, z + 3], [side * wide * 1.3, y + 42, z - 130]]
      : [[-side * wide, y, z + between(-14, 14)], [-side * wide * .35, y + between(-6, 6), z], [side * wide * .35, y + between(-6, 8), z - 8], [side * wide * 1.1, y + between(-10, 16), z - (slow ? 10 : 50)]];
    each.way = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, "centripetal");
    each.lasts = slow ? 21 : each.kind === "saucer" ? 9.5 : between(4.2, 6);
    each.t = -wait / each.lasts;
    each.said = false;
  }
  function pop(glad: boolean, wait = 0, not: unknown = null) {
    const each = aliens.filter(one => one.t > one.lasts + .6).sort(() => Math.random() - .5)[0], free = hiding.filter(spot => spot !== not && aliens.every(one => one.t > one.lasts || one.spot !== spot)), spot = free[Math.floor(Math.random() * free.length)];
    if (!each || !spot) return;
    each.spot = spot; each.t = -wait; each.glad = glad; each.lasts = glad ? 4.2 : between(2.6, 3.8);
  }
  const idle = () => crafts.filter(each => each.t >= 1);
  let ships = between(3, 7), faces = between(7, 13), last = 0, clock = 0;
  return {
    call() {
      // A squadron salutes, and everybody comes to look.
      const side = Math.random() < .5 ? -1 : 1, y = between(8, 16);
      crafts.filter(each => each.kind === "fighter" && each.t >= 1).forEach((each, i) => send(each, .5 + i * .22, { side, y: y - i * 5, z: -44 - i * 9 }));
      pop(true, .5); pop(true, .8);
    },
    step(seconds: number) {
      const passed = Math.min(.1, Math.max(0, seconds - last));
      last = seconds; clock += passed;
      ships -= passed; faces -= passed;
      if (ships < 0) { ships = between(7, 15); const free = idle(), each = free[Math.floor(Math.random() * free.length)]; if (each && free.length > crafts.length - 2) send(each); }
      if (faces < 0) { faces = between(9, 19); pop(false); }
      for (const each of crafts) {
        const { root, kind, way, flames, spin } = each;
        if (each.t >= 1) { root.visible = false; continue; }
        each.t += passed / each.lasts;
        root.visible = each.t > 0 && each.t < 1;
        if (!root.visible) continue;
        // The saucer stops and darts; a ship keeps its pace.
        const t = each.t, on = kind === "saucer" ? t < .3 ? lerp(0, .32, 1 - (1 - t / .3) ** 3) : t < .46 ? lerp(.32, .4, (t - .3) / .16) : t < .6 ? lerp(.4, .6, smoothstep(t, .46, .6)) : t < .84 ? lerp(.6, .7, (t - .6) / .24) : lerp(.7, 1, ((t - .84) / .16) ** 2.6) : t;
        way.getPoint(on, at);
        root.position.copy(at);
        if (kind === "saucer") {
          root.position.y += Math.sin(clock * 2.3) * .7;
          way.getPoint(Math.min(1, on + .01), next);
          root.rotation.set(.3 + Math.sin(clock * 1.9) * .08, 0, THREE.MathUtils.clamp((at.x - next.x) * .12, -.5, .5) + Math.sin(clock * 1.4) * .1);
          spin!.rotation.y = clock * 1.8;
          driver.it.rotation.y = Math.sin(clock * 1.1) * .5;
          driver.arms.forEach((arm, i) => { arm.rotation.z = i ? Math.sin(clock * 9) * .35 : .3; });
        } else {
          way.getTangent(on, next).normalize();
          way.getTangent(Math.min(1, on + .04), before).normalize();
          // Its nose is at x; it leans into its turns.
          right.crossVectors(next, up).normalize();
          const lean = kind === "fighter" ? THREE.MathUtils.clamp(before.sub(next).dot(right) * 9, -1, 1) + .25 * Math.sin(clock * .8 + each.lasts) : 0, top = before.crossVectors(right, next).applyAxisAngle(next, lean);
          right.crossVectors(next, top);
          root.quaternion.setFromRotationMatrix(aim.makeBasis(next, top, right));
        }
        for (const flame of flames) { flame.uniforms.time.value = clock; flame.uniforms.strength.value = .8 + .2 * Math.sin(clock * 31); }
        if (!each.said && t > .12) { each.said = true; tell(kind === "saucer" ? "saucer" : "ship", Math.sign(at.x) * .7); }
      }
      for (const each of aliens) {
        const { it, arms, lasts, glad, spot, size } = each, was = each.t;
        each.t += passed;
        const { t } = each;
        it.visible = t > 0 && t < lasts;
        if (!it.visible) continue;
        if (was <= 0) tell("alien", Math.sign(spot.to[0]) * .6);
        // It shoots up a little too far, looks about, waves, and ducks.
        const rise = Math.min(1, t / .42), out = Math.max(0, (t - lasts + .3) / .3), high = (1 - (1 - rise) ** 3) + Math.sin(rise * Math.PI) * .16 - out * out;
        from.fromArray(spot.from); to.fromArray(spot.to);
        it.position.lerpVectors(from, to, high);
        if (glad) it.position.y += Math.abs(Math.sin(t * 7)) * .7;
        it.scale.set(size * (1 - .14 * Math.sin(rise * Math.PI)), size * (1 + .2 * Math.sin(rise * Math.PI)), size);
        it.rotation.set(0, glad ? 0 : Math.sin(t * 2.1) * .6 - Math.sign(to.x) * .25, spot.lean + Math.sin(t * 3.4) * .07);
        arms.forEach((arm, i) => { arm.rotation.z = (i ? 1 : -1) * (glad ? Math.sin(t * 13) * .32 - .3 : (i === 1) === (to.x > 0) ? Math.sin(t * 10) * .34 - .25 : -1.1); });
      }
    },
  };
}
