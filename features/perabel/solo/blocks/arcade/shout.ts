import * as THREE from "three";
import { sheet } from "@/features/perabel/games/table/stage/textures";

export type Line = { text: string; /** Height of the letters in cells. */ size: number; color: string; edge: string };
const MOST = 48, W = 1024, H = 512, SCALE = 88, FONT = 'Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", Arial, sans-serif';

/** Words over the board whose letters jump in one after the other, swing out and leave together. */
export function createShout(face: THREE.Object3D, wide: number, still: boolean) {
  const { context: c, texture } = sheet(W, H), shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  const cut = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), spot = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), order = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1);
  shape.setAttribute("cut", cut); shape.setAttribute("spot", spot); shape.setAttribute("order", order);
  const time = { value: 0 }, lasts = { value: 1 };
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    uniforms: { map: { value: texture }, time, lasts, still: { value: Number(still) } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 cut, spot; attribute float order; uniform float time, lasts, still; varying vec2 at; varying float shown, hot;
      void main() {
        at = mix(cut.xy, cut.zw, position.xy + 0.5);
        float t = time - order * 0.026, leaves = smoothstep(lasts - 0.24, lasts, time), swing = exp(-t * 10.0) * cos(t * 23.0);
        shown = step(0.0, t) * smoothstep(0.0, 0.05, t) * (1.0 - leaves); hot = exp(-max(t, 0.0) * 9.0);
        float size = 1.0 + (1.0 - still) * (1.15 * swing + leaves * 0.25);
        vec2 p = spot.xy + position.xy * spot.zw * vec2(size, size * (1.0 + (1.0 - still) * swing * 0.35));
        p.y += (1.0 - still) * (time * 0.35 + 0.1 * sin(t * 8.0) * exp(-t * 2.4) + leaves * 0.9);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; varying vec2 at; varying float shown, hot;
      void main() {
        vec4 seen = texture2D(map, at); float a = seen.a * shown;
        if (a < 0.01) discard;
        // A letter is white hot when it lands.
        gl_FragColor = vec4(mix(seen.rgb, vec3(1.6), hot * 0.7), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = 6;
  mesh.userData.moves = mesh.userData.unlit = true;
  face.add(mesh);
  return {
    say(lines: Line[], x: number, y: number, seconds: number) {
      c.clearRect(0, 0, W, H);
      c.textAlign = "left"; c.textBaseline = "middle"; c.lineJoin = "round";
      let n = 0, px = 0, py = 0, row = 0;
      const high = lines.reduce((sum, { size }) => sum + size * 1.12, 0);
      let top = high / 2;
      for (const { text, size, color, edge } of lines) {
        c.font = `italic 900 ${size * SCALE}px ${FONT}`;
        const letters = [...text], widths = letters.map(letter => c.measureText(letter).width / SCALE), all = widths.reduce((sum, w) => sum + w, 0), fit = Math.min(1, wide / all), pad = size * .22;
        let left = -all * fit / 2;
        letters.forEach((letter, i) => {
          const w = widths[i];
          if (letter.trim() && n < MOST) {
            const wPx = Math.ceil((w + pad * 2) * SCALE), hPx = Math.ceil(size * 1.42 * SCALE);
            if (px + wPx > W) { px = 0; py += row; row = 0; }
            row = Math.max(row, hPx);
            c.lineWidth = size * SCALE * .2; c.strokeStyle = edge; c.strokeText(letter, px + pad * SCALE, py + hPx / 2);
            const shade = c.createLinearGradient(0, py + hPx * .2, 0, py + hPx * .8);
            shade.addColorStop(0, "#ffffff"); shade.addColorStop(.55, color); shade.addColorStop(1, color);
            c.fillStyle = shade; c.fillText(letter, px + pad * SCALE, py + hPx / 2);
            cut.setXYZW(n, px / W, 1 - (py + hPx) / H, (px + wPx) / W, 1 - py / H);
            spot.setXYZW(n, left + w * fit / 2, top - size * .56, (w + pad * 2) * fit, size * 1.42 * fit);
            order.setX(n, n);
            n++;
            px += wPx;
          }
          left += w * fit;
        });
        top -= size * 1.12;
      }
      cut.needsUpdate = spot.needsUpdate = order.needsUpdate = texture.needsUpdate = true;
      shape.instanceCount = n;
      mesh.position.set(x, y, .75);
      time.value = 0; lasts.value = seconds;
      mesh.visible = n > 0;
    },
    /** Lets the words go soon. */
    hush() { if (mesh.visible) lasts.value = Math.min(lasts.value, time.value + .24); },
    clear() { mesh.visible = false; },
    warm(on: boolean) { mesh.visible = on; shape.instanceCount = 1; },
    step(seconds: number) {
      if (!mesh.visible) return false;
      time.value += seconds;
      if (time.value >= lasts.value) mesh.visible = false;
      return true;
    },
  };
}
