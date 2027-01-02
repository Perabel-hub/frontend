import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import type { Mirrors } from "@/features/perabel/games/table/stage/effects/mirrors";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { body, fin, join } from "@/features/perabel/solo/blocks/arcade/models";
import { FALL, shoreAt, WATER, type Heights } from "@/features/perabel/solo/blocks/arcade/garden/ground";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";
import type { Wind } from "@/features/perabel/solo/blocks/arcade/outdoors/wind";

const finish = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>", RINGS = 14;

/** The pond: deep green water in which the sky and the maples are mirrored, rings wherever something touches it, foam below the waterfall, and carp that go their own ways. */
export function createPond(parent: THREE.Object3D, outdoors: Outdoors, heights: Heights, wind: Wind, detailed: boolean, splash: (x: number, z: number, much: number) => void) {
  const rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)), mirror = { mirrorMap: { value: null as THREE.Texture | null }, mirrorMatrix: { value: new THREE.Matrix4() }, mirrorOn: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms: { ...outdoors.uniforms, rings: { value: rings }, bed: { value: heights.map }, ...mirror }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: "uniform mat4 mirrorMatrix; varying vec3 vPlace; varying vec4 vMirror; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vPlace = w.xyz; vMirror = mirrorMatrix * w; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: /* glsl */ `varying vec3 vPlace; varying vec4 vMirror; uniform vec4 rings[${RINGS}]; uniform sampler2D bed, mirrorMap; uniform float mirrorOn; ${outdoors.head}
      /** Small waves that the wind draws, as a slope */
      vec2 wavesAt(vec2 q, float blow) {
        vec2 sum = vec2(0.0); float part = 0.05 + 0.05 * blow;
        for (int i = 0; i < ${detailed ? 4 : 2}; i++) { float e = 0.12, t = time * (0.5 + float(i) * 0.33); vec3 s = vec3(q, t); float a = noise3(s); sum += vec2(noise3(s + vec3(e, 0.0, 0.0)) - a, noise3(s + vec3(0.0, e, 0.0)) - a) / e * part; q = mat2(0.8, 0.6, -0.6, 0.8) * q * 2.1 + vec2(time * 0.17, -time * 0.1); part *= 0.5; }
        return sum;
      }
      void main() {
        vec3 p = vPlace, toEye = normalize(cameraPosition - p); float ground = texture2D(bed, ${heights.place}).r, deep = ${WATER.toFixed(1)} - ground; if (deep < -0.35) discard;
        float blow = windAt(p.xz), far = length(cameraPosition - p); vec2 slope = wavesAt(p.xz * vec2(0.34, 0.5), blow);
        for (int i = 0; i < ${RINGS}; i++) { vec4 r = rings[i]; float age = time - r.z; if (age < 0.0 || age > 5.0) continue; vec2 d = p.xz - r.xy; float off = length(d), front = age * 5.2; slope += d / max(off, 0.3) * cos((off - front) * 2.3) * exp(-pow((off - front) * 0.42, 2.0)) * r.w * exp(-age * 0.8) * 0.3; }
        // Below the waterfall rings follow each other all the time.
        vec2 fall = p.xz - vec2(${FALL.x.toFixed(1)}, ${FALL.z.toFixed(1)}); float near = length(fall); slope += fall / max(near, 1.0) * sin(near * 1.5 - time * 5.0) * exp(-near * 0.055) * 0.11 * smoothstep(0.0, 4.0, near);
        vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y)); float edge = 0.03 + 0.97 * pow(1.0 - max(dot(n, toEye), 0.0), 4.0); vec3 way = reflect(-toEye, n); way.y = abs(way.y);
        vec3 seen = skyOf(way); if (mirrorOn > 0.5) { vec4 m = texture2D(mirrorMap, vMirror.xy / vMirror.w + slope * vec2(0.055, 0.11)); seen = mix(seen, min(m.rgb, vec3(4.0)), clamp(m.a, 0.0, 1.0)); }
        else { float trees = smoothstep(0.42, 0.62, noise3(vec3(p.xz * vec2(0.07, 0.02) + slope * 1.4, 3.0))) * smoothstep(0.5, 0.16, way.y); seen = mix(seen, vec3(0.34, 0.09, 0.03), trees * 0.7); }
        float lit = sunAt(p, 4), clear = exp(-max(deep, 0.0) * 0.55); vec3 body = mix(vec3(0.035, 0.075, 0.05), vec3(0.10, 0.15, 0.08), clear) * (skyAbove + sunTone * 0.25 * lit);
        float rim = smoothstep(0.55, 0.0, deep + slope.x * 0.6), foam = smoothstep(0.55, 0.8, noise3(vec3(p.xz * 1.5 - fall * 0.08, time * 1.3)) + 0.62 * exp(-near * 0.16)) * smoothstep(26.0, 3.0, near);
        foam = max(foam, rim * 0.35 * smoothstep(0.45, 0.7, noise3(vec3(p.xz * 2.2, time * 0.5))));
        // Gold where a small wave turns towards the sun
        float spark = pow(max(dot(way, sunWay), 0.0), 240.0) * 5.0 + pow(max(dot(way, sunWay), 0.0), 26.0) * 0.28;
        float cover = 1.0 - clear * (1.0 - edge); cover = mix(cover, 1.0, foam * 0.85) * smoothstep(-0.35, 0.1, deep);
        vec3 color = body * (1.0 - clear) * (1.0 - edge) + seen * edge + sunTone * spark * (0.25 + 0.75 * lit) * (1.0 + flare) * 0.5; color = mix(color, vec3(0.9, 0.86, 0.8) * (skyAbove + 0.25 * sunTone), foam * 0.8);
        gl_FragColor = vec4(hazed(color, p) * smoothstep(-0.35, 0.1, deep), cover); ${finish}
      }`,
  });
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(330, 84).rotateX(-Math.PI / 2), material); surface.position.set(20, WATER, -126); surface.renderOrder = 1; surface.userData.moves = surface.userData.unlit = true; parent.add(surface);

  let next = 0;
  /** Something touches the water. */
  const touch = (x: number, z: number, strength: number) => { rings[next].set(x, z, wind.time.value, strength); next = (next + 1) % RINGS; };

  // --- Carp ---
  const many = detailed ? 11 : 5, random = seeded(66), shape = join([
    body([[2.5, 0, .02, .02, .02], [2.3, 0, .2, .2, .24], [1.6, .04, .46, .4, .44], [.6, .04, .56, .5, .5], [-.6, 0, .42, .38, .36], [-1.7, 0, .2, .2, .15], [-2.1, 0, .16, .16, .05]], detailed ? 22 : 10, detailed ? 12 : 6),
    fin([[-1.9, .1, 0, -2.2, -.1, 0, .08], [-2.5, .5, 0, -3, .3, 0, .05], [-3.2, .85, 0, -3.5, .5, 0, .02]], 5, 6), fin([[-1.9, -.1, 0, -2.2, .1, 0, .08], [-2.5, -.4, 0, -3, -.2, 0, .05], [-3.1, -.7, 0, -3.4, -.4, 0, .02]], 5, 6),
    fin([[.7, .5, 0, -.5, .4, 0, .06], [.3, .85, 0, -.6, .6, 0, .03]], 4, 6), fin([[1.3, -.2, .3, .9, -.2, .3, .06], [1, -.35, 1, .5, -.35, .95, .02]], 4, 6), fin([[1.3, -.2, -.3, .9, -.2, -.3, .06], [1, -.35, -1, .5, -.35, -.95, .02]], 4, 6),
  ]);
  const swim = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4); shape.setAttribute("swim", swim);
  const fish = new THREE.InstancedMesh(shape, outdoors.paint("carp", {
    vertexHead: "attribute vec4 swim; varying vec3 vBody; varying float vOwn;",
    // A wave runs from the head to the tail and grows on its way; in a turn the whole body bends.
    move: "{ vBody = position; vOwn = swim.w; float back = (2.5 - position.x) / 5.6; transformed.z += sin(swim.x - back * 4.6) * back * back * 0.62 * swim.y + swim.z * (position.x * position.x * 0.06); }", clear: true,
    head: "varying vec3 vBody; varying float vOwn;",
    look: /* glsl */ `float patchy = noise3(vBody * vec3(0.9, 1.1, 1.3) + fract(vOwn) * 31.0), dark = noise3(vBody * 1.6 + vOwn * 53.0); vec3 red = mix(vec3(0.95, 0.24, 0.05), vec3(0.98, 0.55, 0.10), step(0.6, vOwn)); tone = mix(vec3(0.95, 0.90, 0.82), red, smoothstep(0.46, 0.5, patchy + (fract(vOwn * 7.0) - 0.4) * 0.3) * smoothstep(-0.3, 0.0, vBody.y)); tone = mix(tone, vec3(0.05), step(0.72, dark) * step(0.5, fract(vOwn * 13.0)));
      float scales = sin(vBody.x * 16.0) * sin(vBody.y * 13.0 + vBody.x * 8.0); tone *= 0.88 + 0.12 * scales; rough = 0.35; glow += tone * 0.12; tone = mix(tone, vec3(0.08, 0.14, 0.09), 0.25); glow += tone * vec3(1.0, 0.72, 0.45) * 0.4 * smoothstep(-19.0, -16.0, vPlace.y); if (vOwn > 1.5) { tone = mix(vec3(0.95, 0.42, 0.03), vec3(1.0, 0.68, 0.14), 0.5 + 0.5 * scales); glow = tone * 0.5; rough = 0.3; }`,
  }), many);
  fish.frustumCulled = false; fish.userData.moves = true; fish.userData.mirrored = 0; parent.add(fish);
  const carp = Array.from({ length: many }, (_, i) => { const home = i % 3 === 2 ? [64 + random() * 10, -116 - random() * 18] : [-82 + random() * 44, -108 - random() * 16]; return { x: home[0], z: home[1], turn: random() * 6.283, pace: 3 + random() * 2, bend: 0, phase: random() * 9, own: random(), size: .95 + random() * .55, mind: random() * 50, deep: .8 + random() * .9, rest: 4 + random() * 9, leap: -1, gold: 0 }; });
  const matrix = new THREE.Matrix4(), turned = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), rolled = new THREE.Quaternion(), across = new THREE.Vector3(0, 0, 1), along = new THREE.Vector3(1, 0, 0), at = new THREE.Vector3(), size = new THREE.Vector3();
  function steer(passed: number, seconds: number) {
    carp.forEach((each, i) => {
      // Each follows its own mind, which never repeats, and turns away where the water ends.
      const ahead = 9, dx = Math.cos(each.turn), dz = -Math.sin(each.turn), left = shoreAt(each.x + Math.cos(each.turn + .6) * ahead, each.z - Math.sin(each.turn + .6) * ahead), right = shoreAt(each.x + Math.cos(each.turn - .6) * ahead, each.z - Math.sin(each.turn - .6) * ahead), front = shoreAt(each.x + dx * ahead, each.z + dz * ahead);
      let wish = Math.sin(seconds * .23 + each.mind) * .5 + Math.sin(seconds * .61 + each.mind * 2.7) * .45; if (front > -5) wish = (left < right ? 1.5 : -1.5) * Math.min(1, (front + 5) / 4 + .35);
      for (const other of carp) if (other !== each) { const ox = other.x - each.x, oz = other.z - each.z, r = Math.hypot(ox, oz); if (r < 5) wish += (ox * -dz + oz * dx > 0 ? .8 : -.8) * (1 - r / 5); }
      each.bend += (wish - each.bend) * Math.min(1, passed * 2.2); each.turn += each.bend * passed;
      const speed = each.pace * (.55 + .6 * (.5 + .5 * Math.sin(seconds * .37 + each.mind * 1.9)) + wind.surging * .5); each.x += dx * speed * passed; each.z += dz * speed * passed; each.phase += passed * (1.6 + speed * 1.15);
      if ((each.rest -= passed) < 0) { each.rest = 5 + (each.own * 97 + seconds) % 8; touch(each.x + dx * 2, each.z + dz * 2, .5); }
      each.gold = Math.max(0, each.gold - passed);
      let y = WATER - each.deep + Math.sin(seconds * .5 + each.mind) * .25, bends = -each.bend * .7, large = each.size; turned.setFromAxisAngle(up, each.turn);
      if (each.leap >= 0) {
        // Out of the water, over and back in, with a turn around itself on the way
        const before = each.leap, u = each.leap += passed / 1.25, high = 11.5, off = 3; y = WATER - off + (high + off) * 4 * u * (1 - u); const slope = (high + off) * 4 * (1 - 2 * u) / 15;
        turned.multiply(rolled.setFromAxisAngle(across, Math.atan(slope))).multiply(rolled.setFromAxisAngle(along, Math.sin(u * Math.PI) * 1.9)); each.x += dx * 8 * passed; each.z += dz * 8 * passed; bends = Math.sin(u * 15) * .9; large *= 1 + 1.6 * Math.sin(u * Math.PI);
        for (const [when, strong] of [[.06, 1.4], [.94, 2.2]]) if (before < when && u >= when) { touch(each.x, each.z, strong); splash(each.x, each.z, strong); }
        if (u >= 1) each.leap = -1;
      }
      fish.setMatrixAt(i, matrix.compose(at.set(each.x, y, each.z), turned, size.setScalar(large))); swim.setXYZW(i, each.phase, .5 + speed * .08, bends, each.own + (each.gold ? 2 : 0));
    });
    fish.instanceMatrix.needsUpdate = swim.needsUpdate = true;
  }

  // --- The waterfall: sheets that part at the rocks, and water dust ---
  const sheets: [number, number, number, number, number][] = [[-5.4, 3.2, FALL.top - 1, 2, 0], [-.6, 5.4, FALL.top, 0, 1], [5, 2.6, FALL.top - 2.6, 1.4, 2], [-3.4, 2, 8.4, 4.4, 3], [2.6, 3.4, 7, 5, 4]], place: number[] = [], uv: number[] = [], kind: number[] = [], index: number[] = [], rows = 22, cols = 6;
  for (const [x, wide, top, out, own] of sheets) { const start = place.length / 3, high = top - WATER; for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { const t = r / rows, u = c / cols - .5; place.push(FALL.x + x + u * wide * (1 + t * .5) + Math.sin(t * 5 + own) * .3, top - high * Math.min(1, t * 1.02) ** 1.7 + .05, FALL.z - 6 + out + 6.4 * Math.sqrt(t) - Math.abs(u) * 1.2 + Math.sin(u * 9 + own) * .25); uv.push(c / cols, t); kind.push(own, high); if (r < rows && c < cols) { const a = start + r * (cols + 1) + c; index.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2); } } }
  const veil = new THREE.BufferGeometry(); for (const [name, list, n] of [["position", place, 3], ["uv", uv, 2], ["kind", kind, 2]] as const) veil.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); veil.setIndex(index);
  const water = new THREE.Mesh(veil, new THREE.ShaderMaterial({
    uniforms: outdoors.uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: "attribute vec2 kind; varying vec2 vOn, vKind; varying vec3 vPlace; void main() { vOn = uv; vKind = kind; vec4 w = modelMatrix * vec4(position, 1.0); vPlace = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: /* glsl */ `varying vec2 vOn, vKind; varying vec3 vPlace; ${outdoors.head}
      void main() {
        // Falling water is drawn out into threads, the more the further it has fallen.
        float fallen = pow(vOn.y, 0.62) * vKind.y * 0.16 - time * 1.9, x = vOn.x + (noise3(vec3(vOn.x * 3.0, fallen * 0.5, vKind.x)) - 0.5) * 0.12;
        float threads = noise3(vec3(x * 15.0, fallen * 1.1, vKind.x * 7.0)) * 0.6 + noise3(vec3(x * 38.0, fallen * 2.2, vKind.x * 3.0)) * 0.4, side = smoothstep(0.0, 0.2, vOn.x + (threads - 0.5) * 0.25) * smoothstep(1.0, 0.8, vOn.x - (threads - 0.5) * 0.25);
        float body = smoothstep(0.34, 0.66, threads) * side, white = smoothstep(0.5, 0.78, threads + vOn.y * 0.16); float behind = pow(max(dot(normalize(vPlace - cameraPosition), sunWay), 0.0), 3.0);
        vec3 color = mix(vec3(0.34, 0.44, 0.44), vec3(0.96), white) * (skyAbove * 1.15 + sunTone * (0.16 + 0.5 * behind) * (1.0 + flare));
        gl_FragColor = vec4(hazed(color, vPlace), (0.16 + 0.8 * body) * side * smoothstep(0.0, 0.05, vOn.y)); ${finish}
      }`,
  }));
  water.renderOrder = 2; water.userData.moves = water.userData.unlit = true; parent.add(water);

  const drops = detailed ? 260 : 70, seed = new Float32Array(drops * 4); for (let i = 0; i < seed.length; i++) seed[i] = random();
  const spray = new THREE.BufferGeometry(); spray.setAttribute("position", new THREE.BufferAttribute(new Float32Array(drops * 3), 3)); spray.setAttribute("seed", new THREE.BufferAttribute(seed, 4)); spray.boundingSphere = new THREE.Sphere(new THREE.Vector3(FALL.x, 0, FALL.z), 30);
  const tall = { value: 900 }, mist = new THREE.Points(spray, new THREE.ShaderMaterial({
    uniforms: { ...outdoors.uniforms, tall }, transparent: true, depthWrite: false,
    // Two of three are drops that jump out of the foam; the others are soft dust of water that drifts away with the wind.
    vertexShader: /* glsl */ `attribute vec4 seed; uniform float tall; varying float vSoft, vMuch; varying vec3 vPlace; ${noise} ${"uniform float time;"}
      void main() {
        float soft = step(0.72, seed.x), life = mix(0.9 + seed.y * 0.5, 4.5 + seed.y * 3.0, soft), t = fract(time / life + seed.z), s = t * life; vec2 from = vec2((seed.w - 0.5) * 13.0, (seed.y - 0.5) * 4.0);
        vec3 w = vec3(${FALL.x.toFixed(1)} + from.x, ${WATER.toFixed(1)}, ${FALL.z.toFixed(1)} + 1.0 + from.y); float a = seed.x * 50.0;
        w += mix(vec3(cos(a) * 3.4 * s, (6.0 + seed.y * 5.0) * s - 11.0 * s * s, abs(sin(a)) * 4.6 * s), vec3(s * (1.2 + seed.w * 1.6) + sin(s * 0.9 + a) * 0.9, 1.0 + s * (1.1 + seed.y), 1.0 + s * 1.5 + cos(s * 0.7 + a)), soft);
        vec4 v = modelViewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * v; vPlace = (modelMatrix * vec4(w, 1.0)).xyz; vSoft = soft; vMuch = mix(smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.6, t), sin(t * 3.1416) * sin(t * 3.1416), soft) * step(200.0, tall);
        gl_PointSize = max(1.0, mix(0.22 + seed.y * 0.2, 7.0 + 9.0 * t, soft) * projectionMatrix[1][1] * tall * 0.5 / -v.z);
      }`,
    fragmentShader: /* glsl */ `varying float vSoft, vMuch; varying vec3 vPlace; ${outdoors.head}
      void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q), soft = smoothstep(1.0, 0.0, r); float behind = pow(max(dot(normalize(vPlace - cameraPosition), sunWay), 0.0), 4.0); vec3 color = vec3(0.95) * (skyAbove + sunTone * (0.16 + 0.6 * behind)); gl_FragColor = vec4(hazed(color, vPlace), vMuch * mix(0.75 * smoothstep(1.0, 0.6, r), soft * soft * 0.13, vSoft)); ${finish} }`,
  }));
  const view = new THREE.Vector2(); mist.onBeforeRender = by => { tall.value = by.getRenderTarget()?.height ?? by.getDrawingBufferSize(view).y; };
  mist.renderOrder = 3; mist.userData.moves = mist.userData.unlit = true; parent.add(mist);
  return {
    surface, touch,
    /** A carp leaps where it is seen best, in front of the bridge or below the waterfall; the golden one is seldom seen. */
    leap(which: number, gold = false) {
      const each = carp[which % carp.length];
      if (each.leap >= 0) return;
      each.x = [54, -60, 50][which % 3] + random() * 4; each.z = [-101, -104, -99][which % 3]; each.turn = which % 2 ? Math.PI - .2 : .2; each.leap = 0; if (gold) each.gold = 14;
    },
    reflect(mirrors: Mirrors, keep: THREE.Object3D) { Object.assign(material.uniforms, mirrors.reflect(surface, keep).uniforms); },
    step(passed: number, seconds: number) { steer(passed, seconds); },
    /** Two rows send a few rings over the pond, four make all of it tremble. */
    ruffle(rows: number) { for (let i = 0; i < [0, 0, 3, 5, 9][Math.min(4, rows)]; i++) { const right = i % 3 === 2; touch((right ? 62 : -74) + (random() - .5) * (right ? 24 : 54), (right ? -116 : -114) + (random() - .5) * 26, rows > 3 ? 1.5 : .9); } },
  };
}
export type Pond = ReturnType<typeof createPond>;
