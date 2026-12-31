import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, finish, group, lathe, matte, put, rod, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/solo/blocks/arcade/weld";

/** Height of the dry beach on which the board stands, and of the sea. */
export const SAND = -13.2;
const WATER = SAND - 1.5;
/** The beach: level around the board, then down under the water in a wide bay. The shader of the water knows the same shape. */
function beach(x: number, z: number) {
  const t = Math.min(1, Math.max(0, (-20 - x * x * .003 + Math.sin(x * .06) * 2 - z) / 74)), down = t * t * (3 - 2 * t);
  return SAND - 9 * down + Math.sin(x * .19 + z * .1) * Math.sin(z * .16 - x * .05) * .32 * Math.min(1, Math.hypot(x, z - 3) / 22) * (1 - down);
}
const beachShape = /* glsl */ `
float beach(vec2 p) { return ${SAND.toFixed(1)} - 9.0 * smoothstep(0.0, 74.0, -20.0 - p.x * p.x * 0.003 + sin(p.x * 0.06) * 2.0 - p.y); }`;
/** Where the sun stands in the sky; it glitters on the water below. */
const SUN = new THREE.Vector3(.42, .5, -.76).normalize();
const HAZE = 0xbfe6f2;
const skyColors = /* glsl */ `
vec3 skyAt(vec3 way, vec3 sun) {
  float up = clamp(way.y, 0.0, 1.0);
  vec3 color = mix(vec3(0.52, 0.80, 0.90), vec3(0.07, 0.33, 0.72), pow(up, 0.55));
  float near = max(dot(way, sun), 0.0);
  return color + vec3(1.0, 0.86, 0.6) * (pow(near, 26.0) * 0.28 + pow(near, 900.0) * 1.6);
}`;

/** The open sea, or the sky over it. */
function ocean() {
  const time = { value: 0 }, sun = { value: SUN };
  const water = new THREE.ShaderMaterial({
    uniforms: { time, sun }, transparent: true,
    vertexShader: /* glsl */ `
      uniform float time; varying vec3 spot; varying vec3 lean;
      void main() {
        vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
        float calm = (1.0 - smoothstep(200.0, 700.0, length(p.xz))) * mix(0.09, 0.9, smoothstep(40.0, 260.0, length(p.xz))); vec2 slope = vec2(0.0); float high = 0.0;
        vec4 waves[4]; waves[0] = vec4(0.9, 0.45, 0.055, 1.5); waves[1] = vec4(-0.5, 0.86, 0.085, 0.9); waves[2] = vec4(0.2, 0.98, 0.15, 0.5); waves[3] = vec4(0.95, -0.3, 0.23, 0.28);
        for (int i = 0; i < 4; i++) {
          vec4 w = waves[i]; float turn = dot(p.xz, w.xy) * w.z + time * (0.75 + float(i) * 0.4);
          high += sin(turn) * w.w; slope += w.xy * w.z * w.w * cos(turn);
        }
        p.y += high * calm + sin(time * 0.75 + p.x * 0.02) * 0.24 + sin(time * 0.33) * 0.1; spot = p; lean = vec3(slope * calm, high * calm);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float time; uniform vec3 sun; varying vec3 spot; varying vec3 lean; ${noise} ${skyColors} ${beachShape}
      float ripple(vec2 p) { return noise3(vec3(p * 0.22 + time * 0.12, time * 0.35)) * 0.65 + noise3(vec3(p * 0.61 - time * 0.2, time * 0.6)) * 0.35; }
      void main() {
        vec3 to = cameraPosition - spot; float far = length(to); to /= far;
        float fine = 1.0 / (1.0 + far * 0.006), e = 0.6; float h = ripple(spot.xz);
        vec2 bend = vec2(ripple(spot.xz + vec2(e, 0.0)) - h, ripple(spot.xz + vec2(0.0, e)) - h) * 1.5 * fine;
        vec3 up = normalize(vec3(-lean.x - bend.x, 1.0, -lean.y - bend.y));
        float glance = 0.03 + 0.97 * pow(1.0 - max(dot(up, to), 0.0), 5.0);
        vec3 back = reflect(-to, up); back.y = abs(back.y);
        // Clear and green over the sand, deep blue further out
        float depth = max(0.0, spot.y - beach(spot.xz)), shallow = exp(-depth * 0.16) * exp(-max(0.0, -spot.z - 40.0) * 0.006);
        vec3 body = mix(vec3(0.0, 0.2, 0.42), vec3(0.06, 0.7, 0.7), shallow) + vec3(0.02, 0.12, 0.11) * max(lean.z, 0.0);
        vec3 color = mix(body, skyAt(back, sun), min(glance, 0.75));
        float light = pow(max(dot(back, sun), 0.0), 240.0);
        color += vec3(1.0, 0.9, 0.7) * light * 1.3;
        // Bright nets of light under the water, and foam on the crests
        float net = pow(1.0 - abs(noise3(vec3(spot.xz * 0.16, time * 0.4)) * 2.0 - 1.0), 7.0);
        color += vec3(0.5, 0.9, 0.8) * net * shallow * 0.35;
        float foam = smoothstep(1.5, 2.9, lean.z + noise3(vec3(spot.xz * 0.5, time * 0.5)) * 1.3) * smoothstep(0.42, 0.66, noise3(vec3(spot.xz * 1.1, time * 0.7)));
        color = mix(color, vec3(0.92), foam * 0.75 * fine);
        // Low waves roll in and break into lace where the water ends.
        float lace = noise3(vec3(spot.xz * 0.9, time * 0.5)), roll = sin(depth * 2.1 + time * 0.75 + noise3(vec3(spot.xz * 0.12, 1.0)) * 3.0);
        float surf = smoothstep(0.55, 0.05, depth + lace * 0.45 - 0.2) + smoothstep(0.8, 1.0, roll) * smoothstep(5.5, 1.0, depth) * smoothstep(0.3, 0.6, lace);
        color = mix(color, vec3(0.95), clamp(surf, 0.0, 0.92));
        float solid = smoothstep(0.0, 0.16, depth) * clamp(0.42 + depth * 0.16 + surf, 0.0, 1.0);
        gl_FragColor = vec4(mix(color, vec3(0.52, 0.80, 0.90), smoothstep(260.0, 1250.0, far) * 0.85), solid);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.ShaderMaterial({
    uniforms: { time, sun }, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 way; void main() { way = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform float time; uniform vec3 sun; varying vec3 way; ${noise} ${skyColors}
      void main() {
        vec3 w = normalize(way), color = skyAt(w, sun);
        // Heaps of cloud that grow flatter towards the horizon
        vec2 p = w.xz / (max(w.y, 0.0) + 0.16) * 1.5 + time * 0.006;
        float heap = fbm3(vec3(p, 3.0)), cover = smoothstep(0.5, 0.66, heap) * smoothstep(0.015, 0.12, w.y);
        float lit = smoothstep(0.75, 0.4, fbm3(vec3(p + sun.xz * 0.14, 3.0)));
        color = mix(color, mix(vec3(0.66, 0.78, 0.88), vec3(0.98, 0.97, 0.94), lit), cover * 0.92);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return { time, water, sky };
}

function palm(parent: THREE.Object3D, at: Place3, high: number, lean: number, bark: THREE.Material, green: THREE.Material[], seed: number) {
  const made = group(parent, at, seed), random = seeded(seed + 3), top: Place3 = [lean, high, 0];
  put(made, tube([[0, -4, 0], [lean * .12, high * .35, 0], [lean * .45, high * .7, 0], top], high * .024), bark);
  for (let i = 0; i < 11; i++) {
    const long = high * (.44 + random() * .14), blade = new THREE.PlaneGeometry(long * .2, long, 2, 9).translate(0, long / 2, 0).rotateX(Math.PI / 2 - .5), place = blade.getAttribute("position");
    for (let k = 0; k < place.count; k++) {
      const out = place.getZ(k) / long;
      place.setY(k, place.getY(k) - out * out * long * (.75 + random() * .02) - Math.abs(place.getX(k)) * .5);
      place.setX(k, place.getX(k) * Math.sin(Math.min(1, out * 1.05 + .12) * Math.PI) * 1.2);
    }
    blade.computeVertexNormals();
    put(made, blade, green[i % green.length], top, { y: i / 11 * Math.PI * 2 + random() * .3 });
  }
  for (let i = 0; i < 4; i++) put(made, new THREE.SphereGeometry(high * .03, 10, 8), bark, [lean + Math.cos(i * 1.7) * high * .035, high * .975, Math.sin(i * 1.7) * high * .035]);
}

/** A beach on a warm sea: waves that roll in, palms, clouds, an island, a boat, gulls and now and then a dolphin. */
export function createSea(scene: THREE.Scene, detailed: boolean) {
  const { time, water, sky } = ocean(), sea = group(scene, [0, 0, 0]);
  const dome = put(sea, new THREE.SphereGeometry(1400, 40, 24), sky);
  const surface = put(sea, new THREE.PlaneGeometry(2600, 2600, detailed ? 260 : 150, detailed ? 260 : 150).rotateX(-Math.PI / 2), water, [0, WATER, 0]);
  surface.renderOrder = -1;
  // Most of the net of the surface lies near the player, where its waves are seen.
  const net = surface.geometry.getAttribute("position");
  for (let i = 0; i < net.count; i++) for (const axis of [0, 2]) { const at = net.getComponent(i, axis) / 1300; net.setComponent(i, axis, Math.sign(at) * Math.abs(at) ** 2.2 * 1300); }
  for (const each of [dome, surface]) { each.frustumCulled = false; each.userData.moves = true; }

  // Sand, dark where the waves have been
  const grains = picture(512, 512, c => {
    const random = seeded(31);
    c.fillStyle = "#f3dcaa"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 15000; i++) { c.fillStyle = ["#fff3d255", "#c99d5e44", "#e8c98c66"][i % 3]; c.fillRect(random() * 512, random() * 512, 2, 2); }
  });
  grains.wrapS = grains.wrapT = THREE.RepeatWrapping;
  grains.repeat.set(26, 12);
  const ground = new THREE.PlaneGeometry(420, 190, 150, 110).rotateX(-Math.PI / 2).translate(0, 0, -35), lie = ground.getAttribute("position"), tint = new Float32Array(lie.count * 3);
  for (let i = 0; i < lie.count; i++) {
    const high = beach(lie.getX(i), lie.getZ(i)), damp = THREE.MathUtils.smoothstep(high, WATER + .2, WATER + 1.15);
    lie.setY(i, high);
    tint.set([.62 + .38 * damp, .55 + .45 * damp, .46 + .54 * damp], i * 3);
  }
  ground.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  ground.computeVertexNormals();
  put(sea, ground, matte(0xffffff, { map: grains, vertexColors: true })).userData.moves = true;
  const sand = matte(0xf4dea6), bush = matte(0x3f9a4c), bark = matte(0x8d6a45), rock = matte(0x8f8a84), post = matte(0x9b6b3d);
  const leaves = [0x3aa34a, 0x2c8a43, 0x57b552].map(color => matte(color, { side: THREE.DoubleSide }));
  palm(sea, [-30, SAND, -20], 33, 7, bark, leaves, 4);
  palm(sea, [-37, SAND, -27], 25, -4, bark, leaves, 9);
  palm(sea, [39, SAND, -25], 30, -8, bark, leaves, 14);

  // Things for a day at the beach
  const white = finish(0xffffff, .4), coral = finish(0xff6b4a, .4), sun = finish(0xffcf3f, .4), aqua = finish(0x1fb8d0, .35);
  const stripes = picture(512, 256, c => ["#ffffff", "#ff6b4a", "#ffffff", "#ffcf3f", "#ffffff", "#1fb8d0"].forEach((color, i) => { c.fillStyle = color; c.fillRect(i * 86, 0, 87, 256); }));
  shade(sea, -17.6, SAND + .2, -3.6, 7, 6, .5);
  put(sea, new THREE.SphereGeometry(2.1, 32, 24), finish(0xffffff, .3, { map: stripes, clearcoat: .6 }), [-18, SAND + 2.05, -4], { x: .5, z: .5 });
  const parasol = group(sea, [25, SAND, -13]);
  parasol.rotation.set(.1, 0, .16);
  shade(sea, 24, SAND + .2, -12, 17, 11, .5);
  put(parasol, rod(.22, 13, .22, 12), white, [0, 6.2, 0]);
  for (let i = 0; i < 12; i++) put(parasol, new THREE.ConeGeometry(6.6, 3.1, 3, 1, true, i * Math.PI / 6, Math.PI / 6), matte(i % 2 ? 0xffffff : 0xff6b4a, { side: THREE.DoubleSide }), [0, 12, 0]);
  put(parasol, new THREE.SphereGeometry(.4, 12, 10), sun, [0, 13.7, 0]);
  const towel = picture(256, 128, c => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#1fb8d0"; c.fillRect(i * 32, 0, 32, 128); } });
  put(sea, new THREE.PlaneGeometry(8.5, 4.4).rotateX(-Math.PI / 2), matte(0xffffff, { map: towel }), [20.5, SAND + .2, -8], { y: -.25 });
  const board = group(sea, [-23.5, SAND + 5.6, -13]);
  board.rotation.set(-.1, .3, -.09);
  put(board, new THREE.SphereGeometry(1, 28, 24).scale(1.75, 7, .3), aqua);
  put(board, new THREE.SphereGeometry(1, 28, 24).scale(1.1, 6.5, .33), white);
  put(board, box(.22, 12.8, .7), coral);
  shade(sea, -23.5, SAND + .2, -12.4, 6, 4.4, .5);
  const pail = group(sea, [15.6, SAND + .1, -.5]);
  pail.scale.setScalar(.42);
  shade(pail, 0, .2, 0, 13, 13, .5);
  put(pail, lathe([[0, 0], [2.4, 0], [3.3, 5.6], [3.6, 5.7], [3.5, 6], [3, 5.8], [2.2, .4], [0, .4]], 28), coral);
  put(pail, tube([[-3.3, 5.6, 0], [-2.6, 9, 0], [0, 10.4, 0], [2.6, 9, 0], [3.3, 5.6, 0]], .2), white);
  put(pail, new THREE.SphereGeometry(2.9, 18, 10).scale(1, .5, 1), matte(0xf0d9a0), [0, 5.2, 0]);
  const castle = group(sea, [-14.5, SAND, -9.5]), packed = matte(0xe2c07f);
  put(castle, box(5, 2, 4), packed, [0, 1, 0]);
  for (const x of [-2.5, 2.5]) for (const z of [-2, 2]) {
    put(castle, rod(1, 3.3, .85, 16), packed, [x, 1.6, z]);
    put(castle, new THREE.ConeGeometry(1, 1.3, 16), packed, [x, 3.9, z]);
  }
  put(castle, rod(.06, 2.4, .06, 6), white, [0, 3.1, 0]);
  put(castle, box(1.3, .8, .06), coral, [.65, 3.9, 0]);
  shade(sea, -14.5, SAND + .2, -8.8, 10, 8, .5);
  for (const [x, z, material] of [[-13, 1.5, coral], [18.5, 2.5, sun]] as const) {
    const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .4 : 1, a = i * Math.PI / 5; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
    put(sea, new THREE.ExtrudeGeometry(star, { depth: .1, bevelSize: .1, bevelThickness: .1, bevelSegments: 2 }).rotateX(-Math.PI / 2), material, [x, SAND + .2, z], { y: x });
  }

  // An island on the left, a rock with a lighthouse on the right
  const island = group(sea, [-235, WATER - 6, -330]);
  put(island, new THREE.SphereGeometry(1, 40, 16).scale(150, 19, 74), sand);
  for (const [x, y, z, r] of [[-40, 16, -12, 34], [8, 15, -22, 27], [44, 12, -14, 22]]) put(island, new THREE.IcosahedronGeometry(r, 3).scale(1, .58, .8), bush, [x, y, z]);
  for (const [x, z, high, lean] of [[34, 18, 74, 18], [62, 10, 60, 22], [-8, 24, 84, -16], [-52, 26, 66, -20], [90, 4, 48, 14]]) palm(island, [x, 13, z], high, lean, bark, leaves, Math.round(x + 100));
  const cape = group(sea, [300, WATER - 8, -470]);
  for (const [x, y, z, r] of [[0, 4, 0, 52], [46, 0, 10, 34], [-44, -2, 8, 30]]) put(cape, new THREE.IcosahedronGeometry(r, 2).scale(1, .55, .8), rock, [x, y, z]);
  for (let i = 0; i < 5; i++) put(cape, rod(13 - i * 1.3, 18, 11.7 - i * 1.3, 28), i % 2 ? coral : white, [0, 38 + i * 18, 0]);
  put(cape, rod(10, 2, 10, 28), white, [0, 128, 0]);
  put(cape, rod(5.5, 11, 5.5, 20), sun, [0, 134, 0]);
  put(cape, new THREE.ConeGeometry(8, 9, 24), coral, [0, 144, 0]);

  // Whatever moves by itself
  const boat = group(sea, [150, WATER, -270], .5), gulls: { bird: THREE.Group; wings: THREE.Mesh[] }[] = [], cloth = matte(0xffffff, { side: THREE.DoubleSide });
  boat.userData.moves = true;
  put(boat, new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(30, 11, 9), white, [0, 6, 0]);
  put(boat, new THREE.CylinderGeometry(1, 1, .8, 28).scale(30, 1, 9), matte(0xb9824c), [0, 6, 0]);
  put(boat, rod(.7, 74), post, [2, 42, 0]);
  for (const [points, color] of [[[[4, 12], [4, 76], [31, 14]], cloth], [[[0, 14], [0, 70], [-27, 13]], matte(0xff8a62, { side: THREE.DoubleSide })]] as const) put(boat, new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))), color);
  for (let i = 0; i < 6; i++) {
    const bird = group(sea, [0, 0, 0]), wings = [-1, 1].map(side => put(bird, new THREE.PlaneGeometry(6.4, 1.9).rotateX(-Math.PI / 2).translate(side * 3.2, 0, 0), cloth));
    put(bird, new THREE.SphereGeometry(1, 10, 8).scale(.75, .7, 2.3), white);
    bird.userData.moves = true;
    gulls.push({ bird, wings });
  }
  const dolphin = group(sea, [0, 0, 0]), grey = finish(0x5b8fae, .25, { clearcoat: .6 });
  dolphin.userData.moves = true;
  put(dolphin, tube([[-13, -5, 0], [-6, 1, 0], [2, 3, 0], [9, .5, 0], [13, -3.4, 0]], 2.7), grey);
  put(dolphin, new THREE.SphereGeometry(2.75, 16, 12).scale(1.5, 1, 1), grey, [12.6, -3.2, 0], { z: -.7 });
  put(dolphin, rod(.95, 5, .45, 12), grey, [16.6, -6.9, 0], { z: -2.4 });
  put(dolphin, new THREE.ConeGeometry(2.1, 5, 4).scale(1, 1, .25), grey, [0, 7, 0], { z: .5 });
  put(dolphin, new THREE.ConeGeometry(4.4, 5, 3).scale(.6, 1, 1.4).rotateZ(Math.PI / 2), grey, [-14.4, -6.6, 0], { z: .9 });
  weld(sea);
  sea.traverse(object => { object.castShadow = false; });

  scene.add(new THREE.HemisphereLight(0xe6f7ff, 0x7fc0bf, 1.05));
  const day = new THREE.DirectionalLight(0xfff0d2, 1.5);
  day.position.set(-50, 90, 80);
  scene.add(day);
  scene.fog = new THREE.Fog(HAZE, 330, 1500);
  scene.background = new THREE.Color(HAZE);
  function step(seconds: number) {
    time.value = seconds % 3600;
    boat.position.y = WATER + Math.sin(seconds * .9) * 1.3;
    boat.position.x = 150 + Math.sin(seconds * .05) * 40;
    boat.rotation.z = Math.sin(seconds * .8) * .045;
    gulls.forEach(({ bird, wings }, i) => {
      const turn = seconds * (.16 + i * .013) + i * 1.9, wide = 70 + i * 16;
      bird.position.set((i % 2 ? 95 : -100) + Math.cos(turn) * wide, 62 + i * 9 + Math.sin(seconds * .5 + i) * 5, -190 + Math.sin(turn) * 50);
      bird.rotation.y = -turn;
      const flap = Math.sin(seconds * 6 + i * 2) * (Math.sin(seconds * .6 + i) > -.2 ? .5 : .06) + .12;
      wings[0].rotation.z = -flap;
      wings[1].rotation.z = flap;
    });
    // Every few seconds it leaps out of the water once.
    const leap = seconds % 9 / 1.9, x = Math.floor(seconds / 9) % 2 ? 92 : -128;
    dolphin.visible = leap < 1;
    dolphin.position.set(x + (leap - .5) * 74, WATER - 12 + Math.sin(leap * Math.PI) * 38, -150);
    dolphin.rotation.z = .95 - leap * 1.9;
  }
  step(4.2);
  return { step };
}
