import * as THREE from "three";
import type { Mirrors } from "@/features/perabel/games/table/stage/effects/mirrors";
import { box, group, lathe, rod, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { createGround, createHeights, FALL, GARDEN, GATE, groundAt, WALL, WATER } from "@/features/perabel/solo/blocks/arcade/garden/ground";
import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import { createBlade } from "@/features/perabel/solo/blocks/arcade/garden/blade";
import { createCranes } from "@/features/perabel/solo/blocks/arcade/garden/cranes";
import { createShafts } from "@/features/perabel/solo/blocks/arcade/garden/shafts";
import { createDojoShow } from "@/features/perabel/solo/blocks/arcade/garden/show";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import { createGusts } from "@/features/perabel/solo/blocks/arcade/life/gusts";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import type { Swings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import { createLeaves, leafShape } from "@/features/perabel/solo/blocks/arcade/garden/leaves";
import { bamboo, undergrowth } from "@/features/perabel/solo/blocks/arcade/garden/plants";
import { createPond } from "@/features/perabel/solo/blocks/arcade/garden/pond";
import { createRanges } from "@/features/perabel/solo/blocks/arcade/garden/ranges";
import { cairn, createFinishes, lantern, rock } from "@/features/perabel/solo/blocks/arcade/garden/stone";
import { bridge, gable, gate, house, pagoda, pavilion, wall } from "@/features/perabel/solo/blocks/arcade/garden/timber";
import { stem } from "@/features/perabel/solo/blocks/arcade/models";
import { createBatch } from "@/features/perabel/solo/blocks/arcade/outdoors/batch";
import { createFoliage } from "@/features/perabel/solo/blocks/arcade/outdoors/foliage";
import { createOutdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";
import { createSky } from "@/features/perabel/solo/blocks/arcade/outdoors/sky";
import { createTrees } from "@/features/perabel/solo/blocks/arcade/outdoors/trees";
import { sparing } from "@/features/perabel/solo/blocks/arcade/outdoors/thin";
import type { Wind } from "@/features/perabel/solo/blocks/arcade/outdoors/wind";

/** Posts of the porch stand here; the light that comes in knows them too. */
export const POSTS = [24, 50, 76] as const;
/** Everything behind the open doors of the fencing hall, in the last light of a day in autumn: the porch, a garden around a pond, its wall and gate, and the mountains. */
export function createGarden(scene: THREE.Scene, renderer: THREE.WebGLRenderer, detailed: boolean, rich: boolean, wind: Wind, sun: THREE.Vector3, base: number, { life, tell, swings }: { life: Life; tell: Tell; swings: Swings }) {
  const outdoors = createOutdoors(detailed, wind, { sun, sunTone: 0xffb36e, sunPower: 2.9, above: 0xb2bbdc, below: 0x8a7050, fill: .95, haze: 0xb3adb3, from: 150, rate: .00095, floor: base - 6, mist: 30 });
  const garden = group(scene, [0, base, 0]), shaded = group(garden, [0, 0, 0]), f = createFinishes(outdoors, base), batch = createBatch(shaded, 48, sparing(detailed, rich)), far = createBatch(garden, 48, sparing(detailed, rich)), foliage = createFoliage(shaded, outdoors, detailed, "near", rich ? 1 : .7), behind = createFoliage(garden, outdoors, detailed, "behind", rich ? .8 : .5), trees = createTrees(shaded, outdoors, foliage, detailed), others = createTrees(garden, outdoors, behind, detailed), random = seeded(2205), luck = createLuck();
  const sky = createSky(garden, renderer, outdoors, detailed, 1340, {
    near: "vec3(1.7, 0.80, 0.26)", away: "vec3(0.95, 0.60, 0.36)", middle: "vec3(0.42, 0.52, 0.70)", high: "vec3(0.10, 0.24, 0.55)", cover: .39, lit: "vec3(1.7, 0.92, 0.48)", dark: "vec3(0.34, 0.31, 0.40)", edge: "vec3(1.9, 0.72, 0.26)", sun: { size: .03, strength: 16, way: [-.345, .104, -.93] },
  });
  const ranges = createRanges(garden, outdoors, detailed), heights = createHeights(), pond = createPond(garden, outdoors, heights, wind, detailed, (x, z, much) => {
    for (let i = life.count(20 * much); i--;) { const a = luck.any() * 6.283, out = luck.span(1, 5) * much; life.motes.add({ look: luck.chance(.3) ? "foam" : "drop", x: x + Math.cos(a), y: base + WATER + .3, z: z + Math.sin(a), vx: Math.cos(a) * out, vy: luck.span(5, 13) * Math.sqrt(much), vz: Math.sin(a) * out, fall: 24, drag: .2, size: luck.small(.16, .6), color: luck.pick(["#ffe6c4", "#ffffff", "#ffd29a"]), life: luck.span(.6, 1.2), much: .85 }); }
  });
  createGround(garden, outdoors, detailed, base);
  const on = (x: number, z: number, up = 0): Place3 => [x, groundAt(x, z) + up, z];

  // --- The porch: boards on a frame, posts on round stones, steps down to the garden ---
  for (let i = 0; i < 84; i++) batch.add(f.timber, box(1.92, .55, 13.4 + (i * 7 % 5) * .08), [i * 2 - 83, -.3 - (i * 3 % 4) * .02, -53.4], { tint: [0x9a6a48, 0x8d5f40, 0xa37250, 0x855a3d][i * 5 % 4], along: "z" });
  batch.add(f.timber, box(168, 1.3, 1), [0, -1, -59.6], { tint: 0x6a452f, along: "x" });
  for (const x of POSTS) for (const s of [-1, 1]) { batch.add(f.granite, lathe([[0, 0], [2, 0], [2.3, .5], [2.1, 1.2], [1.4, 1.6], [0, 1.6]], 22), [s * x, GARDEN - .2, -58.6], { tint: 0xb0aa9e }); batch.add(f.timber, rod(1, 43, .94, 16), [s * x, 19.6, -58.6], { tint: 0x7a5138, along: "y" }); batch.add(f.timber, box(1.2, 1.2, 13), [s * x, 37, -52.6], { tint: 0x6a452f, along: "z" }); batch.add(f.timber, stem([[0, 33, -58.6], [0, 36.6, -61], [0, 38, -65]], () => .5, 10, 8), [s * x, 0, 0], { tint: 0x6a452f }); }
  batch.add(f.timber, box(168, 1.5, 1.4), [0, 39, -58.6], { tint: 0x6a452f, along: "x" }); for (let i = 0; i < 43; i++) batch.add(f.timber, box(.7, .8, 22), [i * 4 - 84, 40.6, -57], { turn: [-.13, 0, 0], tint: 0x5c3c2a, along: "z" });
  batch.add(f.timber, box(170, .4, 22), [0, 41.4, -57], { turn: [-.13, 0, 0], tint: 0x4f3424, along: "x" });
  for (const [x, w] of [[38, 15], [-30, 12]]) { for (let i = 0; i < 2; i++) { batch.add(f.timber, box(w, .5, 3), [x, -1.3 - i * 1.2, -61.4 - i * 2.4], { tint: 0x8d5f40, along: "x" }); for (const s of [-1, 1]) batch.add(f.timber, box(.7, 1.6 - i * .5, 2.6), [x + s * (w / 2 - 1), -2.1 - i * .8, -61.4 - i * 2.4], { tint: 0x5c3c2a }); } batch.add(f.granite, rock(4, x, 3, [1.5, .3, .8]), [x, GARDEN + .1, -67], { tint: 0xa8a297 }); }
  // A wind chime of iron under the eaves; the paper below its bell catches the wind.
  const chime = group(garden, [-31, 35.5, -56]), hung = createBatch(chime); hung.add(f.iron, rod(.05, 3, .05, 5), [0, -1.5, 0]); hung.add(f.iron, lathe([[0, 2.2], [.8, 2], [1.35, 1.1], [1.5, 0], [1.38, 0], [1.2, 1], [0, 1.9]], 26), [0, -5, 0], { tint: 0x6a7a72 }); hung.add(f.iron, rod(.04, 5, .04, 5), [0, -6, 0]); hung.add(outdoors.paint("slip", { tinted: true, side: THREE.DoubleSide, look: "through = 0.7; tone *= 0.85 + 0.2 * noise3(p * 3.0);" }), box(1.3, 4.6, .05), [0, -10.4, 0], { tint: 0xf3e2c2 }); hung.close();

  // --- Around the pond ---
  const stones: [number, number, number, number][] = [[-47, -96, 4.6, 1], [-54, -92, 3, 2], [-98, -96, 6, 3], [-108, -104, 4.4, 4], [-112, -116, 5.6, 5], [-104, -134, 6, 6], [-20, -103, 3.2, 7], [-30, -98, 2.4, 8], [-24, -134, 4.4, 9], [-44, -140, 5, 10], [6, -104, 3.6, 11], [34, -100, 2.8, 12], [33, -122, 4.6, 13], [84, -120, 4.2, 14], [90, -104, 3.4, 15], [82, -96, 2.2, 16], [48, -148, 4.6, 17], [92, -146, 3.8, 18], [136, -110, 5, 19], [160, -118, 4, 20], [-70, -86, 2.6, 21], [-84, -83, 3.2, 22], [66, -92, 2, 23], [12, -124, 3, 24]];
  for (const [x, z, r, own] of stones) { batch.add(f.granite, rock(r, own, 4, [1.15, .78 + (own % 3) * .16, 1]), on(x, z, r * .12), { turn: [0, own, 0], tint: [0x9c968b, 0x86837c, 0xaca391, 0x78777a][own % 4] }); if (own % 2) batch.add(f.granite, rock(r * .5, own + 40, 3), on(x + r * 1.2, z + r * .5, 0), { tint: 0x8f8a80 }); }
  // The rocks over which the water falls stand in steps, one behind the other.
  for (const [x, y, z, r, own] of [[-9, 2, 0, 7, 1], [9.5, 1, 0, 6.4, 2], [-8, 9, -6, 7.4, 3], [8, 8, -6.5, 7, 4], [0, 5, -9, 9, 5], [-15, 4, -3, 6, 6], [15, 3, -3, 5.6, 7], [0, 12, -14, 8, 8], [-4.4, 2.6, 2.6, 2.2, 9], [3.6, 1.2, 3, 2.4, 10], [-11, 13, -14, 7, 11], [11, 12, -14, 6.6, 12], [-20, 1, 2, 5, 13], [20, 0, 2, 4.4, 14], [-1, -5, 5, 2.4, 15], [6, -5.2, 6, 1.8, 16], [-7, -5, 6, 2, 17]]) batch.add(f.cliff, rock(r, own * 7 + 3, 4, [1.05, 1.15, .9]), [FALL.x + x, y > 3 ? y * 1.32 - 1 : y - 1, FALL.z + z - 3], { turn: [0, own * 1.3, 0], tint: [0x8d8a86, 0x77757a, 0x9b9488][own % 3] });
  for (const [x, z, kind, turn] of [[-50, -104, "snow", .3], [36, -82, "tall", .2], [-100, -88, "low", 1], [95, -116, "tall", .5], [70, -178, "small", 0], [-58, -76, "small", .2], [88, -160, "small", .4], [-118, -92, "small", 0], [146, -104, "snow", 1], [-164, -104, "tall", 0]] as const) { batch.at(on(x, z), turn, kind === "small" ? .9 : 1); lantern(batch, f, kind, Math.abs(x * .01)); batch.at(); }
  for (const [x, z, own] of [[-36, -92, 3], [99, -124, 5], [-92, -84, 8]]) { batch.at(on(x, z)); cairn(batch, f, own); batch.at(); }
  // Stepping stones, mossy at their edges
  const steps: [number, number, number][] = [[38, -72, 2.6], [36.5, -77, 2.3], [37, -82, 2.5], [35, -87, 2.4], [33, -92, 2.7], [32.4, -97, 2.3], [33, -102.5, 2.6], [36.5, -106.6, 2.3], [90, -112, 2.5], [93, -117, 2.3], [93.5, -122.5, 2.6], [91, -128, 2.3], [91.4, -134, 2.6], [89.5, -140, 2.4], [90.6, -146, 2.6], [89, -152, 2.3], [87, -158, 2.6], [85, -164, 2.5], [82, -170, 2.3], [80.6, -176, 2.6], [79, -182, 2.5], [-31, -72, 2.5], [-34, -78, 2.4], [-41, -80, 2.6], [-48, -79, 2.3], [-55, -79.4, 2.6], [-63, -78, 2.4], [-71, -77, 2.5], [-79, -76, 2.3], [-87, -75, 2.6], [-95, -74, 2.3], [-103, -75, 2.5], [-111, -78, 2.4], [-119, -81.5, 2.6], [-126, -85, 2.4]];
  steps.forEach(([x, z, r], i) => batch.add(f.granite, rock(r, i * 3 + 60, 3, [1.1, .26, .92]), on(x, z, .5), { turn: [0, i, 0], tint: [0xa39d92, 0x8e8a82, 0xb2a996][i % 3] }));
  bridge(batch, f, [62, GARDEN + .4, -109.5], 50, 6.4, 0);
  pavilion(batch, f, on(-146, -98), 10);
  house(batch, f, on(196, -112, .6), 66, 34, -.5);
  // Fences of bamboo: split canes laid side by side and tied with black cord
  for (const [x0, z0, x1, z1] of [[-64, -69, -128, -67], [64, -71, 128, -67]]) { const long = Math.hypot(x1 - x0, z1 - z0), turn = -Math.atan2(z1 - z0, x1 - x0); batch.at([(x0 + x1) / 2, GARDEN + .6, (z0 + z1) / 2], turn); for (let i = 0; i < long / .74; i++) batch.add(f.bamboo, rod(.37, 6.4 + (i * 7 % 5) * .1, .36, 6), [i * .74 - long / 2, 3, 0], { tint: [0xc2ae6c, 0xb29c5c, 0xcab87c, 0x9f8f58][i * 3 % 4], along: "y" }); for (const y of [1.2, 3.4, 5.4]) for (const s of [-1, 1]) batch.add(f.bamboo, rod(.3, long, .3, 7).rotateZ(Math.PI / 2), [0, y, s * .5], { tint: 0xa88f50, along: "x" }); batch.add(f.bamboo, rod(.6, long + 1, .6, 9).rotateZ(Math.PI / 2), [0, 6.6, 0], { tint: 0xb8a064, along: "x" }); for (let i = 0; i < long / 4; i++) for (const y of [1.2, 3.4, 5.4, 6.6]) batch.add(f.iron, rod(.66, .22, .66, 7).rotateZ(Math.PI / 2), [i * 4 - long / 2 + 1, y, 0], { tint: 0x1f1a18 }); for (const s of [-1, 0, 1]) batch.add(f.timber, rod(.7, 9, .66, 10), [s * long / 2, 3, 0], { tint: 0x6a4a34, along: "y" }); batch.at(); }
  // A bamboo that fills with water until it tips over and knocks on a stone
  const KNOCK: Place3 = [-45, GARDEN + .4, -84]; batch.at([KNOCK[0], groundAt(KNOCK[0], KNOCK[2]), KNOCK[2]], .5); batch.add(f.granite, lathe([[0, 1.6], [1.7, 1.7], [2.5, 2.5], [3, 2.4], [3.1, 1], [2.6, -1], [0, -1]], 22), [3.4, 0, 0], { tint: 0x99948a }); batch.add(f.granite, rock(1.5, 77, 3), [-4.4, .2, .2], { tint: 0x85827c }); for (const s of [-1, 1]) batch.add(f.bamboo, rod(.34, 6, .32, 8), [0, 2.6, s * 1.1], { tint: 0xa8955a, along: "y" }); batch.add(f.bamboo, rod(.45, 9, .42, 9), [6.6, 3.6, -1.4], { tint: 0xa08c50, along: "y" }); batch.add(f.bamboo, rod(.34, 5, .3, 8).rotateZ(1.25), [4.6, 7, -.8], { tint: 0xb39e5e, along: "x" }); batch.at();
  const knocking = group(garden, [KNOCK[0], groundAt(KNOCK[0], KNOCK[2]) + 4.6, KNOCK[2]], .5), cane = group(knocking, [0, 0, 0]), caned = createBatch(cane); caned.add(f.bamboo, rod(.62, 9, .62, 12).rotateZ(Math.PI / 2), [-.6, 0, 0], { tint: 0xb5a45e, along: "x" }); caned.add(f.iron, rod(.64, .2, .64, 12).rotateZ(Math.PI / 2), [-.2, 0, 0], { tint: 0x2a2420 }); caned.close();

  // --- The wall, the gate, and what stands behind them ---
  wall(far, f, [-322, WALL - 8], [-120, WALL], groundAt); wall(far, f, [-120, WALL], [GATE - 12, WALL], groundAt); wall(far, f, [GATE + 12, WALL], [322, WALL - 8], groundAt); gate(far, f, [GATE, groundAt(GATE, WALL), WALL]);
  for (let i = 0; i < 17; i++) { const z = WALL - 10 - i * 5.4, x = GATE + 4 + Math.sin(i * .35) * 15, y = groundAt(x, z); far.add(f.granite, box(13, 1.6, 5.8), [x, y + .2, z], { turn: [0, Math.sin(i * .35) * .3, 0], tint: [0x9a958b, 0x878279, 0xa69f92][i % 3] }); if (i % 4 === 1) for (const s of [-1, 1]) { far.at([x + s * 9, groundAt(x + s * 9, z), z], 0, 1.05); lantern(far, f, "small", i * .05); far.at(); } }
  house(far, f, [-60, groundAt(-60, -262), -262], 62, 34, .25, 17); house(far, f, [176, groundAt(176, -282), -282], 46, 30, -.3, 14); far.at();
  pagoda(far, f, ranges.stand(.44, .2), 1.5); gable(far, f, [-196, groundAt(-196, -250) + 14, -250], 40, 15, 10, .5); far.add(f.plaster, box(36, 16, 24), [-196, groundAt(-196, -250) + 7, -250], { turn: [0, .5, 0], tint: 0xdcc8a4 });
  // Lanterns of paper on cords between the trees
  for (const [a, b, y] of [[[56, -186], [104, -186], 23], [[-118, -80], [-170, -84], 20]] as [number[], number[], number][]) { const many = 7, sag = (t: number): Place3 => [a[0] + (b[0] - a[0]) * t, y - 5 * Math.sin(Math.PI * t), a[1] + (b[1] - a[1]) * t]; far.add(f.iron, stem([sag(0), sag(.25), sag(.5), sag(.75), sag(1)], () => .1, 24, 4), [0, 0, 0], { tint: 0x2a2018 }); for (let i = 0; i < many; i++) { const [x, h, z] = sag((i + .5) / many); far.add(f.flame, new THREE.SphereGeometry(1.25, 12, 9).scale(1, 1.15, 1), [x, h - 1.7, z]); for (const s of [-.4, -2.9]) far.add(f.iron, rod(.66, .28, .66, 10), [x, h + s + .1, z], { tint: 0x2a2018 }); } for (const [x, z] of [a, b]) far.add(f.timber, rod(.5, y + 4, .45, 8), [x, (y - 4) / 2, z], { tint: 0x5c3c2a, along: "y" }); }

  // --- Trees ---
  const gold = [0xffc848, 0xffa63c, 0xffdc6a, 0xff8a34], wine = [0xf04030, 0xd83030, 0xff5a34, 0xff7838], blossom = [0xffc2d4, 0xffa4c0, 0xffdde6, 0xf98fb0];
  for (const [x, z, tall, lean, tones, near] of [[-98, -84, 60, .04, undefined, 1], [106, -88, 54, -.16, blossom, 1], [-14, -88, 30, -.1, wine, 1], [22, -150, 44, .05, gold, .7], [-122, -152, 52, .1, gold, .7], [126, -164, 50, -.1, undefined, .7], [-30, -168, 42, -.1, blossom, .6], [-166, -126, 46, .05, wine, .6], [170, -152, 44, 0, gold, .5]] as const) trees.plant("maple", on(x, z) as Place3, tall, { near, lean, tones, full: near === 1 ? 1.1 : 1 });
  for (const [x, z, tall, lean] of [[-38, -91, 15, -.3], [97, -140, 24, -.22], [-104, -168, 27, .1], [50, -178, 25, .12], [-14, -98, 14, .25]] as const) trees.plant("pine", on(x, z) as Place3, tall, { near: .8, lean });
  for (let i = 0; i < 16; i++) { const x = (i - 7.5) * 38 + (random() - .5) * 22, z = -212 - random() * 44; if (Math.abs(x - GATE) < 24) continue; const way = x / (54 - z), low = Math.abs(way + .37) < .1 || Math.abs(way - .4) < .12; others.plant(i % 4 === 3 ? "pine" : "maple", on(x, z) as Place3, low ? 17 + random() * 6 : 34 + random() * 22, { near: .34, tones: i % 4 === 3 ? undefined : [gold, wine, undefined][i % 3] }); }
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; others.plant(i % 3 ? "maple" : "plane", on(s * (220 + random() * 80), -84 - random() * 96) as Place3, 40 + random() * 20, { near: .3, tones: i % 3 ? [gold, wine][i % 2] : undefined }); }
  bamboo(shaded, outdoors, foliage, detailed);
  const look = outdoors.paint("fallen leaf", { side: THREE.DoubleSide, clear: true, look: "tone = vColor.rgb; through = 0.95; rough = 0.7; float vein = noise3(p * 5.0); tone *= 0.8 + 0.4 * vein;" });
  undergrowth(shaded, outdoors, foliage, batch, f, leafShape(), look, [[-92, -84, 38], [92, -82, 34], [-16, -80, 20], [22, -140, 24], [-120, -140, 26], [120, -150, 26], [-60, -53, 20], [56, -53, 18], [36, -74, 14], [84, -108, 16]], detailed);
  trees.close(); others.close(); foliage.close(); behind.close(); batch.close(); far.close();
  const leaves = createLeaves(garden, look, wind, heights, pond, [[-94, 38, -84, 24], [92, 32, -86, 20], [-16, 22, -86, 12], [22, 26, -144, 18], [-116, 34, -146, 20], [118, 30, -156, 18]], detailed);
  outdoors.bakeSun(renderer, [shaded], new THREE.Box3(new THREE.Vector3(-230, base - 10, -215), new THREE.Vector3(230, base + 62, -44)));
  garden.traverse(object => { object.castShadow = object.receiveShadow = false; });

  const blade = createBlade(garden), cranes = createCranes(garden), shafts = createShafts(garden, wind.time, detailed), gusts = createGusts(scene, { color: 0xffe6c2, r: 20, z: -6 });
  let last = -1, tipped = 0, filled = 0;
  const swing = { x: 0, v: 0 }, show = createDojoShow({ life, wind, pond, leaves, swings, gusts, blade, cranes, shafts, flare: outdoors.uniforms.flare, knock: much => { swing.v += much * 3.4; }, tell, floor: base });
  return {
    outdoors,
    step(seconds: number) {
      const passed = last < 0 ? .016 : Math.min(.06, Math.max(0, seconds - last)); last = seconds;
      wind.time.value = seconds; wind.step(passed); show.step(passed, blade.mesh); cranes.step(passed); outdoors.uniforms.flare.value *= Math.exp(-passed * .75); if (outdoors.uniforms.flare.value < .004) outdoors.uniforms.flare.value = 0;
      pond.step(passed, seconds); leaves.step(passed, seconds);
      const blow = wind.at(-31, -56); swing.v += (blow * 1.5 * (1 + .5 * Math.sin(seconds * 3.1)) - swing.x * 9 - swing.v * .9) * passed; swing.x += swing.v * passed; chime.rotation.z = swing.x * .55; chime.rotation.y = Math.sin(seconds * .6) * .7;
      // It fills slowly, tips over at once and falls back with a knock.
      filled += passed; if (filled > 8.5) filled = 0; tipped = filled < 7 ? .34 - .1 * filled / 7 : filled < 7.45 ? .24 - 1.1 * ((filled - 7) / .45) ** 2 : filled < 7.9 ? -.86 : -.86 + 1.2 * Math.min(1, (filled - 7.9) / .3) ** 2 - Math.max(0, .06 * Math.sin((filled - 8.2) * 30) * Math.exp(-(filled - 8.2) * 9)) * Number(filled > 8.2); cane.rotation.z = -tipped;
    },
    feel: show.feel,
    reflect(mirrors: Mirrors) { pond.reflect(mirrors, garden); },
    dispose() { sky.dispose(); heights.dispose(); outdoors.dispose(); },
  };
}
