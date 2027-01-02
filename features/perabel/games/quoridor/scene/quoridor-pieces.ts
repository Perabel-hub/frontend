import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { coats } from "@/features/perabel/games/quoridor/quoridor-config";
import type { QuoridorLayout } from "@/features/perabel/games/quoridor/scene/quoridor-layout";
import type { Pose } from "@/features/perabel/games/quoridor/scene/quoridor-motion";
import { finishOf, LAMP, type Board } from "@/features/perabel/games/quoridor/scene/quoridor-wood";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** A pawn as it is seen in this picture: where it is, how much light lies on it, how much gold is in that light, and how much of it is there. */
export type PawnLook = Pose & { glow: number; gold: number; there: number };
/** A wall: a light that runs along its top (0 to 1) and how strong it is, the colour of its owner on its brass, a glint at both ends, and how much of it is there. */
export type WallLook = Pose & { run: number; power: number; mark: number; ends: number; there: number; seat: number; /** How high the ground below it lies. */ ground: number };

/** Turned on a lathe: a broad foot, a brass ring, a slim waist, a collar and a round head. Its height is 1. */
function turned(compact: boolean) {
  const line: [number, number][] = [
    [0, 0], [0.27, 0], [0.292, 0.008], [0.3, 0.026], [0.3, 0.062], [0.292, 0.082], [0.272, 0.095], [0.256, 0.103], [0.252, 0.114],
    // The ring of brass
    [0.258, 0.118], [0.266, 0.128], [0.268, 0.14], [0.266, 0.152], [0.258, 0.162],
    [0.236, 0.168], [0.222, 0.182], [0.196, 0.222], [0.164, 0.282], [0.137, 0.352], [0.12, 0.428], [0.112, 0.5], [0.112, 0.552], [0.121, 0.592], [0.14, 0.617],
    [0.163, 0.63], [0.172, 0.644], [0.17, 0.66], [0.153, 0.672], [0.13, 0.68], [0.122, 0.69], [0.126, 0.7],
  ];
  const r = 0.163, middle = 0.838, from = Math.asin(-(middle - 0.706) / r), steps = compact ? 9 : 16;
  for (let i = 1; i <= steps; i++) { const a = from + (Math.PI / 2 - from) * i / steps; line.push([Math.max(0, Math.cos(a) * r), middle + Math.sin(a) * r]); }
  return new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x, y)), compact ? 28 : 56);
}
/** A plank with soft edges, and under it a tongue that is a little thinner and goes into the groove. */
function plank({ long, thin, high, deep }: QuoridorLayout["wall"], compact: boolean) {
  const body = new RoundedBoxGeometry(long, high - deep, thin, compact ? 2 : 4, Math.min(thin * 0.24, 0.034)).translate(0, deep + (high - deep) / 2, 0), tongue = new THREE.BoxGeometry(long - 0.04, deep + 0.04, thin * 0.78).translate(0, (deep + 0.04) / 2, 0);
  const parts = [body, tongue].map((shape) => { const made = shape.index ? shape.toNonIndexed() : shape; made.deleteAttribute("uv"); return made; });
  return mergeGeometries(parts);
}

export function createPieces(stage: Stage, parent: THREE.Object3D, layout: QuoridorLayout, board: Board) {
  const { compact, graphics } = stage, { k, count, total, wall } = layout, simple = compact && !graphics.colorGrade, fine = graphics.textures, tone = new THREE.Color();
  const many = (shape: THREE.BufferGeometry, name: string, n: number, size = 4) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, made); return made; };
  const put = (shape: THREE.BufferGeometry, material: THREE.Material, n: number) => { const mesh = new THREE.InstancedMesh(shape, material, n); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.moves = true; parent.add(mesh); return mesh; };

  const body = turned(simple), coat = many(body, "aCoat", count), state = many(body, "aState", count, 3);
  const lacquer = finishOf(madeOf(new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: fine ? 0.75 : 0.3, clearcoatRoughness: 0.16 }), "plain", { depth: 0 }), "pawn", {
    uniforms: board.shared, given: "attribute vec4 aCoat; attribute vec3 aState; varying vec4 vCoat; varying vec3 vState;", corner: "vCoat = aCoat; vState = aState;", pars: "uniform sampler2D walnut; float brass_, high_;",
    colour: /* glsl */ `
      
      float seat = floor(vCoat.a + 0.5), r = length(vAt.xz), y = vAt.y; vec4 timber = texture2D(walnut, vec2(y * 0.09 + seat * 0.23, atan(vAt.z, vAt.x) * 0.045 + 0.4)); high_ = timber.a;
      // A thin coat of colour over wood: the grain still shows through it.
      float shade = dot(timber.rgb, vec3(0.4, 0.5, 0.1)) * 7.0; vec3 c = vCoat.rgb * mix(0.72, 1.16, clamp(shade, 0.0, 1.0)); c = mix(c, timber.rgb * 1.3, 0.2);
      float w = fwidth(y) + 1e-4; brass_ = smoothstep(0.113 - w, 0.113 + w, y) * (1.0 - smoothstep(0.163 - w, 0.163 + w, y));
      // Whoever cannot tell the colours apart counts the fine rings on the foot, or looks at the sign on the head.
      for (int i = 0; i < 4; i++) if (float(i) <= seat) brass_ = max(brass_, 1.0 - smoothstep(0.005, 0.005 + w, abs(y - 0.196 - float(i) * 0.027)));
      if (y > 0.93) {
        vec2 p = vAt.xz; float e = fwidth(r) + 1e-4, d = seat < 0.5 ? abs(r - 0.052) - 0.011 : seat < 1.5 ? min(max(abs(p.x), abs(p.y) - 0.052), max(abs(p.y), abs(p.x) - 0.052)) - 0.0 : seat < 2.5 ? abs(max(abs(p.x) + abs(p.y), 0.0) - 0.062) * 0.7071 - 0.009 : max(abs(abs(p.x) - 0.026), abs(p.y) - 0.047);
        if (seat > 0.5 && (seat < 1.5 || seat > 2.5)) d -= 0.011; brass_ = max(brass_, 1.0 - smoothstep(-e * 0.5, e * 0.8, d));
      }
      c *= mix(0.42, 1.0, smoothstep(-0.02, 0.1, y)) * (1.0 - 0.34 * exp(-abs(y - 0.69) * 26.0)) * (1.0 - 0.22 * exp(-abs(y - 0.172) * 40.0));
      diffuseColor.rgb = mix(c, vec3(0.62, 0.395, 0.13), brass_) * ${LAMP};`,
    rough: "roughnessFactor = mix(0.34 + 0.1 * (0.5 - high_), 0.24, brass_);", metal: "metalnessFactor = brass_ * 0.86;",
    light: /* glsl */ `
      float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.4); vec3 glow_ = mix(vCoat.rgb * 1.5, vec3(1.0, 0.74, 0.36), vState.y);
      totalEmissiveRadiance += glow_ * vState.x * (0.12 + 0.95 * rim) + vec3(1.0, 0.74, 0.36) * brass_ * vState.x * 0.5;`,
    glow: "gl_FragColor.a += min(0.4, vState.x * (0.1 + 0.4 * brass_));",
  });
  const pawns = put(body, lacquer, count);
  for (let i = 0; i < count; i++) { tone.set(coats[i % coats.length]); coat.setXYZW(i, tone.r, tone.g, tone.b, i % 4); }

  const plankShape = plank(wall, simple), kind = many(plankShape, "aKind", Math.max(1, total)), light = many(plankShape, "aLight", Math.max(1, total));
  const size = { value: new THREE.Vector3(wall.long / 2, wall.high, wall.thin / 2) };
  const pars = "uniform sampler2D walnut; uniform vec3 size; uniform vec3 coats[4]; float brass_, high_; vec2 uv_;";
  const shared = { ...board.shared, size, coats: { value: Array.from({ length: 4 }, (_, i) => new THREE.Color(coats[i])) } };
  /** A line of brass let into the top, with a small pin at both ends. */
  const inlay = "float e = fwidth(vAt.z) + 1e-4, far_ = size.x - abs(vAt.x); brass_ = vUp.y > 0.8 && vAt.y > size.y - 0.05 ? (1.0 - smoothstep(size.z * 0.17, size.z * 0.17 + e, abs(vAt.z))) * smoothstep(0.10, 0.10 + e, far_) : 0.0; brass_ = max(brass_, vUp.y > 0.8 ? 1.0 - smoothstep(size.z * 0.3, size.z * 0.3 + e, length(vec2(far_ - 0.062, vAt.z))) : 0.0);";
  const timber = finishOf(madeOf(new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: fine ? 0.3 : 0, clearcoatRoughness: 0.3 }), "plain", { depth: 0 }), "wall", {
    uniforms: shared, given: "attribute vec4 aKind, aLight; varying vec4 vKind, vLight;", corner: "vKind = aKind; vLight = aLight;", pars,
    colour: /* glsl */ `
      
      uv_ = grainUv(vAt, vUp, vec2(vKind.x * 3.7, vKind.x * 1.9)); vec4 timber = wood(walnut, uv_); high_ = timber.a;
      // Top, sides and sawn ends each show another grain of the same plank.
      vec3 c = timber.rgb * (1.28 + 0.16 * (vKind.x - 0.5)); if (abs(vUp.x) > 0.7) c *= 0.72; else if (vUp.y < 0.5) c *= 0.84;
      float bevel = smoothstep(0.985, 0.7, vUp.y) * smoothstep(0.15, 0.55, vUp.y); c *= 1.0 + 0.5 * bevel;
      c *= mix(0.34, 1.0, smoothstep(0.1, 0.32, vAt.y)); ${inlay}
      vec3 metal = mix(vec3(0.62, 0.395, 0.13), coats[int(vKind.y + 0.5)] * 1.1, 0.0);
      diffuseColor.rgb = mix(c, metal, brass_) * ${LAMP};`,
    rough: "roughnessFactor = mix(clamp(0.46 - 0.3 * (high_ - 0.42), 0.25, 0.9), 0.24, brass_);", metal: "metalnessFactor = brass_ * 0.86;",
    bend: "vec2 s = slope(walnut, uv_, high_) * 1.2 * (1.0 - brass_); normal = normalize(normal - vEx * s.x - (abs(vUp.y) > 0.5 ? vEz : vEy) * s.y);",
    light: /* glsl */ `
      float top = smoothstep(0.3, 0.9, vUp.y), x = vAt.x / size.x * 0.5 + 0.5, off = x - vLight.x, run = exp(-off * off * 30.0) * vLight.y, ends = exp(-(size.x - abs(vAt.x)) * 7.0) * vLight.w; vec3 tone_ = coats[int(vKind.y + 0.5)];
      totalEmissiveRadiance += mix(tone_ * 1.5, vec3(1.0, 0.78, 0.42), 0.35) * (top * 0.5 + brass_ * 1.6 + 0.1) * run + tone_ * brass_ * vLight.z * 1.15 + vec3(1.0, 0.76, 0.4) * (top * 0.35 + brass_ * 1.1 + 0.06) * ends;`,
    glow: "gl_FragColor.a += min(0.4, brass_ * (vLight.y * 0.4 + vLight.z * 0.16 + vLight.w * 0.3));",
  });
  const walls = put(plankShape, timber, Math.max(1, total)); walls.count = total;

  // The wall that is only thought of: pale wood one can look through, with a fine line of light along its edges
  const thought = { alpha: { value: 0 }, wrong: { value: 0 } };
  const clear = finishOf(madeOf(new THREE.MeshStandardMaterial({ roughness: 0.5, transparent: true, opacity: 0.98 }), "plain", { depth: 0 }), "ghost", {
    uniforms: { ...shared, ...thought }, pars: `${pars} uniform float alpha, wrong;`,
    colour: /* glsl */ `
      uv_ = grainUv(vAt, vUp, vec2(0.3)); vec4 timber = wood(walnut, uv_); high_ = timber.a; ${inlay}
      float grey = dot(timber.rgb, vec3(0.3, 0.6, 0.1)); vec3 c = mix(vec3(0.56, 0.36, 0.16) * (0.6 + 2.2 * grey), vec3(0.42, 0.12, 0.05) * (0.7 + 2.2 * grey), wrong);
      float edge = smoothstep(0.985, 0.75, max(abs(vUp.x), max(abs(vUp.y), abs(vUp.z))));
      diffuseColor.rgb = c; diffuseColor.a = alpha * mix(0.56, 0.92, max(edge, brass_ * 0.8));`,
    light: "float edge = smoothstep(0.985, 0.75, max(abs(vUp.x), max(abs(vUp.y), abs(vUp.z)))); totalEmissiveRadiance += mix(vec3(1.0, 0.82, 0.5), vec3(0.75, 0.2, 0.08), wrong) * (edge * 0.34 + brass_ * 0.4 + 0.03);",
  });
  const ghost = new THREE.Mesh(plankShape, clear); ghost.visible = false; ghost.frustumCulled = false; ghost.renderOrder = 4; ghost.userData.moves = true; parent.add(ghost);
  stage.own([lacquer, timber, clear]);

  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), lean = new THREE.Euler(0, 0, 0, "XZY"), where = new THREE.Vector3(), large = new THREE.Vector3();
  const set = ({ x, y, z, leanX, leanZ, yaw, scale }: Pose, unit = 1) => matrix.compose(where.set(x, y, z), turn.setFromEuler(lean.set(leanX, yaw, leanZ)), large.setScalar(scale * unit));
  /** What is not there yet has no size, so that it throws no shadow either. It grows a little as it comes. */
  const arriving = (there: number) => (there < 0.02 ? 0 : 0.7 + 0.3 * there);
  return {
    /** How tall a pawn is, and how wide its foot. */
    high: 1.24 * k, foot: 0.37 * k,
    lay(all: readonly PawnLook[], planks: readonly WallLook[]) {
      all.forEach((pawn, i) => { pawns.setMatrixAt(i, set(pawn, 1.24 * k * arriving(pawn.there))); state.setXYZ(i, pawn.glow, pawn.gold, pawn.there); });
      planks.forEach((one, i) => { walls.setMatrixAt(i, set(one, arriving(one.there))); kind.setXYZW(i, (Math.sin(i * 78.233) * 43758.5453 % 1 + 1) % 1, one.seat % 4, 0, one.there); light.setXYZW(i, one.run, one.power, one.mark, one.ends); });
      pawns.instanceMatrix.needsUpdate = walls.instanceMatrix.needsUpdate = state.needsUpdate = kind.needsUpdate = light.needsUpdate = true;
    },
    think(pose: Pose | null, alpha = 0, wrong = 0) {
      ghost.visible = !!pose && alpha > 0.01;
      if (!pose) return;
      ghost.position.set(pose.x, pose.y, pose.z); ghost.rotation.set(0, pose.yaw, 0); thought.alpha.value = alpha; thought.wrong.value = wrong;
    },
    dispose() { pawns.dispose(); walls.dispose(); },
  };
}
export type Pieces = ReturnType<typeof createPieces>;
