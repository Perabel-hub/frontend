import type * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";

/** Whatever grows on the beach bends in the wind, more the higher it stands over `foot`. A trunk and its leaves move as one, and the leaves flutter as well: no two of them have quite the same green, and their tips are dry. */
export const breezy = <M extends THREE.Material>(material: M, time: { value: number }, foot: number, leafy: boolean, gale: { value: number } = { value: 0 }) => patched(material, `breeze ${leafy}`, {
  uniforms: { time, gale }, vertexHead: "uniform float time, gale;",
  move: `{ vec3 w = (modelMatrix * vec4(transformed, 1.0)).xyz; float high = clamp((w.y - (${foot.toFixed(1)})) / 34.0, 0.0, 2.0), gust = 0.55 + 0.45 * sin(time * 0.43 + w.x * 0.013) + gale * (0.8 + 0.35 * sin(time * 7.0 + w.x * 0.2 + w.y * 0.15)); high *= high; transformed.z += gale * 1.5 * high;
    transformed.x += (sin(time * 0.95 + w.x * 0.035) * 0.42 + 0.3) * high * gust; transformed.z += sin(time * 0.8 + w.x * 0.03 + 1.0) * 0.26 * high * gust;
    ${leafy ? "float flutter = min(1.0, high * 2.0); transformed.y += (sin(time * 2.3 + w.x * 0.55 + w.z * 0.4) * 0.2 + sin(time * 5.1 + w.x * 1.7 - w.z * 1.3) * 0.06) * flutter * gust;" : ""} }`,
  head: noise,
  color: leafy ? "{ float broad = noise3(vPlace * 0.16), own = noise3(vPlace * vec3(1.9, 0.7, 1.9)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))) * vec3(1.15, 1.05, 0.5), 0.34 + 0.3 * broad); diffuseColor.rgb *= 0.62 + 0.75 * own; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.34, 0.12), smoothstep(0.72, 0.9, own * 0.6 + broad * 0.5) * 0.7); }" : "diffuseColor.rgb *= 0.78 + 0.44 * noise3(vPlace * vec3(1.2, 0.35, 1.2));",
});
/** Straw that has lain in the sun for some summers: single stalks, grey and golden, with shade between the bundles */
export const thatched = <M extends THREE.Material>(material: M) => patched(material, "thatch", {
  head: noise,
  color: "{ float stalks = noise3(vPlace * vec3(7.0, 0.55, 7.0)), thick = noise3(vPlace * vec3(1.6, 0.3, 1.6) + 4.0), old = noise3(vPlace * 0.3); diffuseColor.rgb = mix(vec3(0.34, 0.22, 0.10), vec3(0.74, 0.58, 0.34), stalks * 0.75 + thick * 0.3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.41, 0.34) * (0.6 + 0.7 * stalks), smoothstep(0.35, 0.75, old) * 0.55); diffuseColor.rgb *= 0.55 + 0.55 * smoothstep(0.2, 0.6, thick); }",
});
