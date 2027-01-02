import * as THREE from "three";

/** What goes on behind the window, in dots as large as those of an old game: a town at dusk with lit rooms, cars and a plane, and now and then fireworks or falling stars. It lies before the picture of the sky. */
export function createOutside(room: THREE.Object3D, [x, y, z]: readonly [number, number, number], w: number, h: number) {
  const uniforms = { time: { value: 0 }, party: { value: new THREE.Vector2(0, 0) }, rain: { value: new THREE.Vector2(0, 0) } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    // The fourth channel of the picture says how far something shines; here it only tells how much is hidden behind the town.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: "varying vec2 vOn; void main() { vOn = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `varying vec2 vOn; uniform float time; uniform vec2 party, rain;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.35); return fract(p.x * p.y); }
      /** One row of houses: how much it hides, and its lit rooms. */
      vec4 houses(vec2 g, float own, float low, float tall, vec3 wall) {
        float wide = 9.0, n = floor(g.x / wide + own), top = low + tall * hash(vec2(n, own)) + step(0.7, hash(vec2(n, own + 2.0))) * step(abs(fract(g.x / wide + own) - 0.5), 0.12) * 5.0;
        if (g.y > top) return vec4(0.0);
        vec2 room_ = floor(vec2(mod(g.x + own * wide, wide), g.y) / vec2(3.0, 4.0)), in_ = mod(vec2(mod(g.x + own * wide, wide), g.y), vec2(3.0, 4.0)); float who = hash(room_ + n * 7.0 + own * 31.0), on = step(0.58, who) * step(in_.x, 1.5) * step(in_.y, 2.5) * step(1.0, in_.y) * step(g.y, top - 2.0);
        on *= step(0.08, fract(who * 17.0 + time * 0.021));
        return vec4(wall * (0.8 + 0.3 * step(mod(g.x + own * wide, wide), 1.0)) + mix(vec3(1.0, 0.66, 0.26), vec3(0.5, 0.8, 1.0), step(0.93, who)) * on * 0.8, 1.0);
      }
      void main() {
        vec2 g = floor(vOn * vec2(120.0, 104.0)); vec3 light = vec3(0.0); float cover = 0.0;
        vec4 back = houses(g, 0.37, 26.0, 20.0, vec3(0.16, 0.085, 0.17)), front = houses(g, 5.11, 14.0, 17.0, vec3(0.055, 0.035, 0.09));
        light = mix(back.rgb, front.rgb, front.a) ; cover = max(back.a, front.a);
        // Cars on the road that runs between the houses
        for (int i = 0; i < 4; i++) { float k = float(i), way = i < 2 ? 1.0 : -1.0, at = mod(k * 37.0 + way * time * (5.0 + k), 132.0) - 6.0, lane = i < 2 ? 15.0 : 17.0; light += (way > 0.0 ? vec3(1.0, 0.85, 0.5) : vec3(1.0, 0.16, 0.1)) * step(abs(g.x - at), 1.0) * step(abs(g.y - lane), 0.6); }
        float plane = mod(time * 2.3, 190.0) - 20.0; light += vec3(1.0, 0.25, 0.2) * step(abs(g.x - floor(plane)), 0.6) * step(abs(g.y - 88.0), 0.6) * step(0.5, fract(time * 0.8));
        if (party.x > 0.0) for (int i = 0; i < 7; i++) {
          float k = float(i), own = party.y * 0.62 + k * 0.43, lap = floor(own), age = fract(own); if (lap < 1.0) continue;
          vec2 seat = vec2(14.0 + 92.0 * hash(vec2(k, lap)), 56.0 + 38.0 * hash(vec2(lap, k + 3.0))), off = g - seat + vec2(0.0, 12.0 * age * age); float far = length(off), run = (13.0 + 7.0 * hash(vec2(k, lap + 9.0))) * (1.0 - pow(1.0 - age, 2.6));
          float ray = cos(atan(off.y, off.x) * (6.0 + mod(k, 3.0) * 2.0)), ring = step(abs(far - run * (ray > 0.0 ? 1.0 : 0.66)), 1.1) * step(0.45, abs(ray)) * step(hash(g + lap), 1.35 - age * 1.1);
          vec3 tone = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + k * 1.9 + lap); light += tone * ring * 2.2 * party.x * (1.0 - age * 0.6) * (1.0 - front.a) + tone * step(far, 1.5) * step(age, 0.12) * 3.0 * party.x;
        }
        if (rain.x > 0.0) for (int i = 0; i < 9; i++) {
          float k = float(i), own = rain.y * (0.36 + 0.07 * k) + k * 0.31, lap = floor(own), age = fract(own); vec2 at = vec2(40.0 + 110.0 * hash(vec2(k, lap)) - age * 84.0, 108.0 - age * 60.0), off = g - floor(at); float tail = off.x * 0.714 - off.y;
          light += mix(vec3(0.6, 0.85, 1.0), vec3(1.0, 0.95, 0.7), step(off.x, 1.0)) * step(abs(tail), 1.0) * step(0.0, off.x) * step(off.x, 15.0) * (1.0 - off.x / 16.0) * 1.9 * rain.x * step(lap, 1e5) * (1.0 - cover);
        }
        gl_FragColor = vec4(light, cover);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.position.set(x, y, z); mesh.userData.moves = mesh.userData.unlit = true; mesh.renderOrder = 1; room.add(mesh);
  let party = 0, rain = 0;
  return {
    fireworks(seconds: number) { if (party <= 0) uniforms.party.value.y = 0; party = Math.max(party, seconds); },
    meteors(seconds: number) { uniforms.rain.value.y = 0; rain = seconds; },
    step(seconds: number, calm: boolean) {
      uniforms.time.value += seconds * (calm ? .3 : 1);
      party = Math.max(0, party - seconds); rain = Math.max(0, rain - seconds);
      uniforms.party.value.set(Math.min(1, party * 1.5), uniforms.party.value.y + seconds); uniforms.rain.value.set(Math.min(1, rain), uniforms.rain.value.y + seconds);
      return party > 0 || rain > 0;
    },
  };
}
