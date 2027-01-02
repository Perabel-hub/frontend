import { createDragon } from "@/features/perabel/games/mahjong/effects/engine/beasts";
import { between, burst, clamp, cues, dust, flash, goldLeaf, mix, out, part, smoky, smooth, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { createName, NAME_AT, PEAK, rail, SHOW, stream, veil, type Yakuman } from "@/features/perabel/games/mahjong/effects/yakuman/common";

/** Ice, wind and fire: three dragons come from three sides, twine together and meet in one white flash. */
const SKINS = [
  { skin: "#b9c9d6", horn: "#f6fbff", hair: "#e8f3ff", eyes: "#7fe4ff", rim: "#9fdcff", key: "#e8f6ff", air: "#0e1c2c" },
  { skin: "#0f7a44", horn: "#e9d48a", hair: "#9be07a", eyes: "#ffe14a", rim: "#5dffb0", key: "#e9ffe2", air: "#04180f" },
  { skin: "#b81c10", horn: "#ffc65a", hair: "#ff7a24", eyes: "#ffd23a", rim: "#ff6a2a", key: "#ffe6c0", air: "#1e0604" },
];
const TONES = [["#dff6ff", "#5fb8ff"], ["#b8ffb0", "#1f9a54"], ["#ffc04a", "#ff2a08"]];
export const daisangen: Yakuman = { models: ["dragon", "claw"], make(cine, { label }, shapes) {
  const sky = cine.backdrop(/* glsl */ `vec4 paint(vec2 p) {
    float r = length(p), w = atan(p.y, p.x) + 2.2 * exp(-r * 1.1) + t * 0.5, s = w / 6.2832 + 0.25, cloud = folded(vec2(cos(w), sin(w)) * (0.8 + r * 1.3) + vec2(0.0, r * 1.5 - t * 0.3), t * 0.12);
    float ice = pow(0.5 + 0.5 * cos((s - 0.55) * 6.2832), 2.2), leaf = pow(0.5 + 0.5 * cos((s - 0.9) * 6.2832), 2.2), fire = pow(0.5 + 0.5 * cos((s - 0.22) * 6.2832), 2.2);
    vec3 tone = vec3(0.16, 0.36, 0.62) * ice + vec3(0.03, 0.36, 0.16) * leaf + vec3(0.66, 0.11, 0.02) * fire, c = tone * (0.04 + 1.0 * pow(cloud, 3.4)) + tone * tone * pow(cloud, 8.0) * 14.0;
    float eye = exp(-r * (4.6 - 1.6 * a.y)); c += vec3(1.0, 0.86, 0.62) * eye * a.x; c *= mix(1.0, 0.45, smoothstep(0.5, 1.9, r));
    return vec4(c, a.z); }`);
  const far = Math.max(7.5, cine.wide + 3), dragons = SKINS.map((skin) => cine.keep(createDragon(cine.scene, { dragon: shapes.dragon!, claw: shapes.claw! }, skin, { thick: 0.27, long: 9 })));
  const ways = SKINS.map((_, n) => { const base = [Math.PI, -0.35, Math.PI / 2 + 0.25][n], flat = Math.min(1, cine.wide / 3.6); return rail((s, to) => { const a = base + s * 1.75 + (s > 0 ? 0 : s * 0.2), r = s < 0 ? 2.7 - s * 3.4 : 2.7 + 0.45 * Math.sin(s * 1.3 + n); to.set(Math.cos(a) * r * 1.5 * (r > 4 ? 1 : flat), Math.sin(a) * r * 0.86, -1.9 + 2.1 * Math.sin(a * 2 + n * 2.1)); }, -far / 2.4, 5.2, 420); });
  const name = createName(cine, "大三元", label, "gold", { leaf: 140 }), send = stream(cine), mouth = v3(), ahead = v3();
  const run = cues([
    [NAME_AT, () => { cine.hit(0.3); burst(cine, v3(0, 0.4, -0.5), 500, [2, 15], (one, i) => { dust(one, TONES[i % 3][0], TONES[i % 3][1], 0.07); one.stretch = 0.045; one.sprite = "streak"; one.life = between(0.5, 1.5); }, { flat: 0.3 }); }],
    ...SKINS.map((_, n): [number, () => void] => [PEAK + n * 0.14, () => { dragons[n].mouth(mouth); ahead.copy(dragons[n].spot(0).ahead); cine.sparks.emit(cine.much(260), (one, i) => { const pace = between(3, 10); one.sprite = n === 0 ? (i % 3 ? "crystal" : "mist") : n === 1 ? (i % 3 ? "leaf" : "mist") : i % 2 ? "ember" : "puff"; one.x = mouth.x; one.y = mouth.y; one.z = mouth.z; one.vx = ahead.x * pace + between(-1.6, 1.6); one.vy = ahead.y * pace + between(-1.6, 1.6); one.vz = ahead.z * pace + between(-1, 1); one.wait = between(0, 0.45); one.life = between(0.5, 1.3); one.size = between(0.05, 0.16); one.end = one.sprite === "mist" || one.sprite === "puff" ? between(0.6, 1.1) : 0.02; one.color.set(TONES[n][0]); one.fade.set(TONES[n][1]); one.power = n === 1 ? 1 : 2.4; one.alpha = one.sprite === "mist" || one.sprite === "puff" ? 0.2 : 1; one.drag = 1.4; one.spin = between(-6, 6); one.tumble = n === 1 ? 6 : 0; one.air = 0.2; }); }]),
  ]);
  return { length: SHOW, draw(t) {
    run(t); sky.set(t); const clash = flash(t, NAME_AT, 0.34), near = smooth(part(t, 0.2, NAME_AT));
    sky.uniforms.a.value.set(0.35 * near + clash * 5 + 0.2 * Number(t > NAME_AT), near + clash, veil(t), 0);
    dragons.forEach((dragon, n) => {
      const late = n * 0.13, whole = ways[n].length, lead = mix(0.27, 0.64, out(part(t, 0.05 + late * 0.7, NAME_AT), 1.5)) * whole + part(t, NAME_AT, SHOW) * whole * 0.34, long = 8.6;
      dragon.update((u, to) => ways[n].at(lead - u * long, to), t, { bank: 0.3 * Math.sin(t * 2 + n) }); dragon.uniforms.glow.value = 0.7 + clash * 2; dragon.uniforms.flash.value = clash * 1.2; dragon.uniforms.fog.value = 0.55 * (1 - part(t, 0, 0.6)); dragon.uniforms.shown.value = 1 - smooth(part(t, 3.35, 3.85)); dragon.uniforms.heat.value = n === 2 ? 1 : 0.2;

      send(`trail${n}`, t, 190, (one, i) => { const spot = dragon.spot(between(0, 0.9)); one.x = spot.at.x; one.y = spot.at.y; one.z = spot.at.z; one.vx = between(-0.6, 0.6); one.vy = between(-0.3, 0.9) + (n === 2 ? 0.7 : 0); one.vz = between(-0.5, 0.5);
        if (i % 7 === 0) { smoky(one, 0.5, n === 0 ? "#9cc4e0" : n === 1 ? "#2f7a50" : "#40130a", 0.2); return; }
        dust(one, TONES[n][0], TONES[n][1], 0.045); if (n === 1 && i % 2) { one.sprite = "leaf"; one.size = between(0.06, 0.15); one.end = one.size; one.power = 0.9; one.tumble = between(3, 8); one.gravity = 0.4; one.life = 1.6; } if (n === 0 && i % 3 === 0) { one.sprite = "crystal"; one.size = between(0.04, 0.1); one.spin = between(-2, 2); } if (n === 2) { one.gravity = -1.2; one.sprite = i % 2 ? "ember" : "mote"; } });
    });
    if (clash > 0.02) { cine.blaze(clash * clash * 0.9, "#fff4dc"); cine.rays(clash * 1.3, v3(0, 0.3, 0)); cine.pull(v3(0, 0.3, 0), 5, -0.25 * clash); } else cine.pull(v3(0, 0.3, 0), 5, 0.14 * smooth(part(t, 1, NAME_AT)));
    send("leaf", t, t > NAME_AT ? 60 : 0, (one, i) => { goldLeaf(one, i, 0.07); one.x = between(-cine.wide, cine.wide); one.y = cine.high + 0.2; one.z = between(-1, 1.5); one.vy = between(-1.6, -0.4); });
    name(t); cine.bloom(0.55 + clamp(clash)); cine.vignette(0.6);
  } };
} };
