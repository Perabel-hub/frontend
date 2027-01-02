import * as THREE from "three";
import { group } from "@/features/perabel/games/table/stage/shapes";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { createCounter, CUP, GLASS } from "@/features/perabel/solo/blocks/arcade/cafe/counter";
import { createIndoors } from "@/features/perabel/solo/blocks/arcade/cafe/finish";
import { furnish, shadows } from "@/features/perabel/solo/blocks/arcade/cafe/furniture";
import { roaster } from "@/features/perabel/solo/blocks/arcade/cafe/machine";
import { BACK, COUNTER, createRoom, FRONT, HIGH, LOW, SIDE } from "@/features/perabel/solo/blocks/arcade/cafe/room";
import { createSteam } from "@/features/perabel/solo/blocks/arcade/cafe/steam";
import { createBatch } from "@/features/perabel/solo/blocks/arcade/outdoors/batch";
import { createWind } from "@/features/perabel/solo/blocks/arcade/outdoors/wind";
import { createStreet } from "@/features/perabel/solo/blocks/arcade/street/street";

export { COUNTER };
/** The sun of a morning in May: it stands low over the roofs at the left and shines through the windows, deep into the room. */
const SUN = new THREE.Vector3(-.83, .43, .36).normalize();

/** An old roastery in the morning: a counter with a machine of steel and brass, cakes under glass, shelves, tables of guests, and behind its windows the street of a town. */
export function createBistro(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer, _tell?: unknown, rich = detailed) {
  const wind = createWind(), street = createStreet(scene, renderer, detailed, rich, wind, SUN), { outdoors } = street, f = createIndoors(outdoors, detailed), room = group(scene, [0, 0, 0]), batch = createBatch(room, 34), shade = shadows();
  // What is drunk here. A ring runs over it when something heavy falls onto the counter.
  const ring = { value: 9 }, art = picture(256, 256, c => {
    const g = c.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, "#b9773f"); g.addColorStop(.8, "#9a5c2c"); g.addColorStop(1, "#6b3a1a"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = "#f7e9cf"; c.strokeStyle = "#a5652f";
    for (let i = 0; i < 6; i++) { const y = 66 + i * 21, w = 66 - i * 6; c.beginPath(); c.moveTo(128, y + 30); c.bezierCurveTo(128 - w * 1.2, y + 22, 128 - w, y - 26, 128, y + 2); c.bezierCurveTo(128 + w, y - 26, 128 + w * 1.2, y + 22, 128, y + 30); c.fill(); c.lineWidth = 5; c.stroke(); } c.beginPath(); c.moveTo(128, 214); c.lineTo(128, 52); c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(128, 56, 13, 0, 7); c.fill();
  });
  const wave = "float d = length(vOwnUv - 0.5) * 2.0; bumps = sin(d * 24.0 - ring * 13.0) * 0.05 * exp(-ring * 1.6) * smoothstep(0.0, 0.1, ring) * smoothstep(1.0, 0.85, d); tone *= 1.0 - 0.3 * smoothstep(0.9, 1.0, d);";
  const latte = f.make("latte", "glaze", { rough: .3, map: art, surface: { depth: .1 }, uniforms: { ring }, head: "uniform float ring;", look: wave }), coffee = f.make("coffee", "glaze", { color: 0x3a1a0c, rough: .08, surface: { depth: .1 }, uniforms: { ring }, head: "uniform float ring;", look: `${wave} tone = mix(tone, vec3(0.30, 0.14, 0.05), smoothstep(0.78, 0.96, d));` });
  const stain = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: picture(128, 128, c => { c.clearRect(0, 0, 128, 128); for (const [r, w, a] of [[50, 5, .5], [49, 12, .16], [52, 2, .5]]) { c.strokeStyle = `rgba(70,36,14,${a})`; c.lineWidth = w; c.beginPath(); c.arc(64, 64, r, .3, 6); c.stroke(); } }) }); stain.userData.own = true;
  const { hang, spots } = createRoom(batch, room, f, detailed); createCounter(batch, room, f, shade, detailed, latte, coffee); furnish(batch, f, shade, { latte, coffee, stain });
  const { turning, made } = roaster(batch, room, f, [72, LOW, 24], -Math.PI / 2), wheel = createBatch(turning); for (const shape of made) wheel.add(f.iron, shape, [0, 0, 0], { tint: 0x8c3a28 }); wheel.close(); shade.add(71, LOW + .1, 28, 32, 52, .7);
  batch.close(); shade.close(room);
  outdoors.bakeSun(renderer, [street.town, room], new THREE.Box3(new THREE.Vector3(-400, LOW - 2, -330), new THREE.Vector3(SIDE + 1, 70, FRONT + 1)), detailed ? 4096 : 2048);

  // Light that a glass of water gathers on the wood, in lines that tremble
  const shine = new THREE.Mesh(new THREE.PlaneGeometry(9, 5).rotateX(-Math.PI / 2).translate(4.6, 0, 0), new THREE.ShaderMaterial({ uniforms: outdoors.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 at; varying vec3 here; void main() { at = uv; vec4 p = modelMatrix * vec4(position, 1.0); here = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `varying vec2 at; varying vec3 here; ${outdoors.head} void main() { vec2 p = vec2(at.x * 3.0, (at.y - 0.5) * (2.2 + at.x * 1.6)); float a = abs(noise3(vec3(p * 2.2, time * 0.22)) - 0.5), b = abs(noise3(vec3(p * 3.4 + 7.0, time * 0.3)) - 0.5), c = pow(max(0.0, 1.0 - a * 7.0), 4.0) + 0.7 * pow(max(0.0, 1.0 - b * 7.0), 4.0), rim = exp(-pow((length(vec2(at.x * 2.0 - 0.75, (at.y - 0.5) * 2.2)) - 0.62) * 13.0, 2.0)); float in_ = smoothstep(0.5, 0.12, abs(at.y - 0.5)) * smoothstep(0.0, 0.12, at.x) * smoothstep(1.0, 0.35, at.x); gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * (c * 0.9 + rim * 0.8) * in_ * sunAt(here + vec3(-4.0, 3.0, 2.0), 3) * 0.8, 1.0); }` }));
  shine.position.set(GLASS[0], COUNTER + .07, GLASS[2]); shine.rotation.y = Math.atan2(SUN.z, -SUN.x); shine.userData.moves = true; shine.userData.unlit = true; (shine.material as THREE.Material).userData.own = true; if (detailed) room.add(shine);
  const steam = createSteam(room, outdoors, detailed), jet = { value: .16 }; steam.add([CUP[0], COUNTER + 2.1, CUP[2]], 4.6, 9.5, 1, 1); steam.add([33.6, COUNTER + 4.4, -7.8], 3.4, 7, 5, .7); steam.add([23.5, COUNTER + 4.9, -4.2], 5, 10, 8, 1.5, jet); if (detailed) for (const [x, z, s] of [[-66.8, 14, 2], [56, 2.6, 3], [37, 32, 4]] as const) steam.add([x, z === 2.6 ? COUNTER + 2 : LOW + 17.8, z], 4, 9, s * 3, .8);

  room.traverse(object => { object.castShadow = false; });
  // The sky at the windows, what the boards throw back, and the lamps
  scene.add(new THREE.HemisphereLight(0xe6ecf4, 0xb09a82, 2));
  const day = new THREE.DirectionalLight(0xfff0dc, .5); day.position.copy(SUN).multiplyScalar(60); scene.add(day);
  const bulbs = [[-24, 18, -24, 260], [25, 19, -24, 260], [52, 18, -32, 240]].map(([x, y, z, power]) => { const light = new THREE.PointLight(0xffc98c, power, 62, 1.7); light.position.set(x, y, z); scene.add(light); return light; });
  scene.background = new THREE.Color(0xbfd2ea);

  const swing = spots.map(() => ({ x: 0, v: 0 })), side = spots.map(() => ({ x: 0, v: 0 })); let last = -1, puff = 9, gold = 0, idle = true; const shown = { gold: { value: 0 }, stir: steam.stir };
  return {
    step(seconds: number) {
      const passed = last < 0 ? .016 : Math.min(.06, Math.max(0, seconds - last)); last = seconds; street.step(seconds);
      ring.value = Math.min(9, ring.value + passed); steam.stir.value *= Math.exp(-passed * 1.1); gold *= Math.exp(-passed * .6); shown.gold.value = gold; puff = Math.min(9, puff + passed); jet.value = .16 + 1.25 * Math.min(1, puff / .12) * Math.exp(-Math.max(0, puff - .5) * 1.7); turning.rotation.x = seconds * .9;
      let most = 0; for (const list of [swing, side]) for (const each of list) { each.v += (-each.x * 7.4 - each.v * .55) * passed; each.x += each.v * passed; most = Math.max(most, Math.abs(each.x), Math.abs(each.v) * .3); }
      if (most > .0006) { hang(i => i < 20 ? swing[i].x : side[i - 20].x); idle = false; } else if (!idle) { hang(() => 0); idle = true; }
    },
    cleared(rows: number) {
      steam.stir.value = Math.min(1.4, .55 + rows * .2); if (rows > 1) { ring.value = 0; wind.blow(rows); } if (rows > 2) { puff = 0; for (const [i, each] of swing.entries()) { each.v = THREE.MathUtils.clamp(each.v + (.16 + .05 * (i * 7 % 3)) * (i % 2 ? 1 : -1) * (rows > 3 ? 1.5 : 1), -.42, .42); side[i].v = THREE.MathUtils.clamp(side[i].v + .07 * (i % 3 - 1), -.2, .2); } } if (rows > 3) { outdoors.uniforms.flare.value = 1; gold = 1; } bulbs.length = 3;
    },
    air: {
      // The sun in the air of the room: it comes past the houses, the leaves and the bars of the windows, and shows the dust.
      light: `${outdoors.light} uniform float gold, stir;
        vec3 lightAt(vec3 here) {
          if (here.x < ${(-SIDE + .5).toFixed(1)} || here.z < ${(BACK + .5).toFixed(1)} || here.y > ${HIGH.toFixed(1)}) return vec3(0.0);
          float open = sunAt(here, 1); if (open <= 0.0) return vec3(0.0);
          vec3 flow = vec3(time * 0.05, time * 0.03, time * 0.04) + stir * vec3(0.3, 0.5, 0.2) * sin(time * 1.3); float dust = noise3(here * 0.13 + flow), fine = noise3(here * 0.8 + flow * 2.4), spark = smoothstep(0.80, 0.92, noise3(here * 2.6 + flow * 5.0));
          return mix(vec3(1.0, 0.88, 0.70), vec3(1.0, 0.76, 0.36), gold * 0.8) * open * (0.35 + 0.55 * dust + 0.4 * fine * fine + spark * (0.25 + 2.6 * gold)) * (1.0 + 0.9 * flare) * smoothstep(7.0, -8.0, here.z - 0.35 * abs(here.x));
        }`,
      uniforms: { ...outdoors.uniforms, ...shown },
    },
    dispose() { street.dispose(); },
  };
}
