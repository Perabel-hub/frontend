import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";

export const BED = -13.6;
const WATER = 0x0d5f7e;
/** Bright nets that the waves far above throw on everything that lies below. */
const net = /* glsl */ `
float lace(vec2 p, float t) { return 1.0 - abs(noise3(vec3(p, t)) * 2.0 - 1.0); }
float netAt(vec3 here, float t) { vec2 p = here.xz + here.y * vec2(0.3, 0.2); p += vec2(noise3(vec3(p * 0.12, t * 0.3)), noise3(vec3(p * 0.12 + 7.0, t * 0.3))) * 3.0; return pow(lace(p * 0.24, t * 0.5), 7.0) * 1.3 + pow(lace(p * 0.5 + 4.0, t * 0.7), 9.0) * 0.8; }`;

/** The floor of a warm sea: a reef, weed that sways, shoals of fish, jellyfish, and the ribs of an old ship. */
export function createDeep(scene: THREE.Scene, detailed: boolean) {
  const stuff = createStuff(detailed), deep = group(scene, [0, 0, 0]), time = { value: 0 }, random = seeded(27);
  const high = (x: number, z: number) => BED + (Math.sin(x * .09 + 1) * Math.sin(z * .07) * 1.8 + Math.sin(x * .21 + z * .16) * .5) * Math.min(1, Math.max(0, Math.hypot(x, z) - 14) / 24) + Math.max(0, -z - 45) * .05;
  // Sand with ripples
  const ground = new THREE.PlaneGeometry(320, 240, 120, 90).rotateX(-Math.PI / 2).translate(0, 0, -50), lie = ground.getAttribute("position");
  for (let i = 0; i < lie.count; i++) lie.setY(i, high(lie.getX(i), lie.getZ(i)));
  ground.computeVertexNormals();
  const ripples = picture(512, 512, c => {
    c.fillStyle = "#e3d2a4"; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) for (const [off, color] of [[0, "#b7a47999"], [12, "#fff3cf99"]] as const) { c.strokeStyle = color; c.lineWidth = 8; c.beginPath(); for (let x = 0; x <= 512; x += 16) c.lineTo(x, y + off + Math.sin(x / 512 * Math.PI * 6 + y) * 6); c.stroke(); }
    for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? "#ffffff30" : "#8a744a30"; c.fillRect(random() * 512, random() * 512, 2, 2); }
  });
  ripples.wrapS = ripples.wrapT = THREE.RepeatWrapping;
  ripples.repeat.set(20, 15);
  put(deep, ground, stuff("stone", 0xffffff, .95, { map: ripples }, { fine: .4 })).userData.moves = true;
  const rock = stuff("stone", 0x6d7f80, .95, {}, { fine: .35, depth: 2.4 }), corals = [0xff6f7d, 0xff9a4d, 0xb565ff, 0xffd25c, 0xff5fae, 0x5fd6c0].map(color => stuff("stone", color, .75, {}, { depth: 1.8, scatter: color }));
  const boulder = (at: Place3, size: number, wide = 1.4) => {
    const made = new THREE.IcosahedronGeometry(size, 4), p = made.getAttribute("position"), way = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { way.fromBufferAttribute(p, i); const k = 1 + .22 * Math.sin(way.x * 3 / size + at[0]) * Math.sin(way.y * 4 / size) + .1 * Math.sin(way.z * 9 / size + way.x * 7 / size); p.setXYZ(i, way.x * k * wide, way.y * k * .8, way.z * k); }
    made.computeVertexNormals();
    put(deep, made, rock, at);
  };
  /** Three kinds of coral: branches, heads with furrows, and tubes. */
  const coral = (kind: number, at: Place3, size: number, made: THREE.Material) => {
    const root = group(deep, at, random() * 6);
    if (kind === 0) {
      const grow = (from: THREE.Vector3, way: THREE.Vector3, long: number, left: number) => {
        const to = from.clone().addScaledVector(way, long);
        put(root, tube([[from.x, from.y, from.z], [(from.x + to.x) / 2 + .1 * long, (from.y + to.y) / 2, (from.z + to.z) / 2], [to.x, to.y, to.z]], long * .13), made);
        if (!left) { put(root, new THREE.SphereGeometry(long * .16, 8, 6), made, [to.x, to.y, to.z]); return; }
        for (let i = 0; i < 3; i++) grow(to, way.clone().add(new THREE.Vector3(Math.cos(i * 2.1 + left) * .7, .3, Math.sin(i * 2.1 + left) * .7)).normalize(), long * .72, left - 1);
      };
      grow(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), size * .42, detailed ? 2 : 1);
    } else if (kind === 1) {
      const head = new THREE.SphereGeometry(size * .62, detailed ? 48 : 24, detailed ? 32 : 16), p = head.getAttribute("position"), way = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { way.fromBufferAttribute(p, i); const k = 1 + .07 * Math.sin(way.x * 9 / size + Math.sin(way.y * 8 / size) * 3) * Math.sin(way.z * 9 / size + 1); p.setXYZ(i, way.x * k, way.y * k * .75, way.z * k); }
      head.computeVertexNormals();
      put(root, head, made, [0, size * .2, 0]);
    } else for (let i = 0; i < 7; i++) {
      const tall = size * (.5 + random() * .7), r = size * .13;
      put(root, lathe([[r * .7, 0], [r, tall * .6], [r * 1.25, tall], [r * .95, tall], [r * .6, tall * .5], [0, tall * .4]], 18), made, [Math.cos(i * 2.4) * size * .3, 0, Math.sin(i * 2.4) * size * .3], { x: (random() - .5) * .3, z: (random() - .5) * .3 });
    }
  };
  for (const [x, z, size] of [[-25, -16, 5], [-33, -10, 6.5], [28, -18, 6], [36, -9, 5], [-14, -44, 6], [17, -50, 7.5], [-52, -44, 12], [56, -50, 13]]) {
    boulder([x, high(x, z) + size * .2, z], size);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, r = size * (i % 2 ? 1.15 : .55), cx = x + Math.cos(a) * r * 1.3, cz = z + Math.sin(a) * r; coral(i % 3, [cx, i % 2 ? high(cx, cz) : high(x, z) + size * .85, cz], size * (.42 + random() * .3), corals[Math.floor(random() * 6)]); }
  }
  for (const [kind, x, z, size, tone] of [[1, -17, -4, 3, 3], [2, 17.5, -5, 3.4, 2], [0, -20.5, 0, 3.6, 0], [0, 21, 1, 3.4, 4]]) coral(kind, [x, high(x, z), z], size, corals[tone]);
  // Ribs of a ship, a mast, a jar and a chest of gold
  const old = stuff("wood", 0x4c4236, .95, {}, { depth: 2.6 }), brass = stuff("metal", 0xe0ac4d, .35, { metalness: .9, emissive: 0x3a2404 }), clay = stuff("stone", 0xb0714c, .9, {}, { depth: 1.4 }), ship = group(deep, [-4, BED + 1, -72], .28);
  for (let i = 0; i < 9; i++) { const wide = 13 - Math.abs(i - 4) * 1.6, tall = 20 - i % 3 * 5; for (const s of [-1, 1]) put(ship, tube([[(i - 4) * 7, 0, 0], [(i - 4) * 7, 3, s * wide * .8], [(i - 4) * 7, tall, s * wide]], .8), old); }
  put(ship, box(66, 1.6, 2), old, [0, 0, 0]);
  put(ship, rod(1, 42, .7, 14), old, [8, 17, 0], { z: -.42 });
  put(ship, rod(.5, 22, .4, 12), old, [13, 28, 0], { x: 1.2 });
  const chest = group(deep, [13.5, BED, -9], -.5);
  shade(chest, 0, .15, 0, 10, 8, .6);
  put(chest, box(5, 2.6, 3.4), old, [0, 1.2, 0]);
  put(chest, new THREE.CylinderGeometry(1.7, 1.7, 5, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), old, [0, 3, -1.9], { x: -.9 });
  for (const x of [-2, 2]) put(chest, box(.4, 2.7, 3.5), brass, [x, 1.2, 0]);
  for (let i = 0; i < 46; i++) put(chest, rod(.36, .1, .36, 14), brass, [(random() - .5) * 4.2, 2.5 + random() * .7, (random() - .5) * 2.6], { x: random() * 1.2, z: random() * 1.2 });
  for (let i = 0; i < 7; i++) put(chest, rod(.36, .1, .36, 14), brass, [(random() - .5) * 7, .1, 2.4 + random() * 2]);
  put(deep, lathe([[0, 0], [.8, 0], [1.9, 1.8], [2, 3.2], [1, 4.8], [.7, 5.6], [1, 6]], 28), clay, [-13.5, BED + 1.2, -10], { z: 1.25, y: .5 });

  // Weed: blades that bend more the higher they are
  const sway = (material: THREE.Material, strength: number) => {
    const key = `sway ${strength}`;
    material.userData.own = true;
    material.onBeforeCompile = shader => {
      shader.uniforms.time = time;
      shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace("#include <begin_vertex>", `vec3 transformed = position; vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float lean = position.y * position.y * ${strength.toFixed(4)}; transformed.x += (sin(time * 0.9 + root.x * 0.3 - position.y * 0.5) + 0.4) * lean; transformed.z += cos(time * 0.7 + root.z * 0.4 - position.y * 0.6) * lean * 0.6;`);
    };
    material.customProgramCacheKey = () => key;
    return material;
  };
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), at = new THREE.Vector3(), axis = new THREE.Vector3(0, 1, 0);
  for (const [color, many, long, wide, strength] of [[0x2c9a5e, 170, 7, .55, .014], [0x9a8a2e, 80, 15, .9, .006], [0x54c088, 240, 2.6, .28, .03]] as const) {
    const blade = new THREE.PlaneGeometry(wide, long, 1, 10).translate(0, long / 2, 0), p = blade.getAttribute("position");
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / long; p.setX(i, p.getX(i) * Math.sin(Math.min(1, .25 + (1 - t) * .9) * Math.PI / 2) + Math.sin(t * 14) * wide * .14); }
    blade.computeVertexNormals();
    const weed = new THREE.InstancedMesh(blade, sway(new THREE.MeshStandardMaterial({ color, roughness: .55, side: THREE.DoubleSide, emissive: color, emissiveIntensity: .12 }), strength), many);
    for (let i = 0; i < many; i++) {
      const patch = i % 9, x = (patch % 2 ? 1 : -1) * (15 + patch * 5.4) + (random() - .5) * 8, z = (patch < 3 ? -4 : -14 - patch * 5) + (random() - .5) * 9;
      weed.setMatrixAt(i, matrix.compose(at.set(x, high(x, z) - .1, z), turn.setFromAxisAngle(axis, random() * 6), size.setScalar(.6 + random() * .7)));
    }
    weed.frustumCulled = false;
    weed.userData.moves = true;
    deep.add(weed);
  }
  // Fish. One drawing for each kind; their tails beat in the shader.
  const body = new THREE.SphereGeometry(1, 16, 12).scale(1.15, .62, .24), tail = new THREE.ConeGeometry(.52, .8, 3).scale(1, 1, .16).rotateZ(-Math.PI / 2).translate(-1.35, 0, 0), fin = new THREE.ConeGeometry(.4, .7, 3).scale(1.5, 1, .12).rotateZ(.3).translate(-.1, .7, 0);
  const parts = [body, tail, fin].map(each => each.toNonIndexed()), many = parts.reduce((sum, each) => sum + each.getAttribute("position").count, 0), fish = new THREE.BufferGeometry();
  for (const [name, width] of [["position", 3], ["normal", 3], ["uv", 2]] as const) { const all = new Float32Array(many * width); let k = 0; for (const each of parts) { all.set(each.getAttribute(name).array as Float32Array, k); k += each.getAttribute(name).array.length; } fish.setAttribute(name, new THREE.BufferAttribute(all, width)); }
  for (const each of [...parts, body, tail, fin]) each.dispose();
  const shoals = ([[0xffa02e, "#fff", 22, .8, [-30, -1, -26], 11], [0x3fb4ff, "#ffe45c", 40, .55, [30, 7, -34], 15], [0xffe45c, "#28334f", 14, 1.15, [4, 15, -42], 24], [0xb9d6e6, "#fff", 60, .5, [-24, 16, -60], 26]] as const).map(([color, stripe, count, scale, middle, wide], i) => {
    const skin = new THREE.MeshStandardMaterial({ roughness: .35, metalness: .25, side: THREE.DoubleSide, map: picture(128, 64, c => { c.fillStyle = new THREE.Color(color).getStyle(); c.fillRect(0, 0, 128, 64); c.fillStyle = stripe; for (const x of [18, 50, 86]) c.fillRect(x, 0, 9, 64); }) });
    skin.userData.own = true;
    skin.onBeforeCompile = shader => { shader.uniforms.time = time; shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace("#include <begin_vertex>", "vec3 transformed = position; transformed.z += sin(time * 9.0 + position.x * 2.2 + instanceMatrix[3].x) * 0.14 * smoothstep(0.9, -1.6, position.x);"); };
    skin.customProgramCacheKey = () => "fish";
    const mesh = new THREE.InstancedMesh(fish, skin, count);
    mesh.frustumCulled = false;
    mesh.userData.moves = true;
    deep.add(mesh);
    return { mesh, scale, middle, wide, pace: (.13 + i * .03) * (i % 2 ? -1 : 1), own: Array.from({ length: count }, () => [random() * .9, (random() - .5) * 5, (random() - .5) * 6, random() * 6] as const) };
  });
  // Jellyfish: a bell that beats, and threads behind it
  const glass = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: .2, transparent: true, opacity: .5, emissive: color, emissiveIntensity: .7, side: THREE.DoubleSide, depthWrite: false });
  const jellies = ([[-23, 9, -20, 1.9, 0xff8fd2], [26, 12, -24, 1.6, 0x9ab0ff], [-36, 17, -44, 3, 0x7ff0e2], [40, 1, -40, 2.4, 0xffc0a0]] as const).map(([x, y, z, big, color], i) => {
    const jelly = group(deep, [x, y, z]), clear = glass(color), bell = put(jelly, lathe([[0, 1], [.5, .9], [.86, .55], [1, .05], [.86, .12], [.6, .5], [0, .7]], 32), clear);
    for (let k = 0; k < 8; k++) { const a = k * .785; put(jelly, tube([[Math.cos(a) * .8, .1, Math.sin(a) * .8], [Math.cos(a) * .6, -1, Math.sin(a) * .7], [Math.cos(a + .5) * .8, -2.1, Math.sin(a + .5) * .7], [Math.cos(a) * .5, -3.2, Math.sin(a) * .5]], .035), clear); }
    jelly.scale.setScalar(big);
    jelly.userData.moves = true;
    return { jelly, bell, y, i };
  });
  // Bubbles rise in threads
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xe8ffff, roughness: .05, transparent: true, opacity: .42, clearcoat: 1, depthWrite: false }), 70);
  bubbles.frustumCulled = false;
  bubbles.userData.moves = true;
  deep.add(bubbles);
  // Light nets on the sand, and the bright skin of the water far above
  const lit = ground.clone().translate(0, .06, 0);
  const nets = put(deep, lit, new THREE.ShaderMaterial({ uniforms: { time }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: "varying vec3 here; void main() { vec4 p = modelMatrix * vec4(position, 1.0); here = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `uniform float time; varying vec3 here; ${noise} ${net} void main() { gl_FragColor = vec4(vec3(0.6, 1.0, 0.92) * netAt(here, time) * 0.34 * smoothstep(90.0, 10.0, length(here.xz)), 0.0); }` }));
  nets.userData.moves = nets.userData.unlit = true;
  const water = put(deep, new THREE.SphereGeometry(300, 40, 24), new THREE.ShaderMaterial({ uniforms: { time }, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time; varying vec3 way; ${noise} ${net} void main() {
      vec3 w = normalize(way); float up = w.y;
      vec3 color = mix(vec3(0.004, 0.06, 0.12), vec3(0.03, 0.3, 0.4), smoothstep(-0.12, 0.3, up)); color = mix(color, vec3(0.25, 0.8, 0.85), smoothstep(0.25, 0.85, up));
      if (up > 0.12) { vec2 p = w.xz / up * 16.0; color += vec3(0.5, 0.9, 0.85) * netAt(vec3(p.x, 0.0, p.y), time) * smoothstep(0.12, 0.6, up) * 0.7; }
      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  water.userData.moves = true;
  weld(deep);
  deep.traverse(object => { object.castShadow = false; });

  scene.add(new THREE.HemisphereLight(0x9af0f2, 0x2a5a66, 1.25));
  const above = new THREE.DirectionalLight(0xc8fff4, 1.5);
  above.position.set(-14, 60, 18);
  scene.add(above);
  scene.fog = new THREE.Fog(WATER, 34, 150);
  scene.background = new THREE.Color(WATER);
  function step(seconds: number) {
    time.value = seconds;
    for (const { mesh, scale, middle, wide, pace, own } of shoals) {
      own.forEach(([late, dy, dr, phase], i) => {
        const a = seconds * pace + late * 1.6 + phase * .12, r = wide + dr, way = Math.sign(pace);
        at.set(middle[0] + Math.cos(a) * r, middle[1] + dy + Math.sin(seconds * .7 + phase) * .8, middle[2] + Math.sin(a) * r * .45);
        turn.setFromAxisAngle(axis, Math.atan2(-Math.cos(a) * .45 * way, -Math.sin(a) * way));
        mesh.setMatrixAt(i, matrix.compose(at, turn, size.setScalar(scale * (.8 + phase * .06))));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const { jelly, bell, y, i } of jellies) {
      const beat = Math.sin(seconds * 1.5 + i * 2);
      bell.scale.set(1 + beat * .1, 1 - beat * .16, 1 + beat * .1);
      jelly.position.y = y + Math.sin(seconds * .24 + i) * 3 + beat * .15;
      jelly.rotation.z = Math.sin(seconds * .3 + i * 2) * .16;
    }
    turn.identity();
    for (let i = 0; i < 70; i++) {
      const line = i % 5, rise = (seconds * (.1 + line * .012) + i / 14) % 1, x = [-21, 24, 13.5, -34, 34][line], z = [-12, -13, -9, -28, -30][line];
      bubbles.setMatrixAt(i, matrix.compose(at.set(x + Math.sin(seconds * 2 + i * 1.7) * .5 + Math.sin(i * 9) * .4, BED + rise * 40, z + Math.cos(seconds * 1.7 + i) * .5), turn, size.setScalar((.08 + i % 4 * .06) * (1 + rise))));
    }
    bubbles.instanceMatrix.needsUpdate = true;
  }
  step(4.2);
  return {
    step, flows: true,
    air: {
      // Shafts of light sink slanting through the water.
      light: `uniform float time;
        vec3 lightAt(vec3 here) {
          vec2 at = here.xz + here.y * vec2(0.34, 0.16);
          float shaft = smoothstep(0.5, 0.78, noise3(vec3(at * 0.11, time * 0.12)) * 0.65 + noise3(vec3(at * 0.33 + 5.0, time * 0.2)) * 0.35);
          return vec3(0.4, 0.95, 0.88) * (0.05 + shaft) * smoothstep(-15.0, 26.0, here.y) * smoothstep(2.0, -14.0, here.z);
        }`,
      uniforms: {},
    },
  };
}
