import * as THREE from "three";
import { group } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { createCounter, CUP, GLASS } from "@/features/perabel/solo/blocks/arcade/cafe/counter";
import { createIndoors } from "@/features/perabel/solo/blocks/arcade/cafe/finish";
import { furnish, shadows } from "@/features/perabel/solo/blocks/arcade/cafe/furniture";
import { roaster } from "@/features/perabel/solo/blocks/arcade/cafe/machine";
import { latteArt } from "@/features/perabel/solo/blocks/arcade/cafe/latte";
import { BACK, COUNTER, createRoom, FRONT, HIGH, LAMPS, LOW, SIDE, WINDOWS } from "@/features/perabel/solo/blocks/arcade/cafe/room";
import { createCafeShow, type Cup } from "@/features/perabel/solo/blocks/arcade/cafe/show";
import { createSteam } from "@/features/perabel/solo/blocks/arcade/cafe/steam";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createSwings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import { createBatch } from "@/features/perabel/solo/blocks/arcade/outdoors/batch";
import { sparing } from "@/features/perabel/solo/blocks/arcade/outdoors/thin";
import { createWind } from "@/features/perabel/solo/blocks/arcade/outdoors/wind";
import { createCat } from "@/features/perabel/solo/blocks/arcade/street/cat";
import { createStreet } from "@/features/perabel/solo/blocks/arcade/street/street";

export { COUNTER };
/** The sun of a morning in May: it stands low over the roofs at the left and shines through the windows, deep into the room. */
const SUN = new THREE.Vector3(-.83, .43, .36).normalize();

/** An old roastery in the morning: a counter with a machine of steel and brass, cakes under glass, shelves, tables of guests, and behind its windows the street of a town. */
export function createBistro(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer, _tell: Tell, rich = detailed, life: Life) {
  const wind = createWind(), street = createStreet(scene, renderer, detailed, rich, wind, SUN), { outdoors } = street, f = createIndoors(outdoors, detailed, LAMPS), room = group(scene, [0, 0, 0]), batch = createBatch(room, detailed ? 34 : 24, sparing(detailed, rich), 14), shade = shadows();
  // What is drunk here. A ring runs over it when something heavy falls onto the counter.
  const cup: Cup = { ring: { value: 9 }, strong: { value: 0 }, pour: { value: new THREE.Vector2(0, 1) } }, { ring, strong, pour } = cup, seen = { ring, strong, pour, pours: { value: latteArt() } };
  const head = "uniform float ring, strong; uniform vec2 pour; uniform sampler2D pours;", wave = "float d = length(vOwnUv - 0.5) * 2.0; bumps = sin(d * 24.0 - ring * 13.0) * 0.06 * strong * exp(-ring * 1.6) * smoothstep(0.0, 0.1, ring) * smoothstep(1.0, 0.85, d);";
  // Foam lies on the crema in a figure that is poured leaf by leaf; the ring of a blow bends it.
  const latte = f.make("latte", "glaze", { rough: .3, surface: { depth: .1 }, uniforms: seen, head, look: /* glsl */ `${wave} vec2 q = vOwnUv + normalize(vOwnUv - 0.5 + 1e-4) * bumps * 0.25; float fine = noise3(vec3(q * 46.0, 2.0)), broad = noise3(vec3(q * 7.0, 5.0)); tone = mix(vec3(0.50, 0.205, 0.062), vec3(0.29, 0.10, 0.026), broad * 0.7 + 0.3 * fine); tone = mix(tone, vec3(0.13, 0.042, 0.012), smoothstep(0.72, 1.0, d));
    vec2 foam = texture2D(pours, (clamp(q, 0.004, 0.996) + vec2(mod(pour.x, 2.0), 1.0 - floor(pour.x / 2.0))) * 0.5).rg; float order = pow(foam.g / max(foam.r, 0.02), 0.4545), there = smoothstep(0.3, 0.6, foam.r) * smoothstep(1.0 - pour.y - 0.06, 1.0 - pour.y + 0.02, order) * step(0.001, pour.y); tone = mix(tone, vec3(0.93, 0.80, 0.60) * (0.92 + 0.12 * fine), there); bumps += there * 0.012;` }), coffee = f.make("coffee", "glaze", { color: 0x3a1a0c, rough: .08, surface: { depth: .1 }, uniforms: seen, head, look: `${wave} tone *= 1.0 - 0.3 * smoothstep(0.9, 1.0, d); tone = mix(tone, vec3(0.30, 0.14, 0.05), smoothstep(0.78, 0.96, d));` });
  const stain = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: picture(128, 128, c => { c.clearRect(0, 0, 128, 128); for (const [r, w, a] of [[50, 5, .5], [49, 12, .16], [52, 2, .5]]) { c.strokeStyle = `rgba(70,36,14,${a})`; c.lineWidth = w; c.beginPath(); c.arc(64, 64, r, .3, 6); c.stroke(); } }) }); stain.userData.own = true;
  const { hang, spots } = createRoom(batch, room, f, detailed); const { brew, hopper, drink, spoon } = createCounter(batch, room, f, shade, detailed, latte, coffee); furnish(batch, f, shade, { latte, coffee, stain });
  const { turning, made } = roaster(batch, room, f, [72, LOW, 24], -Math.PI / 2), wheel = createBatch(turning); for (const shape of made) wheel.add(f.iron, shape, [0, 0, 0], { tint: 0x8c3a28 }); wheel.close(); shade.add(71, LOW + .1, 28, 32, 52, .7);
  batch.close(); shade.close(room);
  const cat = createCat(street.town, outdoors, { from: -66, to: -22, rest: -39, y: WINDOWS.low + .15, z: BACK - 5.2 });
  outdoors.bakeSun(renderer, [street.town, room], new THREE.Box3(new THREE.Vector3(-400, LOW - 2, -330), new THREE.Vector3(SIDE + 1, 70, FRONT + 1)), detailed ? 4096 : 2048);

  // Light that a glass of water gathers on the wood, in lines that tremble
  const shine = new THREE.Mesh(new THREE.PlaneGeometry(9, 5).rotateX(-Math.PI / 2).translate(4.6, 0, 0), new THREE.ShaderMaterial({ uniforms: outdoors.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 at; varying vec3 here; void main() { at = uv; vec4 p = modelMatrix * vec4(position, 1.0); here = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `varying vec2 at; varying vec3 here; ${outdoors.head} void main() { vec2 p = vec2(at.x * 3.0, (at.y - 0.5) * (2.2 + at.x * 1.6)); float a = abs(noise3(vec3(p * 2.2, time * 0.22)) - 0.5), b = abs(noise3(vec3(p * 3.4 + 7.0, time * 0.3)) - 0.5), c = pow(max(0.0, 1.0 - a * 7.0), 4.0) + 0.7 * pow(max(0.0, 1.0 - b * 7.0), 4.0), rim = exp(-pow((length(vec2(at.x * 2.0 - 0.75, (at.y - 0.5) * 2.2)) - 0.62) * 13.0, 2.0)); float in_ = smoothstep(0.5, 0.12, abs(at.y - 0.5)) * smoothstep(0.0, 0.12, at.x) * smoothstep(1.0, 0.35, at.x); gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * (c * 0.9 + rim * 0.8) * in_ * sunAt(here + vec3(-4.0, 3.0, 2.0), 3) * 0.8, 1.0); }` }));
  shine.position.set(GLASS[0], COUNTER + .07, GLASS[2]); shine.rotation.y = Math.atan2(SUN.z, -SUN.x); shine.userData.moves = true; shine.userData.unlit = true; (shine.material as THREE.Material).userData.own = true; if (detailed) room.add(shine);
  // Dust that turns to gold in the sun after four rows at once, whirls up and sinks
  const shown = { gold: { value: 0 }, stir: { value: 0 }, since: { value: 9 } }, motes = new THREE.BufferGeometry(), many = detailed ? 420 : 90, place = new Float32Array(many * 3), random = seeded(99); for (let i = 0; i < place.length; i++) place[i] = random(); motes.setAttribute("position", new THREE.BufferAttribute(place, 3));
  const golden = new THREE.Points(motes, new THREE.ShaderMaterial({ uniforms: { ...outdoors.uniforms, ...shown }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float time, gold, since; varying float strong; varying vec3 here; void main() { vec3 s = position; here = vec3(mix(-58.0, 40.0, s.x), ${COUNTER.toFixed(1)} + 1.0 + s.y * 34.0, mix(-46.0, 10.0, s.z)); float t = min(since, 6.0), burst = 1.0 - exp(-t * 1.6); here += vec3(sin(time * 0.9 + s.y * 20.0) * 1.6 + burst * (s.x - 0.3) * 16.0, burst * (3.0 + 7.0 * s.z) - t * t * 0.28, cos(time * 0.8 + s.x * 23.0) * 1.6 + burst * (s.z - 0.5) * 8.0); strong = gold * (0.35 + 0.65 * abs(sin(time * (1.5 + 3.0 * s.y) + s.z * 40.0))); vec4 p = viewMatrix * vec4(here, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = gold < 0.01 ? 0.0 : clamp(projectionMatrix[1][1] * (110.0 + 190.0 * s.y * s.x) / -p.z, 1.5, 15.0); }`,
    fragmentShader: `varying float strong; varying vec3 here; ${outdoors.head} void main() { float d = length(gl_PointCoord - 0.5) * 2.0, lit = 0.35 + 0.65 * sunAt(here, 1); gl_FragColor = vec4(vec3(1.0, 0.72, 0.28) * (pow(max(0.0, 1.0 - d), 2.0) * 3.0 + 4.5 * smoothstep(0.3, 0.0, d)) * strong * lit, 1.0); }` })); golden.frustumCulled = false; golden.visible = false; golden.userData.unlit = true; golden.renderOrder = 4; room.add(golden);
  const steam = createSteam(room, outdoors, detailed), jet = { value: .16 }; steam.add([CUP[0], COUNTER + 2.1, CUP[2]], 4.6, 9.5, 1, 1); steam.add([33.6, COUNTER + 4.4, -7.8], 3.4, 7, 5, .7); steam.add([23.5, COUNTER + 4.9, -4.2], 5, 10, 8, 1.5, jet); if (detailed) for (const [x, z, s] of [[-66.8, 14, 2], [56, 2.6, 3], [37, 32, 4]] as const) steam.add([x, z === 2.6 ? COUNTER + 2 : LOW + 17.8, z], 4, 9, s * 3, .8);

  room.traverse(object => { object.castShadow = false; });
  // The sky at the windows, what the boards throw back, and the lamps
  scene.add(new THREE.HemisphereLight(0xe6ecf4, 0xb09a82, 2));
  const day = new THREE.DirectionalLight(0xfff0dc, .5); day.position.copy(SUN).multiplyScalar(60); scene.add(day);
  for (const [x, y, z, power] of [[-24, 18, -24, 260], [25, 19, -24, 260], [52, 18, -32, 240]]) { const light = new THREE.PointLight(0xffc98c, power, 62, 1.7); light.position.set(x, y, z); scene.add(light); }
  scene.background = new THREE.Color(0xbfd2ea);

  // Everything that moves is in its place, even where nothing ever moves.
  street.step(4);
  const swing = spots.map(() => ({ x: 0, v: 0 })), side = spots.map(() => ({ x: 0, v: 0 })); let last = -1, puff = 9, blown = 1, gold = 0, idle = true;
  // What the day looks like, and what is left of it in the evening
  const { sunTone, skyAbove, skyBelow, hazeTone, night } = outdoors.uniforms, hours = ([[sunTone, 0x05070c], [skyAbove, 0x50639c], [skyBelow, 0x3a3040], [hazeTone, 0x3d4274]] as const).map(([{ value }, dark]) => ({ value: value as THREE.Color, day: (value as THREE.Color).clone(), dark: new THREE.Color(dark) })), grind = { value: 0 };
  const show = createCafeShow({
    life, cup, steam, brew, grind, warm: f.warm, run: street.f.run, bulbs: street.bulbs, fountains: street.fountains, cat, wind,
    puff(much) { puff = 0; blown = much; }, gold() { outdoors.uniforms.flare.value = 1; gold = 1; shown.since.value = 0; },
    late(much) { night.value = much; for (const { value, day: bright, dark } of hours) value.copy(bright).lerp(dark, much); },
    slosh: createSwings([{ object: drink, axis: "z", often: 2.6, rub: 2.2, give: .05, most: .07 }]), clatter: createSwings([{ object: spoon, axis: "y", jumps: true, often: 3.4, rub: 5, give: .32, most: .5 }, { object: spoon, axis: "z", often: 4.5, rub: 5, give: .09, late: .03 }]),
    lamps: { push(rows) { for (const [i, each] of swing.entries()) { each.v = THREE.MathUtils.clamp(each.v + (.16 + .05 * (i * 7 % 3)) * (i % 2 ? 1 : -1) * (rows > 3 ? 1.5 : 1), -.42, .42); side[i].v = THREE.MathUtils.clamp(side[i].v + .07 * (i % 3 - 1), -.2, .2); } } },
  });
  return {
    feel: show.feel,
    move(passed: number) { const seconds = passed / 1000, moving = show.step(seconds); hopper.rotation.y += seconds * 7 * Math.min(1, grind.value * 2); hopper.position.y = 9.5 + (grind.value > 0 ? .04 * Math.sin(hopper.rotation.y * 9) : 0); return moving; },
    step(seconds: number) {
      const passed = last < 0 ? .016 : Math.min(.06, Math.max(0, seconds - last)); last = seconds; street.step(seconds);
      steam.stir.value *= Math.exp(-passed * 1.1); gold *= Math.exp(-passed * .6); shown.gold.value = gold; shown.stir.value = steam.stir.value; shown.since.value += passed; golden.visible = gold > .01; puff = Math.min(9, puff + passed); jet.value = .16 + 1.25 * blown * Math.min(1, puff / .12) * Math.exp(-Math.max(0, puff - .5) * 1.7); turning.rotation.x = seconds * .9;
      let most = 0; for (const list of [swing, side]) for (const each of list) { each.v += (-each.x * 7.4 - each.v * .55) * passed; each.x += each.v * passed; most = Math.max(most, Math.abs(each.x), Math.abs(each.v) * .3); }
      if (most > .0006) { hang(i => i < 20 ? swing[i].x : side[i - 20].x); idle = false; } else if (!idle) { hang(() => 0); idle = true; }
    },
    air: {
      // The sun in the air of the room: it comes past the houses, the leaves and the bars of the windows, and shows the dust.
      light: `${outdoors.light} uniform float gold, stir;
        vec3 lightAt(vec3 here) {
          if (here.x < ${(-SIDE + .5).toFixed(1)} || here.z < ${(BACK + .5).toFixed(1)} || here.y > ${HIGH.toFixed(1)}) return vec3(0.0);
          float open = sunAt(here, 1); if (open <= 0.0) return vec3(0.0);
          vec3 flow = vec3(time * 0.05, time * 0.03, time * 0.04) + stir * vec3(0.3, 0.5, 0.2) * sin(time * 1.3); float dust = noise3(here * 0.13 + flow), fine = noise3(here * 0.8 + flow * 2.4), spark = smoothstep(0.80, 0.92, noise3(here * 2.6 + flow * 5.0));
          return mix(vec3(1.0, 0.88, 0.70), vec3(1.0, 0.76, 0.36), gold * 0.8) * open * (0.35 + 0.55 * dust + 0.4 * fine * fine + spark * (0.25 + 4.0 * gold)) * (1.0 + 0.9 * flare) * (1.0 - night) * smoothstep(7.0, -8.0, here.z - 0.35 * abs(here.x));
        }`,
      uniforms: { ...outdoors.uniforms, ...shown },
    },
    dispose() { street.dispose(); },
  };
}
