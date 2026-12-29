import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import type { Place } from "@/features/perabel/games/board/places";
import { cafe } from "@/features/perabel/games/board/scene/places/cafe";
import { hanok } from "@/features/perabel/games/board/scene/places/hanok";
import { study } from "@/features/perabel/games/board/scene/places/study";
import { tavern } from "@/features/perabel/games/board/scene/places/tavern";
import type { Setting } from "@/features/perabel/games/board/scene/places/kit";

const builders: Record<Place, () => Setting> = { cafe, tavern, hanok, study };
/** The room is drawn at half size, because it is out of focus anyway. */
const SCALE = 0.5;

export function clear(root: THREE.Object3D) {
  root.traverse(object => {
    if (object instanceof THREE.Light) object.dispose();
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    if (object instanceof THREE.InstancedMesh) object.dispose();
    for (const finish of [object.material].flat() as THREE.MeshStandardMaterial[]) { finish.map?.dispose(); finish.dispose(); }
  });
}

/** Puts a place around the board: what lies on the table goes into the scene, and the room becomes its blurred background. */
export function createSurroundings(renderer: THREE.WebGLRenderer, scene: THREE.Scene, tableTop: number) {
  const target = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const sharp = target(), half = target(), soft = target();
  sharp.samples = 4;
  const lens = new THREE.ShaderMaterial({
    uniforms: { picture: { value: null }, stride: { value: new THREE.Vector2() } },
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform sampler2D picture; uniform vec2 stride; varying vec2 at;
      void main() {
        vec3 sum = vec3(0.0); float all = 0.0;
        for (int i = -6; i <= 6; i++) { float w = exp(-float(i * i) / 14.0); sum += min(texture2D(picture, at + stride * float(i)).rgb, vec3(6.0)) * w; all += w; }
        gl_FragColor = vec4(sum / all, 1.0);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const quad = new FullScreenQuad(lens), size = new THREE.Vector2();
  let setting: Setting | undefined, mirror: THREE.WebGLRenderTarget | undefined, seen = "";
  scene.background = soft.texture;

  function leave() {
    if (!setting) return;
    scene.remove(setting.table);
    clear(setting.table);
    clear(setting.room);
    mirror?.dispose();
  }
  return {
    enter(place: Place) {
      leave();
      setting = builders[place]();
      setting.table.position.y = tableTop;
      setting.room.position.y = tableTop;
      setting.room.updateMatrixWorld(true);
      scene.add(setting.table);
      const maker = new THREE.PMREMGenerator(renderer);
      mirror = maker.fromScene(setting.room, 0.03, 1, 400);
      maker.dispose();
      scene.environment = mirror.texture;
      scene.environmentIntensity = setting.light.mirror;
      seen = "";
      return setting.light;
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
