import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import type { Place } from "@/features/perabel/games/table/places";
import { pane, paintSky } from "@/features/perabel/games/table/stage/effects/sky";
import type { Spot } from "@/features/perabel/games/table/stage/desk-places";
import { cafe } from "@/features/perabel/games/table/stage/places/cafe";
import { hanok } from "@/features/perabel/games/table/stage/places/hanok";
import { plain } from "@/features/perabel/games/table/stage/places/plain";
import { study } from "@/features/perabel/games/table/stage/places/study";
import { tavern } from "@/features/perabel/games/table/stage/places/tavern";
import type { Setting } from "@/features/perabel/games/table/stage/places/kit";

const builders: Record<Place, () => Setting> = { cafe, tavern, hanok, study, plain };
/** The room is drawn at half size, because it is out of focus anyway. */
const SCALE = 0.5;
/** Anything wider is the table itself or a mat on it. */
const THING = 8;

export function clear(root: THREE.Object3D) {
  root.traverse(object => {
    if (object instanceof THREE.Light) object.dispose();
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    if (object instanceof THREE.InstancedMesh) object.dispose();
    for (const finish of [object.material].flat() as THREE.MeshStandardMaterial[]) { finish.map?.dispose(); finish.dispose(); }
  });
}

/** Puts a place around the game: what lies on the table goes into the scene, and the room becomes its blurred background. */
export function createSurroundings(renderer: THREE.WebGLRenderer, scene: THREE.Scene, tableTop: number, withSky: boolean) {
  const target = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const sharp = target(), half = target(), soft = target();
  sharp.samples = 4;
  const lens = new THREE.ShaderMaterial({
    uniforms: { picture: { value: null }, stride: { value: new THREE.Vector2() } },
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform sampler2D picture; uniform vec2 stride; varying vec2 at;
      void main() {
        vec4 sum = vec4(0.0); float all = 0.0;
        for (int i = -6; i <= 6; i++) { float w = exp(-float(i * i) / 14.0); sum += min(texture2D(picture, at + stride * float(i)), vec4(6.0)) * w; all += w; }
        gl_FragColor = sum / all;
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const quad = new FullScreenQuad(lens), size = new THREE.Vector2();
  let beyond: THREE.WebGLCubeRenderTarget | undefined;
  let setting: Setting | undefined, mirror: THREE.WebGLRenderTarget | undefined, sky: THREE.WebGLRenderTarget | undefined, seen = "";
  scene.background = soft.texture;

  function leave() {
    if (!setting) return;
    scene.remove(setting.table);
    clear(setting.table);
    clear(setting.room);
    mirror?.dispose();
    beyond?.dispose();
    beyond = undefined;
    sky?.dispose();
    sky = undefined;
  }
  /** The sky is painted once in HDR; it lights the room through its windows and is mirrored in everything that shines. */
  function open(room: THREE.Scene, { name, strength }: Setting["sky"]) {
    sky = paintSky(renderer, name);
    if (room.background) {
      room.background = sky.texture;
      room.backgroundIntensity = strength;
    }
    const glass = pane(sky.texture, strength), old = new Set<THREE.MeshBasicMaterial>();
    room.traverse(object => {
      if (!(object instanceof THREE.Mesh) || !object.material.userData?.window) return;
      old.add(object.material);
      object.material = glass;
    });
    for (const material of old) { material.map?.dispose(); material.dispose(); }
    if (!old.size) glass.dispose();
  }
  return {
    /** What stands on the table and never moves. */
    enter(place: Place) {
      leave();
      setting = builders[place]();
      setting.table.position.y = tableTop;
      setting.room.position.y = tableTop;
      setting.room.updateMatrixWorld(true);
      scene.add(setting.table);
      if (withSky) open(setting.room, setting.sky);
      const maker = new THREE.PMREMGenerator(renderer);
      mirror = maker.fromScene(setting.room, 0.03, 1, 400);
      maker.dispose();
      scene.environment = mirror.texture;
      scene.environmentIntensity = setting.light.mirror;
      seen = "";
      return setting;
    },
    /** The room as light: a picture all around the table, and how bright it is on average. */
    around() {
      if (!setting) return null;
      beyond ??= new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      new THREE.CubeCamera(1, 400, beyond).update(renderer, setting.room);
      const small = new THREE.WebGLCubeRenderTarget(8, { type: THREE.HalfFloatType }), eye = new THREE.CubeCamera(1, 400, small);
      eye.update(renderer, setting.room);
      const values = new Uint16Array(8 * 8 * 4);
      let bright = 0;
      for (let face = 0; face < 6; face++) {
        renderer.readRenderTargetPixels(small, 0, 0, 8, 8, values, face);
        for (let i = 0; i < values.length; i += 4) bright += Math.min(4, THREE.DataUtils.fromHalfFloat(values[i]) * .21 + THREE.DataUtils.fromHalfFloat(values[i + 1]) * .72 + THREE.DataUtils.fromHalfFloat(values[i + 2]) * .07);
      }
      small.dispose();
      return { cube: beyond.texture, bright: Math.max(.02, bright / 384) };
    },
    /** Moves the place sideways under a game that does not lie in the middle. */
    shift(x: number) {
      if (!setting || setting.table.position.x === x) return;
      setting.table.position.x = setting.room.position.x = x;
      setting.room.updateMatrixWorld(true);
      seen = "";
    },
    /** Takes away the cups and other things that would lie on the signs, the buttons or the game. */
    makeRoom(spots: Spot[], lens: boolean) {
      const box = new THREE.Box3(), wide = new THREE.Vector3();
      for (const thing of setting?.table.children ?? []) {
        box.setFromObject(thing).getSize(wide);
        thing.visible = (lens || !thing.userData.lens) && (Math.max(wide.x, wide.z) > THING || !spots.some(({ x, z, w, d }) =>
          box.min.x < x + w / 2 && box.max.x > x - w / 2 && box.min.z < z + d / 2 && box.max.z > z - d / 2));
      }
    },
    /** Pieces move far more often than the view, and then the room behind them is still right. */
    draw(camera: THREE.PerspectiveCamera) {
      if (!setting) return;
      renderer.getDrawingBufferSize(size);
      const key = [size.x, size.y, ...camera.matrixWorld.elements, ...camera.projectionMatrix.elements].map(n => n.toFixed(4)).join();
      if (key === seen) return;
      seen = key;
      const w = Math.max(1, Math.round(size.x * SCALE)), h = Math.max(1, Math.round(size.y * SCALE)), blur = h / 1000;
      if (sharp.width !== w || sharp.height !== h) for (const each of [sharp, half, soft]) each.setSize(w, h);
      renderer.setRenderTarget(sharp);
      renderer.render(setting.room, camera);
      const passes = [[sharp, half, blur / w, 0], [half, soft, 0, blur / h]] as const;
      for (const [from, to, x, y] of passes) {
        lens.uniforms.picture.value = from.texture;
        lens.uniforms.stride.value.set(x, y);
        renderer.setRenderTarget(to);
        quad.render(renderer);
      }
      renderer.setRenderTarget(null);
    },
    dispose() {
      leave();
      for (const each of [sharp, half, soft]) each.dispose();
      lens.dispose();
      quad.dispose();
    },
  };
}
