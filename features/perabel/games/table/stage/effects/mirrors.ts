import * as THREE from "three";

const SCALE = 0.5;
type Mirror = {
  height: number;
  meshes: THREE.Object3D[];
  /** All that it shows besides the lights, when it lies where the rest cannot be seen in it. */
  only?: THREE.Object3D;
  target: THREE.WebGLRenderTarget;
  uniforms: { mirrorMap: { value: THREE.Texture | null }; mirrorMatrix: { value: THREE.Matrix4 }; mirrorOn: { value: number } };
};

/** Planar reflections: for each level lacquered surface the scene is drawn once more, seen from below it. */
export function createMirrors(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  let mirrors: Mirror[] = [];
  const below = new THREE.PerspectiveCamera(), size = new THREE.Vector2(), box = new THREE.Box3();
  const plane = new THREE.Plane(), up = new THREE.Vector3(0, 1, 0), spot = new THREE.Vector3(), clip = new THREE.Vector4(), corner = new THREE.Vector4();
  const flip = new THREE.Vector3(1, -1, 1), look = new THREE.Vector3();
  const mapping = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  function aim(camera: THREE.PerspectiveCamera, height: number) {
    below.position.copy(camera.position).multiply(flip);
    below.position.y += 2 * height;
    camera.getWorldDirection(look).multiply(flip);
    below.up.set(0, 1, 0).applyQuaternion(camera.quaternion).multiply(flip);
    below.lookAt(look.add(below.position));
    below.updateMatrixWorld();
    // The picture is turned over from left to right, and so is the part of the window that it covers.
    const p = below.projectionMatrix.copy(camera.projectionMatrix).elements;
    p[8] *= -1;
    p[12] *= -1;
  }
  /** Moves the near side of the camera onto the mirror, so that nothing under it is drawn. */
  function cut(height: number) {
    const p = below.projectionMatrix.elements;
    plane.setFromNormalAndCoplanarPoint(up, spot.set(0, height, 0)).applyMatrix4(below.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    corner.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    clip.multiplyScalar(2 / clip.dot(corner));
    p[2] = clip.x; p[6] = clip.y; p[10] = clip.z + 1; p[14] = clip.w;
    below.projectionMatrixInverse.copy(below.projectionMatrix).invert();
  }

  return {
    /** The mirror for a mesh, shared by all that lie at the same height. With `only` it shows nothing but that part of the scene, which saves most of the work. */
    reflect(mesh: THREE.Mesh, only?: THREE.Object3D) {
      mesh.updateWorldMatrix(true, false);
      const height = box.setFromObject(mesh).max.y;
      let mirror = mirrors.find(each => Math.abs(each.height - height) < 0.02);
      if (!mirror) {
        const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
        mirror = { height, meshes: [], only, target, uniforms: { mirrorMap: { value: null }, mirrorMatrix: { value: new THREE.Matrix4() }, mirrorOn: { value: 0 } } };
        mirrors.push(mirror);
      }
      mirror.meshes.push(mesh);
      return mirror;
    },
    draw(camera: THREE.PerspectiveCamera, stand: number) {
      for (const { uniforms } of mirrors) uniforms.mirrorOn.value = stand;
      if (!stand || !mirrors.length) return;
      renderer.getDrawingBufferSize(size).multiplyScalar(SCALE).ceil();
      const { background } = scene, alpha = renderer.getClearAlpha(), hidden: THREE.Object3D[] = [], thinned: [THREE.InstancedMesh, number][] = [];
      scene.background = null;
      renderer.setClearAlpha(0);
      // Signs lie flat on the mirror and would only be seen twice, and glass would need another picture of what is behind it.
      scene.traverseVisible(object => {
        if (!(object instanceof THREE.Mesh)) return;
        // A mirror blurs what is small, so the place may say how much of it has to be drawn there, from 0 to 1.
        const share = object.userData.mirrored as number | undefined;
        if (share === 0) { hidden.push(object); return; }
        if (share && object instanceof THREE.InstancedMesh) { thinned.push([object, object.count]); object.count = Math.ceil(object.count * share); }
        const [first] = [object.material].flat() as THREE.Material[];
        if (!first.toneMapped || (first instanceof THREE.MeshPhysicalMaterial && first.transmission)) hidden.push(object);
      });
      for (const object of hidden) object.visible = false;
      for (const { height, meshes, target, uniforms, only } of mirrors) {
        if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
        aim(camera, height);
        uniforms.mirrorMatrix.value.copy(mapping).multiply(below.projectionMatrix).multiply(below.matrixWorldInverse);
        cut(height + 0.004);
        uniforms.mirrorMap.value = null;
        for (const mesh of meshes) mesh.visible = false;
        const aside = only ? scene.children.filter(each => each !== only && each.visible && !(each instanceof THREE.Light)) : [];
        for (const each of aside) each.visible = false;
        renderer.setRenderTarget(target);
        renderer.render(scene, below);
        for (const each of aside) each.visible = true;
        for (const mesh of meshes) mesh.visible = true;
        uniforms.mirrorMap.value = target.texture;
      }
      renderer.setRenderTarget(null);
      renderer.setClearAlpha(alpha);
      for (const object of hidden) object.visible = true;
      for (const [object, count] of thinned) object.count = count;
      scene.background = background;
    },
    /** Lets go of mirrors whose surfaces have left with their place. */
    tidy() {
      const inScene = (object: THREE.Object3D) => { let at: THREE.Object3D | null = object; while (at?.parent) at = at.parent; return at === scene; };
      mirrors = mirrors.filter(mirror => {
        mirror.meshes = mirror.meshes.filter(inScene);
        if (!mirror.meshes.length) mirror.target.dispose();
        return mirror.meshes.length > 0;
      });
    },
    /** Gives back the memory of the pictures until the next one is drawn. */
    release() { for (const { target } of mirrors) target.setSize(1, 1); },
    dispose() { for (const { target } of mirrors) target.dispose(); mirrors = []; },
  };
}
export type Mirrors = ReturnType<typeof createMirrors>;
