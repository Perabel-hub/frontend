import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";
import { windShader, type Wind } from "@/features/perabel/solo/blocks/arcade/outdoors/wind";

export type Weather = {
  sun: THREE.Vector3; sunTone: THREE.ColorRepresentation; sunPower: number;
  /** Light of the sky from above, and light thrown back by the ground. */
  above: number; below: number; fill: number;
  /** The colour of the air far away, from where on it is seen, how thick it is, and how high mist reaches over `floor`. */
  /** How far a shadow softens on its way, for each unit */ soft?: number;
  haze: number; from: number; rate: number; floor: number; mist: number;
};
export type Look = {
  color?: number; side?: THREE.Side; map?: THREE.Texture; alphaTest?: number;
  /** Pieces carry a colour each. */ tinted?: boolean;
  vertexHead?: string; /** Moves `transformed`. */ move?: string; head?: string;
  /** Works out `tone`, and may set `bumps` (a height), `rough`, `wet`, `through` (light that comes through from behind), `ao`, `glow` (light of its own) and `n`. `p` is the place in the world. */
  look?: string;
  uniforms?: Record<string, THREE.IUniform>;
  /** Throws no shadow into the picture of the sun. */ clear?: boolean;
  /** Pieces of a batch tell it how they have grown: `vGrain` is the length along the grain, the place across it, and a number of their own. */ grained?: boolean;
};

/** The light outside, for shaders: what reaches a spot of the sun, and the sky in any direction. */
const lightHead = (soft: number) => /* glsl */ `
uniform vec3 sunWay, sunTone, skyAbove, skyBelow, hazeTone; uniform vec4 hazeOf; uniform sampler2D sunMap; uniform vec4 sunU, sunV; uniform float sunOn, flare, night;
/** The sun as it comes past everything that stood in its way when its picture was made. Shadows are sharp where they begin and soften with the way. */
float sunAt(vec3 p, int taps) {
  if (sunOn < 0.5) return 1.0;
  vec2 at = vec2(dot(p, sunU.xyz), dot(p, sunV.xyz)), edge = vec2(sunU.w, sunV.w); at = (at + edge) / (2.0 * edge);
  if (at != clamp(at, 0.002, 0.998)) return 1.0;
  float s = dot(p, sunWay) + 0.6, gap = max(0.0, texture2D(sunMap, at).r - s), turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, lit = 0.0;
  // What is far away moves the light more when it bends.
  at += vec2(sin(time * 1.1 + p.x * 0.06) * 0.35 * windAt(p.xz), 0.0) * min(1.0, gap * 0.012) / edge;
  float wide = 0.12 + min(gap, 160.0) * ${soft.toFixed(4)};
  for (int i = 0; i < 12; i++) { if (i >= taps) break; float a = float(i) * 2.39996 + turn, r = sqrt((float(i) + 0.5) / float(taps)) * wide; lit += step(texture2D(sunMap, at + vec2(cos(a), sin(a)) * r / (2.0 * edge)).r, s); }
  return lit / float(taps);
}
vec3 skyOf(vec3 w) { float up = max(w.y, 0.0), near = max(dot(w, sunWay), 0.0); return mix(hazeTone, skyAbove, 1.0 - exp(-up * 3.4)) + sunTone * (pow(near, 8.0) * 0.10 + pow(near, 160.0) * 0.9); }
/** Air between makes what is far away pale; mist lies low, and glows towards the sun. */
vec3 hazed(vec3 color, vec3 p) {
  vec3 way = p - cameraPosition; float far = length(way), low = exp(-max(0.0, p.y - hazeOf.z) / hazeOf.w), thick = 1.0 - exp(-max(0.0, far - hazeOf.x) * hazeOf.y * (0.85 + 1.3 * low)), near = max(dot(way / far, sunWay), 0.0);
  return mix(color, hazeTone + sunTone * (pow(near, 6.0) * 0.10 + pow(near, 48.0) * 0.12), thick);
}`;

/** Finishes for what lies outside. They do without the lamps of the room: the sun, the sky and the ground are worked out once for each point, and so a whole garden costs less than the furniture. */
export function createOutdoors(detailed: boolean, wind: Wind, weather: Weather) {
  const { sun, above, below, fill } = weather, lightCode = lightHead(weather.soft ?? .011), across = new THREE.Vector3(0, 1, 0).cross(sun).normalize(), upright = sun.clone().cross(across).normalize();
  const uniforms: Record<string, THREE.IUniform> = {
    ...wind.uniforms, sunWay: { value: sun }, sunTone: { value: new THREE.Color(weather.sunTone).multiplyScalar(weather.sunPower) }, skyAbove: { value: new THREE.Color(above).multiplyScalar(fill) }, skyBelow: { value: new THREE.Color(below).multiplyScalar(fill) },
    hazeTone: { value: new THREE.Color(weather.haze) }, hazeOf: { value: new THREE.Vector4(weather.from, weather.rate, weather.floor, weather.mist) }, flare: { value: 0 }, /** How late it is for a while: 0 by day, 1 in the evening. The place dims its sun and sky with it. */ night: { value: 0 },
    sunMap: { value: null }, sunU: { value: new THREE.Vector4(across.x, across.y, across.z, 1) }, sunV: { value: new THREE.Vector4(upright.x, upright.y, upright.z, 1) }, sunOn: { value: 0 },
  };
  const finishes = new Map<string, THREE.Material>();
  let target: THREE.WebGLRenderTarget | null = null;
  return {
    uniforms, head: `${noise} ${windShader} ${lightCode}`, /** The same for a shader that has its noise already */ light: `${windShader} ${lightCode}`,
    paint(key: string, { color = 0xffffff, side = THREE.FrontSide, map, alphaTest = 0, tinted = false, vertexHead = "", move = "", head = "", look = "", uniforms: more = {}, clear = false, grained = false }: Look = {}) {
      const found = finishes.get(key);
      if (found) return found;
      const made = patched(new THREE.MeshBasicMaterial({ color, side, alphaTest, vertexColors: tinted, ...(map && { map }) }), `outdoors ${key} ${detailed}`, {
        uniforms: { ...uniforms, ...more },
        vertexHead: `${windShader} varying vec3 vWorldUp; ${grained ? "attribute vec4 grain; varying vec4 vGrain;" : ""} ${vertexHead}`,
        move: `vec3 upFrom = normal; ${grained ? "vGrain = grain;" : ""} ${move}
          #ifdef USE_INSTANCING
          vWorldUp = mat3(modelMatrix) * mat3(instanceMatrix) * upFrom;
          #else
          vWorldUp = mat3(modelMatrix) * upFrom;
          #endif`,
        head: `varying vec3 vWorldUp; ${grained ? "varying vec4 vGrain;" : ""} ${noise} ${windShader} ${lightCode} ${head}`,
        color: /* glsl */ `{
          vec3 p = vPlace, n = normalize(vWorldUp), tone = diffuseColor.rgb, glow = vec3(0.0), toEye = normalize(cameraPosition - p); float bumps = 0.0, rough = 0.9, wet = 0.0, through = 0.0, ao = 1.0, dotSize = length(fwidth(p));
          ${side === THREE.DoubleSide ? "if (!gl_FrontFacing) n = -n;" : ""}
          ${look}
          ${detailed ? "{ vec3 dx = dFdx(p), dy = dFdy(p), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 pull = sign(det) * (dFdx(bumps) * r1 + dFdy(bumps) * r2); vec3 bent = abs(det) * n - pull * smoothstep(1.2, 0.12, dotSize); if (dot(bent, bent) > 1e-12) n = normalize(bent); }" : ""}
          float lit = sunAt(p + n * 0.2, ${detailed ? 7 : 1}), facing = dot(n, sunWay), behind = max(dot(-toEye, sunWay), 0.0);
          vec3 light = mix(skyBelow, skyAbove, 0.5 + 0.5 * n.y) * ao + sunTone * (max(facing, 0.0) + through * (0.16 + 0.9 * pow(behind, 3.0) + 0.35 * max(-facing, 0.0))) * lit * (1.0 + flare);
          tone *= 1.0 - 0.5 * wet; vec3 result = tone * light + glow;
          float gloss = 1.0 - mix(rough, 0.12, wet); if (gloss > 0.12) { float edge = pow(1.0 - max(dot(n, toEye), 0.0), 4.0); vec3 mirror = reflect(-toEye, n); result += skyOf(mirror) * gloss * gloss * (0.05 + 0.5 * edge) * ao + sunTone * pow(max(dot(mirror, sunWay), 0.0), mix(6.0, 120.0, gloss)) * gloss * lit * 0.8; }
          diffuseColor.rgb = hazed(result, p); }`,
      });
      made.userData.own = true; made.userData.clear = clear; made.userData.grained = grained; made.userData.drawn = !!(map || move || vertexHead);
      finishes.set(key, made);
      return made;
    },
    /** Looks at the place once from the sun and keeps how near to it everything is. Nothing of that is worked out again while the game runs. */
    bakeSun(renderer: THREE.WebGLRenderer, roots: readonly THREE.Object3D[], box: THREE.Box3, size = detailed ? 2048 : 1024) {
      const corner = new THREE.Vector3(), middle = new THREE.Vector3(), u = new THREE.Vector2(Infinity, -Infinity), v = u.clone(), s = u.clone();
      for (let i = 0; i < 8; i++) { corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z); for (const [to, axis] of [[u, across], [v, upright], [s, sun]] as const) { const d = corner.dot(axis); to.set(Math.min(to.x, d), Math.max(to.y, d)); } }
      // The picture is centred on the origin of both axes so that a shader needs only its half size.
      const wide = Math.max(-u.x, u.y), high = Math.max(-v.x, v.y), camera = new THREE.OrthographicCamera(-wide, wide, high, -high, 1, s.y - s.x + 20);
      camera.up.copy(upright); camera.position.copy(sun).multiplyScalar(s.y + 10); camera.lookAt(middle.copy(camera.position).sub(sun)); camera.updateMatrixWorld();
      uniforms.sunU.value.w = wide; uniforms.sunV.value.w = high;
      target = new THREE.WebGLRenderTarget(size, size / 2, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      const swapped: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [], hidden: THREE.Object3D[] = [], plain = new Map<string, THREE.ShaderMaterial>();
      for (const root of roots) { root.updateMatrixWorld(true); root.traverse(object => {
        if (!(object instanceof THREE.Mesh)) { if (object instanceof THREE.Points) { hidden.push(object); } return; }
        const own = [object.material].flat()[0] as THREE.MeshBasicMaterial;
        if (own.transparent || own.userData.clear || object.userData.clear || own.side === THREE.BackSide) { hidden.push(object); return; }
        const kind = own.alphaTest ? own.uuid : "solid", leafy = own.userData.leafy as boolean | undefined;
        if (!plain.has(kind)) plain.set(kind, new THREE.ShaderMaterial({ uniforms: { sunWay: { value: sun }, map: { value: own.alphaTest ? own.map : null } }, side: THREE.DoubleSide, toneMapped: false,
          vertexShader: `uniform vec3 sunWay; varying float way; varying vec2 at; ${leafy ? "attribute float cell; attribute vec4 root;" : ""} void main() { at = uv; ${leafy ? "at = (uv + vec2(mod(cell, 4.0), 1.0 - floor(cell / 4.0))) * vec2(0.25, 0.5);" : ""} vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\np = modelMatrix * p; way = dot(p.xyz, sunWay); gl_Position = projectionMatrix * viewMatrix * p; }`,
          fragmentShader: `uniform sampler2D map; varying float way; varying vec2 at; void main() { ${own.alphaTest ? "if (texture2D(map, at).a < 0.4) discard;" : ""} gl_FragColor = vec4(way, 0.0, 0.0, 1.0); }` }));
        swapped.push([object, object.material]); object.material = plain.get(kind)!;
      }); }
      const shown = hidden.filter(object => object.visible); for (const object of shown) object.visible = false;
      const scene = new THREE.Scene(), parents = roots.map(root => root.parent), tone = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), before = renderer.getRenderTarget(), shadow = renderer.shadowMap.enabled;
      scene.add(...roots); renderer.shadowMap.enabled = false; renderer.setRenderTarget(target);
      // A clear colour is held to the range from 0 to 1, so the empty picture is drawn by hand.
      const gl = renderer.getContext() as WebGL2RenderingContext; renderer.clear(); gl.clearBufferfv(gl.COLOR, 0, [-9999, 0, 0, 1]);
      const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = auto;
      renderer.setRenderTarget(before); renderer.setClearColor(tone, alpha); renderer.shadowMap.enabled = shadow;
      roots.forEach((root, i) => { scene.remove(root); parents[i]?.add(root); });
      for (const [mesh, material] of swapped) mesh.material = material;
      for (const object of shown) object.visible = true;
      for (const each of plain.values()) each.dispose();
      uniforms.sunMap.value = target.texture; uniforms.sunOn.value = 1;
    },
    dispose() { target?.dispose(); },
  };
}
export type Outdoors = ReturnType<typeof createOutdoors>;
