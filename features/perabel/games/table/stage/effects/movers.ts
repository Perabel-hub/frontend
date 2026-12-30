import * as THREE from "three";

const SCALE = 0.5;
/** Every moving thing is stretched back to where it was, and each pixel of it remembers how far it came. */
const vertexShader = /* glsl */ `
  uniform mat4 modelWas, seenWas; uniform float open; varying vec4 now, was;
  void main() {
    vec4 here = modelMatrix * vec4(position, 1.0), there = modelWas * vec4(position, 1.0);
    now = projectionMatrix * viewMatrix * here;
    was = seenWas * there;
    vec3 way = here.xyz - there.xyz, out1 = mat3(modelMatrix) * normal;
    vec4 behind = projectionMatrix * viewMatrix * vec4(here.xyz - way * open, 1.0);
    gl_Position = dot(way, out1) < 0.0 ? behind : now;
  }`;
const fragmentShader = /* glsl */ `
  uniform sampler2D depth; uniform vec2 window; uniform float open; varying vec4 now, was;
  void main() {
    if (gl_FragCoord.z > texture2D(depth, gl_FragCoord.xy / window).r + 0.0004) discard;
    gl_FragColor = vec4((now.xy / now.w - was.xy / was.w) * 0.5 * open, 0.0, 1.0);
  }`;
type Mover = { mesh: THREE.Mesh; material: THREE.ShaderMaterial };

/** Finds out what moved since the last picture and draws its speed, for motion blur. */
export function createMovers(depth: THREE.Texture) {
  const speeds = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const scene = new THREE.Scene(), pool: Mover[] = [], clear = new THREE.Color();
  let places = new WeakMap<THREE.Object3D, THREE.Matrix4>(), dirty = true;
  scene.matrixWorldAutoUpdate = false;
  function mover(i: number) {
    if (!pool[i]) {
      const material = new THREE.ShaderMaterial({
        vertexShader, fragmentShader, toneMapped: false, side: THREE.DoubleSide,
        uniforms: { modelWas: { value: new THREE.Matrix4() }, seenWas: { value: new THREE.Matrix4() }, open: { value: 0 }, depth: { value: depth }, window: { value: new THREE.Vector2() } },
      });
      const mesh = new THREE.Mesh(undefined, material);
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      pool[i] = { mesh, material };
    }
    return pool[i];
  }
  return {
    speeds,
    setSize(width: number, height: number) { speeds.setSize(Math.ceil(width * SCALE), Math.ceil(height * SCALE)); dirty = true; },
    draw(renderer: THREE.WebGLRenderer, game: THREE.Scene, camera: THREE.Camera, seenWas: THREE.Matrix4, open: number, still: THREE.Object3D | null) {
      let count = 0;
      const look = (object: THREE.Object3D) => {
        if (object === still || !object.visible) return;
        if (object instanceof THREE.Mesh && !(object instanceof THREE.InstancedMesh) && object.castShadow) {
          const was = places.get(object);
          if (!was) places.set(object, object.matrixWorld.clone());
          else if (!was.equals(object.matrixWorld)) {
            if (open) {
              const { mesh, material } = mover(count++), { uniforms } = material;
              mesh.geometry = object.geometry;
              mesh.visible = true;
              mesh.matrixWorld.copy(object.matrixWorld);
              uniforms.modelWas.value.copy(was);
              uniforms.seenWas.value.copy(seenWas);
              uniforms.open.value = open;
              uniforms.window.value.set(speeds.width, speeds.height);
            }
            was.copy(object.matrixWorld);
          }
        }
        for (const child of object.children) look(child);
      };
      look(game);
      for (let i = count; i < pool.length; i++) pool[i].mesh.visible = false;
      if (count || dirty) {
        const alpha = renderer.getClearAlpha();
        renderer.getClearColor(clear);
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(speeds);
        renderer.clear();
        if (count) renderer.render(scene, camera);
        renderer.setClearColor(clear, alpha);
        dirty = count > 0;
      }
      return count > 0;
    },
    dispose() {
      speeds.dispose();
      for (const { material } of pool) material.dispose();
      places = new WeakMap();
    },
  };
}
