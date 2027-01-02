import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { COIN, NOBI, STAR, stamp, type Sprite } from "@/features/perabel/solo/blocks/arcade/den/sprites";
import type { Swing } from "@/features/perabel/solo/blocks/arcade/life/swings";
import { dent } from "@/features/perabel/solo/blocks/arcade/models";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

type Room = { room: THREE.Group; stuff: Stuff; random: () => number; desk: number; back: number; floor: number; tones: number[]; chrome: THREE.Material; black: THREE.Material; screen: THREE.Texture };

/** The glass of a television: it bulges, its picture is made of lines that melt into each other from afar, and its corners are dark. */
export function createGlass(screen: THREE.Texture) {
  const uniforms = { time: { value: 0 }, power: { value: 1 } };
  const lit = patched(new THREE.MeshPhysicalMaterial({ color: 0x050507, roughness: .08, clearcoat: 1, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: 1.35 }), "den glass", {
    uniforms, head: "uniform float time, power;",
    light: /* glsl */ `{ vec2 q = fract(vEmissiveMapUv * 2.0), e = abs(q - 0.5) * 2.0; float row = q.y * 128.0, fine = 1.0 - smoothstep(0.25, 0.7, fwidth(row));
      totalEmissiveRadiance *= mix(0.86, 0.72 + 0.32 * sin(row * 6.2832), fine * 0.8) * smoothstep(1.0, 0.8, max(e.x, e.y)) * (1.0 - 0.35 * dot(e * e, e * e) * 0.5) * (1.0 + 0.1 * smoothstep(0.1, 0.0, abs(fract(q.y + time * 0.11) - 0.5))) * power; totalEmissiveRadiance += vec3(0.012, 0.016, 0.026) * (1.0 - e.x * e.y); }`,
  });
  lit.userData.own = true;
  return {
    uniforms,
    /** One of the four quarters of the picture, counted from the upper left. */
    put(parent: THREE.Object3D, at: number, w: number, h: number, place: Place3, bulge = .09) {
      const shape = new THREE.PlaneGeometry(w, h, 20, 16), p = shape.getAttribute("position"), uv = shape.getAttribute("uv");
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getY(i) / h * 2; p.setZ(i, w * bulge * (1 - u * u * .6 - v * v * .4)); uv.setXY(i, (uv.getX(i) + at % 2) / 2, (uv.getY(i) + 1 - Math.floor(at / 2)) / 2); }
      shape.computeVertexNormals();
      put(parent, shape, lit, place).castShadow = false;
    },
  };
}

/** What a room for games had long ago: a stack of televisions, a computer with its keys, tapes, a fan, loudspeakers, magazines and a tall lamp. */
export function furnish({ room, stuff, random, desk, back, floor, tones, chrome, black, screen }: Room) {
  const glass = createGlass(screen), swings: Swing[] = [];
  // Plastic that was white once: the sun has made it yellow, most at the top
  const old = (tone: number) => patched(stuff("plastic", tone, .55, {}, { fine: .6, depth: .6 }), "den old plastic", { head: "float aged(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = dot(i, vec3(1.0, 57.0, 113.0)); vec4 h = fract(sin(vec4(a, a + 1.0, a + 57.0, a + 58.0)) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }",
    color: "{ float much = 0.55 * aged(vPlace * 0.16) + 0.45 * aged(vPlace * 0.7); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.95, 0.83, 0.6), smoothstep(0.25, 0.85, much)) * (0.93 + 0.1 * aged(vPlace * 2.6)); }" });
  const beige = old(0xded6c0), red = stuff("plastic", 0xc8403a, .42, {}, { depth: .4 }), grey = old(0xa8a294), paper = (draw: (c: CanvasRenderingContext2D) => void, w = 256, h = 256) => stuff("paper", 0xffffff, .65, { map: picture(w, h, draw) });
  const css = (at: number) => `#${tones[at % 5].toString(16).padStart(6, "0")}`, light = (color: number, much: number) => stuff("glaze", color, .3, { emissive: color, emissiveIntensity: much });
  const moves = (it: THREE.Object3D) => { weld(it); it.userData.moves = true; return it; };

  // A computer on the right: the case with two drives, a screen on a foot, and keys on a curled cable
  const computer = group(room, [18.2, desk, -15.5], -.2); computer.scale.setScalar(.86);
  shade(computer, 0, .06, 1, 20, 18, .85);
  put(computer, slab(14, 11, 3.4, .5, .22), beige, [0, 3.5, 0]); put(computer, box(13, 2.5, .2), grey, [0, 1.85, 5.5]);
  for (const x of [-.6, 3.9]) { put(computer, box(3.9, 1.5, .16), black, [x, 2, 5.62]); put(computer, box(3.2, .22, .2), grey, [x, 2.2, 5.66]); put(computer, box(.5, .28, .2), x > 0 ? light(0x6dff7a, 1.6) : grey, [x - 1.4, 1.55, 5.72]); }
  for (let i = 0; i < 7; i++) put(computer, box(.16, 1.7, .14), black, [-5.9 + i * .34, 1.9, 5.6]);
  put(computer, rod(2.6, .5, 2.3, 30), grey, [0, 3.7, 0]);
  const tubeCase = new THREE.CylinderGeometry(4.6, 7.9, 9, 4, 1).rotateY(Math.PI / 4).rotateX(-Math.PI / 2);
  put(computer, tubeCase, beige, [0, 8.6, -3]); put(computer, slab(12.2, 3.4, 9.6, .5, .22), beige, [0, 13.5, 2.6]); put(computer, box(10.6, 8, .2), black, [0, 8.9, 4.3]);
  glass.put(computer, 2, 9.7, 7.3, [0, 8.95, 4.1]);
  for (let i = 0; i < 3; i++) put(computer, rod(.2, .3, .2, 14).rotateX(Math.PI / 2), i ? grey : light(0xffb84a, 1.8), [3.4 + i * .8, 4.45, 4.35]);
  const keys = group(room, [18, desk, -5.4], -.12);
  shade(keys, 0, .05, 0, 16, 8, .75);
  put(keys, slab(12.6, 4.8, .8, .4, .16), beige, [0, .95, 0], { x: .07 });
  const caps: [THREE.Material, number, number, number][] = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 13 - (j === 3 ? 7 : 0); i++) caps.push([(i === 0 || i === 12) && j !== 3 ? grey : j === 3 && i === 2 ? beige : (i * 7 + j * 3) % 29 === 0 ? red : beige, j === 3 ? [-5, -3.9, 0, 3.7, 4.6, 5.5][i] : -5.4 + i * .9 + j % 2 * .14, -1.5 + j * .96, j === 3 && i === 2 ? 5.4 : .74]);
  for (const [made, x, z, wide] of caps) put(keys, slab(wide, .76, .34, .1, .07), made, [x, 1.34 - z * .07, z], { x: .07 });
  put(room, tube([[18, desk + .5, -7.8], [14, desk + .2, -8.8], [13, desk + .2, -11], [17, desk + .5, -12]], .13), grey);

  // A third television behind the console fills the middle of the desk, for whoever looks past the board from the side.
  const third = group(room, [-.5, desk, -23.5], .04), coal = stuff("plastic", 0x30333d, .45, {}, { fine: .6, depth: .5 });
  shade(third, 0, .05, 0, 24, 15, .85); put(third, slab(18, 9, 1.2, .4, .15), coal, [0, 1.3, 0]); put(third, slab(17, 9, 12.6, .9, .3), coal, [0, 14.2, 0]); put(third, box(12.2, 10, .3), black, [-1.6, 7.9, 4.4]); glass.put(third, 3, 11.2, 9, [-1.6, 7.9, 4.35]);
  for (let i = 0; i < 4; i++) put(third, rod(.34, .4, .3, 18).rotateX(Math.PI / 2), i ? grey : red, [6.3, 11.4 - i * 1.5, 4.6]); for (let i = 0; i < 7; i++) put(third, box(2.2, .16, .14), black, [6.3, 5.4 - i * .42, 4.52]);

  // Loudspeakers whose cones jump with the music
  const cone = stuff("cloth", 0x1c1c24, .9, {}, { fine: 2 }), wood = stuff("wood", 0x5a341c, .45, {}, { depth: 1.1 });
  for (const [x, z, turn] of [[-30.5, -17, .5], [29.4, -15, -.42]] as const) {
    const stand = group(room, [x, desk, z], turn);
    shade(stand, 0, .05, 0, 11, 10, .8); put(stand, slab(6, 6, 12, .2, .08), wood, [0, 12, 0]); put(stand, box(5.4, 11.4, .12), black, [0, 6, 3.02]);
    for (const [y, r] of [[3.9, 2.1], [9, 1.15]] as const) {
      put(stand, new THREE.TorusGeometry(r, .15, 10, 44), chrome, [0, y, 3.1]);
      const it = group(stand, [0, y, 3.06]);
      put(it, lathe([[0, .05], [.3 * r, .1], [.86 * r, .34], [.97 * r, .3], [r, .12]], 40).rotateX(Math.PI / 2), cone); put(it, new THREE.SphereGeometry(r * .32, 22, 10, 0, 6.3, 0, 1.57).rotateX(Math.PI / 2), chrome, [0, 0, .04]);
      moves(it); swings.push({ object: it, axis: "z", jumps: true, often: 6, rub: 9, give: .26, most: .42 });
    }
  }

  // Video tapes in their boxes, a fan on the sill of the shelf, and magazines
  const tape = (at: Place3, turn: number, tone: number, name: string) => { const it = group(room, at, turn); put(it, slab(7.4, 4.2, 1.1, .12, .05), black, [0, 1.1, 0]); put(it, box(6.6, .74, .06), paper(c => { c.fillStyle = "#fbf3df"; c.fillRect(0, 0, 256, 32); c.fillStyle = css(tone); c.fillRect(0, 0, 40, 32); c.fillRect(0, 26, 256, 6); c.fillStyle = "#2a2440"; c.font = "700 20px monospace"; c.fillText(name, 52, 20); }, 256, 32), [0, .56, 2.12]); return it; };
  tape([-32, desk, -4.6], .3, 0, "SUMMER TRIP 91"); tape([-31.8, desk + 1.12, -4.8], .16, 1, "ROBOT FILM"); tape([-32.3, desk + 2.24, -4.5], .42, 2, "SUNDAY SHOW"); tape([33, desk, 1], -.5, 3, "NOBI THE MOVIE");
  const magazine = (at: Place3, turn: number, tone: number, name: string, hero: Sprite) => { const it = group(room, at, turn), front = paper(c => { c.fillStyle = css(tone); c.fillRect(0, 0, 256, 340); c.fillStyle = "#ffffff24"; for (let i = 0; i < 9; i++) c.fillRect(0, 70 + i * 30, 256, 14); c.fillStyle = "#fff8e6"; c.font = "900 46px Arial, sans-serif"; c.textAlign = "center"; c.fillText(name, 128, 50, 240); stamp(c, hero, 128 - hero[0].length * 7, 96, 14); c.fillStyle = "#1c1b3a"; c.fillRect(0, 300, 256, 40); c.fillStyle = "#ffe45c"; c.font = "700 20px monospace"; c.fillText("WIN TIPS + MAPS", 128, 327); }, 256, 340);
    put(it, slab(6.6, 8.8, .36, .08, .03), stuff("paper", 0xf3ead6, .9), [0, .36, 0]); put(it, new THREE.PlaneGeometry(6.5, 8.7, 8, 1).rotateX(-Math.PI / 2), front, [0, .38, 0]); };
  magazine([-27, desk, 5.2], .35, 4, "DOT CLUB", NOBI.leap); magazine([27.6, desk, 5.4], -.3, 1, "PIXEL", STAR); magazine([28.1, desk + .4, 5], -.62, 0, "GAME 8", COIN);
  const fan = group(room, [41, desk, -17], -.55);
  shade(fan, 0, .05, 0, 11, 10, .75); put(fan, lathe([[0, 0], [3.4, 0], [3.3, .7], [1, 1.2], [.55, 2], [.5, 7.2], [0, 7.2]], 40), beige); for (let i = 0; i < 3; i++) put(fan, box(.7, .3, .5), i ? grey : red, [-1 + i, .95, 2.4]);
  const face = group(fan, [0, 9, 0]), wheel = group(face, [0, 0, 1.1]), sky = stuff("plastic", 0x7cc6d8, .3, { side: THREE.DoubleSide });
  put(face, rod(1.1, 2.4, .8, 26).rotateX(Math.PI / 2), beige, [0, 0, -.4]); put(wheel, rod(.7, .6, .6, 22).rotateX(Math.PI / 2), beige);
  for (let i = 0; i < 4; i++) { const blade = dent(new THREE.CircleGeometry(1.9, 26).scale(.72, 1.12, 1), at => 1 + .1 * Math.sin(at.y * 1.4)); put(wheel, blade, sky, [Math.cos(i * 1.571) * 2.1, Math.sin(i * 1.571) * 2.1, 0], { x: .36, z: i * 1.571 }); }
  for (const z of [.3, 1.9]) for (const r of z > 1 ? [1.2, 2.6, 4.2] : [4.2]) put(face, new THREE.TorusGeometry(r, .09, 6, 54), chrome, [0, 0, z]); for (let i = 0; i < 20; i++) { const a = i * .3142; put(face, tube([[Math.cos(a) * 1.1, Math.sin(a) * 1.1, 1.95], [Math.cos(a) * 3, Math.sin(a) * 3, 2.05], [Math.cos(a) * 4.2, Math.sin(a) * 4.2, 1.2], [Math.cos(a) * 4, Math.sin(a) * 4, 0], [Math.cos(a) * 1, Math.sin(a) * 1, -.5]], .035), chrome); }
  moves(wheel); moves(face);
  // A tall lamp stands in the corner behind the desk.
  const tall = group(room, [-52, floor, -33]), warm = stuff("cloth", 0xffdca0, .9, { side: THREE.DoubleSide, emissive: 0xffa94a, emissiveIntensity: .85 }) as THREE.MeshStandardMaterial;
  put(tall, lathe([[0, 0], [5, 0], [4.8, .8], [.6, 1.6], [.5, 42], [0, 42]], 36), chrome);
  const hood = group(tall, [0, 44, 0]); put(hood, new THREE.CylinderGeometry(4.4, 7.4, 9, 44, 1, true), warm); put(hood, tube([[0, 4, 0], [0, -1, 0]], .1), chrome); put(hood, tube([[3, -3, 2], [3, -8, 2]], .06), chrome); moves(hood);
  swings.push({ object: hood, axis: "z", often: .8, rub: 1.3, give: .05, late: .1 });
  const posts = (x: number, y: number, turn: number, name: string, tone: string, rows: Sprite) => put(room, new THREE.PlaneGeometry(12, 16), paper(c => { c.fillStyle = tone; c.fillRect(0, 0, 256, 341); for (let i = 0; i < 60; i++) { c.fillStyle = "#ffffff30"; c.fillRect(Math.floor(random() * 32) * 8, Math.floor(random() * 30) * 8, 8, 8); } c.fillStyle = "#12203f"; c.fillRect(0, 236, 256, 105); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#2f7d5c" : "#46a873"; c.fillRect(i * 16, 228 - i * 5 % 3 * 8, 16, 24); } stamp(c, rows, 128 - rows[0].length * 7.5, 232 - rows.length * 15, 15); c.fillStyle = "#ffe45c"; c.font = "900 40px monospace"; c.textAlign = "center"; c.fillText(name, 128, 302, 240); }, 256, 341), [x, y, back + .42], { z: turn });
  posts(-13.5, 12, .02, "NOBI 2", "#3f6fd0", NOBI.leap);
  return {
    swings, glass,
    /** The lamp glows more, and the fan turns. */
    step(seconds: number, clock: number, more: number, still: boolean) { glass.uniforms.time.value = clock; if (!still) wheel.rotation.z -= seconds * 9; face.rotation.y = Math.sin(clock * .5) * .55; warm.emissiveIntensity = .85 + more; },
  };
}
