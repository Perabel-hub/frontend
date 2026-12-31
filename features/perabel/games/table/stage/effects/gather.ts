import * as THREE from "three";
import { LightProbeGridWebGL as LightProbeGrid } from "three/addons/lighting/LightProbeGridWebGL.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { screenVertex } from "@/features/perabel/games/table/stage/effects/noise";

type Spot3 = readonly [x: number, y: number, z: number];
/** Where light is collected, once, when a place is entered. */
export type Gathering = {
  /** What is seen beyond the scene, and how bright it is as light and in reflections. Without it the scene is its own room. */
  beyond?: { cube: THREE.CubeTexture; light: number; mirror: number };
  /** The middle and size of the box in which light probes hang, and how many of them. */
  grid: { at: Spot3; size: Spot3; count: Spot3; strength: number; everywhere?: boolean };
  /** Where the reflections are taken, and the walls that they lie on. */
  probe: { at: Spot3; min?: Spot3; max?: Spot3 };
  /** A level surface that keeps a picture of the light which reaches it past everything standing on it. */
  plane?: { at: Spot3; w: number; d: number; strength: number };
  far: number;
};
const BAKED = 256, DIRECTIONS = 48;

/** Light that has already been thrown back once: probes in the air, a baked picture on the table, and reflections seen from where the game stands. */
export function createGather(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const uniforms = {
    probeAt: { value: new THREE.Vector3() }, probeMin: { value: new THREE.Vector3() }, probeMax: { value: new THREE.Vector3() }, probeWalls: { value: 0 },
    gridAt: { value: new THREE.Vector3() }, gridHalf: { value: new THREE.Vector3(1, 1, 1) }, gridOn: { value: 0 },
    bakedMap: { value: null as THREE.Texture | null }, bakedAt: { value: new THREE.Vector3() }, bakedSize: { value: new THREE.Vector2(1, 1) }, bakedOn: { value: 0 },
  };
  const seen = new THREE.WebGLRenderTarget(BAKED, BAKED, { type: THREE.HalfFloatType });
  const [sum, soft] = [0, 1].map(() => new THREE.WebGLRenderTarget(BAKED, BAKED, { type: THREE.HalfFloatType, depthBuffer: false }));
  const add = new THREE.ShaderMaterial({
    vertexShader: screenVertex, depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { picture: { value: seen.texture }, sky: { value: null }, skyOn: { value: 0 }, way: { value: new THREE.Vector3() }, part: { value: 0 } },
    fragmentShader: `varying vec2 at; uniform sampler2D picture; uniform samplerCube sky; uniform vec3 way; uniform float part, skyOn;
      void main() { vec4 c = texture2D(picture, at); gl_FragColor = vec4((min(c.rgb, vec3(4.0)) + (1.0 - min(c.a, 1.0)) * skyOn * textureLod(sky, way, 4.0).rgb) * part, part); }`,
  });
  const blur = new THREE.ShaderMaterial({
    vertexShader: screenVertex, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { picture: { value: sum.texture } },
    fragmentShader: `varying vec2 at; uniform sampler2D picture;
      void main() { vec4 c = vec4(0.0); float all = 0.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float w = exp(-float(x * x + y * y) * 0.3); c += texture2D(picture, at + vec2(x, y) * ${(1 / BAKED).toFixed(6)}) * w; all += w; } gl_FragColor = c / all; }`,
  });
  const quad = new FullScreenQuad(add), up = new THREE.OrthographicCamera(), lean = new THREE.Matrix4(), way = new THREE.Vector3();
  let grid: LightProbeGrid | null = null, probe: THREE.WebGLRenderTarget | null = null;

  /** Looks up from the whole surface at once, in many directions one after another. */
  function look({ at, w, d }: NonNullable<Gathering["plane"]>, far: number) {
    const { background } = scene, alpha = renderer.getClearAlpha(), clearing = renderer.autoClear, colour = renderer.getClearColor(new THREE.Color());
    scene.background = null;
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(sum);
    renderer.clear();
    up.position.set(...at);
    up.up.set(0, 0, 1);
    up.lookAt(at[0], at[1] + 1, at[2]);
    up.updateMatrixWorld();
    Object.assign(up, { left: -w / 2, right: w / 2, top: d / 2, bottom: -d / 2, near: 0.02, far });
    for (let i = 0; i < DIRECTIONS; i++) {
      // Evenly spread, with the weight that a level surface gives to light from above
      const out = Math.sqrt((i + 0.5) / DIRECTIONS) * 0.985, turn = i * 2.39996323, high = Math.sqrt(1 - out * out);
      way.set(Math.cos(turn) * out, high, Math.sin(turn) * out);
      up.updateProjectionMatrix();
      const side = way.x / high, down = way.z / high;
      up.projectionMatrix.multiply(lean.set(1, 0, side, 0, 0, 1, down, 0, 0, 0, 1, 0, 0, 0, 0, 1));
      up.projectionMatrixInverse.copy(up.projectionMatrix).invert();
      renderer.setRenderTarget(seen);
      renderer.autoClear = true;
      renderer.render(scene, up);
      renderer.autoClear = false;
      add.uniforms.way.value.copy(way);
      add.uniforms.part.value = 1 / DIRECTIONS;
      quad.material = add;
      renderer.setRenderTarget(sum);
      quad.render(renderer);
    }
    renderer.autoClear = clearing;
    quad.material = blur;
    renderer.setRenderTarget(soft);
    quad.render(renderer);
    renderer.setClearColor(colour, alpha);
    scene.background = background;
  }
  function hang({ size, count, at }: Gathering["grid"]) {
    if (grid) { scene.remove(grid); grid.dispose(); }
    grid = new LightProbeGrid(...size, ...count);
    grid.position.set(...at);
    scene.add(grid);
    return grid;
  }
  return {
    uniforms,
    /** Hangs up dark probes, so that every shader can be made ready before the light is collected. */
    prepare(air: Gathering["grid"]) {
      const dark = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1);
      dark.needsUpdate = true;
      hang(air).texture = dark;
    },
    bake({ beyond, grid: air, probe: mirror, plane, far }: Gathering) {
      const { background, backgroundIntensity, backgroundBlurriness } = scene, hidden: THREE.Object3D[] = [];
      // Glass, signs and lit dust would only be in the way of the light.
      scene.traverseVisible(object => {
        if (!(object instanceof THREE.Mesh)) return;
        const [first] = [object.material].flat() as THREE.Material[];
        if (!first.toneMapped || (first instanceof THREE.MeshPhysicalMaterial && first.transmission) || object.userData.unlit) hidden.push(object);
      });
      for (const object of hidden) object.visible = false;
      uniforms.gridOn.value = uniforms.bakedOn.value = 0;
      renderer.shadowMap.needsUpdate = true;
      if (beyond) { scene.background = beyond.cube; scene.backgroundIntensity = beyond.light; }
      // A probe sees with few points, and the sun must not fall right on one of them.
      scene.backgroundBlurriness = 0.4;
      const probes = hang(air);
      probes.updateMatrixWorld();
      probes.bake(renderer, scene, { cubemapSize: 8, near: 0.1, far });
      probes.intensity = air.strength;
      uniforms.gridAt.value.set(...air.at);
      uniforms.gridHalf.value.set(...air.size).multiplyScalar(air.everywhere ? 1e4 : 0.5);
      uniforms.gridOn.value = 1;
      if (plane) {
        add.uniforms.sky.value = beyond?.cube ?? null;
        add.uniforms.skyOn.value = beyond?.light ?? 0;
        look(plane, far);
        uniforms.bakedMap.value = soft.texture;
        uniforms.bakedAt.value.set(...plane.at);
        uniforms.bakedSize.value.set(plane.w, plane.d);
      }
      if (beyond) scene.backgroundIntensity = beyond.mirror;
      scene.backgroundBlurriness = 0.12;
      const maker = new THREE.PMREMGenerator(renderer), old = probe;
      probe = maker.fromScene(scene, 0, 0.1, far, { position: new THREE.Vector3(...mirror.at) });
      maker.dispose();
      scene.environment = probe.texture;
      old?.dispose();
      uniforms.probeAt.value.set(...mirror.at);
      uniforms.probeWalls.value = Number(!!mirror.min);
      if (mirror.min && mirror.max) { uniforms.probeMin.value.set(...mirror.min); uniforms.probeMax.value.set(...mirror.max); }
      uniforms.bakedOn.value = plane?.strength ?? 0;
      renderer.setRenderTarget(null);
      Object.assign(scene, { background, backgroundIntensity, backgroundBlurriness });
      for (const object of hidden) object.visible = true;
    },
    dispose() {
      grid?.dispose();
      for (const each of [probe, seen, sum, soft, add, blur, quad]) each?.dispose();
    },
  };
}
export type Gather = ReturnType<typeof createGather>;

export const gatherUniforms = /* glsl */ `
uniform vec3 probeAt, probeMin, probeMax, gridAt, gridHalf, bakedAt; uniform vec2 bakedSize; uniform float probeWalls, gridOn, bakedOn; uniform sampler2D bakedMap;
vec3 worldOf(vec3 seenFrom) { return ((vec4(seenFrom, 1.0) - viewMatrix[3]) * viewMatrix).xyz; }
float inGrid(vec3 world) { vec3 off = abs(world - gridAt) - gridHalf * 0.8; return gridOn * (1.0 - smoothstep(0.0, 1.0, max(off.x / gridHalf.x, max(off.y / gridHalf.y, off.z / gridHalf.z)) * 5.0)); }
/** A reflection comes from the wall it meets, not from endlessly far away. */
vec3 onWalls(vec3 way) {
  if (probeWalls < 0.5) return way;
  vec3 here = worldOf(-vViewPosition), to = max((probeMax - here) / way, (probeMin - here) / way);
  float far = min(min(to.x, to.y), to.z);
  return far > 0.0 ? here + way * far - probeAt : way;
}`;
const { envmap_physical_pars_fragment: mirrorChunk, lights_fragment_maps: mapsChunk, lights_fragment_begin: beginChunk } = THREE.ShaderChunk;
/** The parts of three's own shaders that read the collected light. */
export const gathered = {
  mirror: mirrorChunk.replace("reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );", "reflectVec = onWalls( transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ) );"),
  maps: mapsChunk.replace("irradiance += getIBLIrradiance( geometryNormal );", "irradiance += getIBLIrradiance( geometryNormal ) * ( 1.0 - inGrid( worldOf( - vViewPosition ) ) );"),
  begin: (chunk = beginChunk) => chunk
    .replace("if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;", "probeGrid = UNROLLED_LOOP_INDEX;")
    .replace("probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];", /* glsl */ `probeWorldPos, probeWorldNormal ) * probesIntensity[ i ] * inGrid( probeWorldPos );
        {
          vec2 lies = ( probeWorldPos.xz - bakedAt.xz ) / bakedSize;
          if ( UNROLLED_LOOP_INDEX == 0 && bakedOn > 0.0 && abs( probeWorldPos.y - bakedAt.y ) < 0.1 && probeWorldNormal.y > 0.8 && max( abs( lies.x ), abs( lies.y ) ) < 0.5 )
            irradiance = mix( irradiance, PI * texture2D( bakedMap, lies + 0.5 ).rgb, bakedOn * smoothstep( 0.5, 0.45, max( abs( lies.x ), abs( lies.y ) ) ) );
        }`),
};
