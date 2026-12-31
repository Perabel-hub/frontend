import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { screenVertex } from "@/features/perabel/games/table/stage/effects/noise";

/** Light that has come through moving water, for a lamp to shine through: bright nets that run into each other. `strength` 0 is still light. */
export function createRipples(renderer: THREE.WebGLRenderer, strength: number, fine: number) {
  const target = new THREE.WebGLRenderTarget(384, 384, { depthBuffer: false, generateMipmaps: false });
  const water = new THREE.ShaderMaterial({
    vertexShader: screenVertex, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { time: { value: 0 }, strength: { value: strength }, fine: { value: fine } },
    fragmentShader: `varying vec2 at; uniform float time, strength, fine;
      float net(vec2 p, float t) {
        vec2 i = p; float c = 0.0;
        // Every wave bends the way of the light before the next one meets it.
        for (int n = 0; n < 4; n++) {
          float s = t * (1.0 - 0.7 / float(n + 1));
          i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x));
          c += 1.0 / length(vec2(p.x / (sin(i.x + s) * 200.0), p.y / (cos(i.y + s) * 200.0)));
        }
        return min(1.0, pow(abs(1.17 - pow(c * 0.25, 1.4)), 8.0));
      }
      void main() {
        vec2 p = at * fine * 6.2832 + 20.0;
        float bright = net(mod(p, 6.2832) - 250.0, time * 0.7 + 23.0);
        gl_FragColor = vec4(mix(vec3(1.0), vec3(0.62, 0.7, 0.74) + vec3(bright * 1.0), strength), 1.0);
      }`,
  });
  const quad = new FullScreenQuad(water);
  return {
    texture: target.texture,
    draw(seconds: number) {
      water.uniforms.time.value = seconds;
      const old = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      quad.render(renderer);
      renderer.setRenderTarget(old);
    },
    dispose() { for (const each of [target, water, quad]) each.dispose(); },
  };
}
