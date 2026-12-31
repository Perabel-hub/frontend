import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { BLOCK_COLORS, RISING } from "@/features/perabel/solo/blocks/block-engine";
import { madeOf, type Kind, type Surface } from "@/features/perabel/games/table/stage/effects/materials";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { cellFace, inlay, tile } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";

/** How a cell is turned, and how tall it is drawn while it keeps its volume. */
export type Pose = { turn: number; tall: number };
/** Draws all cells of the game. They are laid out anew for every picture. */
export type Bricks = {
  begin(): void;
  /** `corners` says how far a soft cell is pulled at its corners, as `createWobble` gives them. */
  place(kind: number, x: number, y: number, z: number, scale: number, corners?: readonly number[], pose?: Pose): void;
  end(): void;
};
const matrix = new THREE.Matrix4();
const turned = new THREE.Matrix4();
function at(x: number, y: number, z: number, scale: number, pose?: Pose) {
  if (!pose) return matrix.makeScale(scale, scale, scale).setPosition(x, y, z);
  const wide = scale / Math.sqrt(pose.tall);
  return matrix.makeRotationZ(pose.turn).multiply(turned.makeScale(wide, scale * pose.tall, wide)).setPosition(x, y, z);
}

type Look = Exclude<Skin["blocks"], "jelly" | "mallow">;
/** What the blocks of the other places are made of. `stone` is the colour of rows that rise from below. */
const looks: { [look in Look]?: { round: number; stone: number; kind: Kind; surface?: Omit<Surface, "kind">; finish: THREE.MeshPhysicalMaterialParameters } } = {
  crystal: { round: .07, stone: 0x8fa3c4, kind: "glaze", surface: { fine: 2 }, finish: { roughness: .14, metalness: .25, clearcoat: 1, clearcoatRoughness: .05, emissiveIntensity: .85, iridescence: .6, iridescenceIOR: 1.6 } },
  pixel: { round: .035, stone: 0x8b9072, kind: "plain", surface: { depth: .3 }, finish: { roughness: .7, emissiveIntensity: .5 } },
  pearl: { round: .3, stone: 0x9fb6b4, kind: "shell", surface: { fine: 2 }, finish: { roughness: .16, clearcoat: 1, clearcoatRoughness: .08, iridescence: 1, iridescenceIOR: 1.5, emissiveIntensity: .4 } },
  ice: { round: .13, stone: 0xb9cad6, kind: "glaze", surface: { fine: 1.6, depth: 2 }, finish: { roughness: .1, clearcoat: 1, clearcoatRoughness: .04, emissiveIntensity: .42, sheen: .4 } },
};

/** Light that gathers in the bevel and at the sides, as in something poured, with a faint play of colours that changes with the view. */
const edged = (light: number, play: number): THREE.Material["onBeforeCompile"] => shader => {
  shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 inCell;").replace("#include <begin_vertex>", "#include <begin_vertex>\ninCell = position;");
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 inCell;").replace("#include <emissivemap_fragment>", /* glsl */ `#include <emissivemap_fragment>
    {
      vec2 off = abs(inCell.xy); float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0), border = smoothstep(0.4, 0.485, max(off.x, off.y)) * step(0.3, inCell.z);
      vec3 sheen = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + dot(normal, vec3(0.9, 0.7, 0.4)) * 1.4 + (inCell.x - inCell.y) * 0.5 + rim));
      totalEmissiveRadiance += diffuse * (rim * 0.9 + border * 0.55) * ${light.toFixed(2)} + sheen * (0.25 + rim) * ${play.toFixed(3)};
      // A little depth: the middle of the front lies in its own shade below, and is lit from above.
      totalEmissiveRadiance *= 0.86 + 0.3 * smoothstep(-0.5, 0.5, inCell.y);
    }`);
};
const GLOW: Record<Look, [light: number, play: number]> = { plastic: [.75, .035], lacquer: [.35, .02], crystal: [1, .11], pixel: [.3, 0], pearl: [.45, .12], ice: [.6, .06] };

/** Hard blocks with a bevel: plastic with light inside, as on the machine, or wood under coloured lacquer with a golden line. */
export function createHard(face: THREE.Object3D, most: number, look: Look): Bricks {
  const lacquer = look === "lacquer", special = looks[look];
  const cube = new RoundedBoxGeometry(.97, .97, .97, special?.round ? 5 : 3, special?.round ?? .09), skins = special ? [cellFace(look, false), cellFace(look, true)] : lacquer ? [inlay(false), inlay(true)] : [tile(false), tile(true)];
  const kinds = BLOCK_COLORS.map((color, i) => {
    const metal = i + 1 === RISING;
    const tone = metal ? special?.stone : color;
    const made = special ? madeOf(new THREE.MeshPhysicalMaterial({ color: tone, map: skins[Number(metal)], emissive: tone, emissiveMap: skins[Number(metal)], ...special.finish }), special.kind, { ...special.surface, ...(metal ? {} : { scatter: Number(color.replace("#", "0x")) }) }) : lacquer ? madeOf(new THREE.MeshPhysicalMaterial({
      color: metal ? 0x6f665f : color, map: skins[Number(metal)], roughness: .36, clearcoat: metal ? .2 : 1, clearcoatRoughness: .08,
      emissive: metal ? 0x6f665f : color, emissiveMap: skins[Number(metal)], emissiveIntensity: .2,
    }), "wood", { fine: 2.4, depth: 1.1, upright: i % 2 > 0 }) : madeOf(new THREE.MeshPhysicalMaterial({
      color: metal ? 0xa9bbe6 : color, map: skins[Number(metal)], roughness: .3, metalness: metal ? .35 : 0, clearcoat: metal ? .2 : .8, clearcoatRoughness: .15,
      emissive: metal ? 0x7f93c8 : color, emissiveMap: skins[Number(metal)], emissiveIntensity: metal ? .42 : .8,
    }), metal ? "metal" : "glaze", metal ? {} : { fine: 3, scatter: Number(color.replace("#", "0x")) });
    if (!metal) { made.userData.first = made.onBeforeCompile = edged(...GLOW[look]); made.customProgramCacheKey = () => `edge ${look}`; }
    const mesh = new THREE.InstancedMesh(cube, made, most);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    face.add(mesh);
    return mesh;
  });
  return {
    begin() { for (const mesh of kinds) mesh.count = 0; },
    place(kind, x, y, z, scale, _, pose) { const mesh = kinds[kind - 1]; mesh.setMatrixAt(mesh.count++, at(x, y, z, scale, pose)); },
    end() { for (const mesh of kinds) { mesh.instanceMatrix.needsUpdate = true; mesh.visible = mesh.count > 0; } },
  };
}

const PULLS = "#include <common>\nattribute vec4 pullTop, pullBottom; varying vec3 inside;", PULL = /* glsl */ `
        vec3 transformed = position; inside = position;
        vec2 part = position.xy + 0.5;
        vec2 pull = mix(mix(pullBottom.xy, pullBottom.zw, part.x), mix(pullTop.xy, pullTop.zw, part.x), part.y);
        transformed.xy += pull;
        // What is pressed flat swells towards the player, so that it keeps its volume.
        float grown = (pullTop.z + pullBottom.z - pullTop.x - pullBottom.x + pullTop.y + pullTop.w - pullBottom.y - pullBottom.w) * 0.5;
        transformed.z *= 1.0 - clamp(grown, -0.5, 0.5) * 0.8;`;

/** Soft and clear jelly with light inside. Its corners can be pulled about. `clear` is how much it covers in the middle. */
export function createJelly(face: THREE.Object3D, most: number, clear: number): Bricks {
  const cube = new RoundedBoxGeometry(.98, .98, .98, 6, .24);
  const jelly = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .12, clearcoat: 1, clearcoatRoughness: .06, transparent: true, opacity: .9 });
  jelly.userData.own = true;
  jelly.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", PULLS).replace("#include <begin_vertex>", PULL);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 inside;\nfloat bubble(vec2 p, vec2 at, float r) { float far = length(p - at) / r; return smoothstep(1.0, 0.8, far) * (0.35 + 0.65 * smoothstep(0.35, 0.95, far)); }")
      .replace("#include <emissivemap_fragment>", /* glsl */ `#include <emissivemap_fragment>
        float seen = abs(dot(normal, normalize(vViewPosition))), rim = pow(1.0 - seen, 1.6);
        // Light enters at the top left and gathers at the bottom right.
        float gathered = smoothstep(-0.35, 0.75, dot(inside.xy, vec2(0.75, -1.0)));
        totalEmissiveRadiance += diffuseColor.rgb * (0.1 + 0.46 * gathered) + mix(diffuseColor.rgb, vec3(1.0), 0.45) * rim * 0.42;
        float air = bubble(inside.xy, vec2(0.17, 0.05), 0.055) + bubble(inside.xy, vec2(-0.1, -0.2), 0.04) + bubble(inside.xy, vec2(0.05, 0.22), 0.03);
        totalEmissiveRadiance += vec3(0.5) * air;
        // The sky as a soft window on the wet skin
        vec2 pane = (inside.xy - vec2(-0.12, 0.27)) / vec2(0.24, 0.085);
        totalEmissiveRadiance += vec3(0.62) * smoothstep(1.0, 0.45, dot(pane, pane)) * step(0.3, inside.z);
        diffuseColor.a = mix(${clear.toFixed(2)}, 1.0, max(rim, gathered * 0.6));`);
  };
  return createSoft(face, most, cube, jelly, BLOCK_COLORS.map((color, i) => new THREE.Color(i + 1 === RISING ? 0x9fc0d8 : color)));
}

/** Marshmallows: thick cushions with powder on them, into which light sinks. They give way like jelly. */
export function createMallow(face: THREE.Object3D, most: number): Bricks {
  const cube = new RoundedBoxGeometry(1, 1, 1, 8, .37), milk = new THREE.Color(0xfff6ec);
  const soft = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .92, sheen: 1, sheenRoughness: .55, sheenColor: 0xfff3e4 });
  soft.userData.own = true;
  soft.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", PULLS).replace("#include <begin_vertex>", PULL);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 inside;\n${noise}`)
      .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
        // Small hollows, as in something that was beaten full of air
        { vec3 q = inside * 7.0; float e = 0.35, n = noise3(q); normal = normalize(normal - 0.11 * vec3(noise3(q + vec3(e, 0.0, 0.0)) - n, noise3(q + vec3(0.0, e, 0.0)) - n, 0.0) / e); }`)
      .replace("#include <emissivemap_fragment>", /* glsl */ `#include <emissivemap_fragment>
        float seen = abs(dot(normal, normalize(vViewPosition))), rim = pow(1.0 - seen, 1.5);
        // Light comes through at the edges, and powder lies on top.
        totalEmissiveRadiance += diffuseColor.rgb * (0.13 + 0.3 * rim) + vec3(0.09) * smoothstep(0.1, 0.5, inside.y) * (0.5 + noise3(inside * 24.0));`);
  };
  return createSoft(face, most, cube, soft, BLOCK_COLORS.map((color, i) => i + 1 === RISING ? new THREE.Color(0xb48a68) : new THREE.Color(color).lerp(milk, .3)));
}

/** Cells whose corners can be pulled about, each in the colour of its block. */
function createSoft(face: THREE.Object3D, most: number, cube: THREE.BufferGeometry, material: THREE.Material, tones: THREE.Color[]): Bricks {
  const top = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), bottom = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
  cube.setAttribute("pullTop", top);
  cube.setAttribute("pullBottom", bottom);
  const mesh = new THREE.InstancedMesh(cube, material, most);
  mesh.setColorAt(0, tones[0]);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  face.add(mesh);
  const none = [0, 0, 0, 0, 0, 0, 0, 0];
  return {
    begin() { mesh.count = 0; },
    place(kind, x, y, z, scale, corners = none, pose) {
      const i = mesh.count++;
      mesh.setMatrixAt(i, at(x, y, z, scale, pose));
      mesh.setColorAt(i, tones[kind - 1]);
      top.setXYZW(i, corners[0], corners[1], corners[2], corners[3]);
      bottom.setXYZW(i, corners[4], corners[5], corners[6], corners[7]);
    },
    end() {
      mesh.instanceMatrix.needsUpdate = top.needsUpdate = bottom.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.visible = mesh.count > 0;
    },
  };
}
