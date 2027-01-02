/** One wind for a whole place. Everything that it moves asks for its strength where it stands, in a shader or here, and so a gust is seen to travel: first the far trees, then the near ones, then the cloth. */
export const WAY = { x: .93, z: .37 } as const;
export const windShader = /* glsl */ `
uniform float time; uniform vec2 surge; uniform vec4 slash;
/** How hard it blows at a spot of the ground: seldom still, about 1 in a usual gust, and more when a surge passes. */
float windAt(vec2 p) {
  float along = dot(p, vec2(${WAY.x}, ${WAY.z})), slow = 0.5 + 0.5 * sin(time * 0.46 - along * 0.017 + 1.3 * sin(dot(p, vec2(-0.009, 0.021)) + time * 0.11)), quick = 0.5 + 0.5 * sin(time * 1.37 - along * 0.043 + 2.0 * slow);
  float front = (along - surge.y) * 0.011;
  // slash is a narrow ring that runs out from the doors: its strength and how far it has come. Then how much stronger the usual wind is, and how still it has grown.
  float ring = slash.x > 0.0 ? slash.x * exp(-pow((length(p - vec2(0.0, -50.0)) - slash.y) * 0.045, 2.0)) : 0.0;
  return (0.16 + 0.62 * slow * slow + 0.26 * slow * quick) * (1.0 + slash.z) * slash.w + surge.x * exp(-front * front) + ring;
}`;

/** How strong the surge is for one, two, three and four rows. A new one takes over from the one before; they never add up. */
const STRONG = [.4, .9, 1.55, 2.3] as const;

export function createWind() {
  const time = { value: 0 }, surge = { value: { x: 0, y: -400 } }, slash = { value: { x: 0, y: 0, z: 0, w: 1 } };
  let peak = 0, since = Infinity, quiet = 0, usual = 0;
  return {
    uniforms: { time, surge, slash }, time,
    /** The same as `windAt` in a shader. */
    at(x: number, z: number) {
      const t = time.value, along = x * WAY.x + z * WAY.z, slow = .5 + .5 * Math.sin(t * .46 - along * .017 + 1.3 * Math.sin(x * -.009 + z * .021 + t * .11)), quick = .5 + .5 * Math.sin(t * 1.37 - along * .043 + 2 * slow), front = (along - surge.value.y) * .011;
      const { x: cut, y: far, z: more, w: still } = slash.value;
      return (.16 + .62 * slow * slow + .26 * slow * quick) * (1 + more) * still + surge.value.x * Math.exp(-front * front) + (cut ? cut * Math.exp(-(((Math.hypot(x, z + 50) - far) * .045) ** 2)) : 0);
    },
    /** Sends a gust through the place. */
    blow(rows: number, much = 1) { peak = Math.max(STRONG[Math.min(4, rows) - 1] * much, surge.value.x * .9); since = 0; },
    /** How much of the last gust is left, from 0 to about 2. */
    get surging() { return surge.value.x; },
    /** Moves the gust on by some seconds, and returns whether there still is one. */
    /** A cut runs through the place: how strong it is, and how far it has come from the doors. */
    slash(strong: number, far: number) { slash.value.x = strong; slash.value.y = far; },
    /** How much stronger it blows all the time than usual. */
    calm(more: number) { usual = more; },
    /** The air stands still for so many seconds. */
    hush(seconds: number) { quiet = seconds; },
    step(passed: number) {
      quiet = Math.max(0, quiet - passed); slash.value.w += ((quiet ? .06 : 1) - slash.value.w) * (1 - Math.exp(-passed * (quiet ? 6 : 2.5))); slash.value.z += (usual - slash.value.z) * (1 - Math.exp(-passed));
      if (since > 6) { surge.value.x = 0; return false; }
      since += passed;
      // It comes up within a third of a second and dies away over some seconds, while its front crosses the place.
      surge.value.x = peak * Math.min(1, since / .35) * Math.exp(-Math.max(0, since - .6) * .95) * Math.min(1, (6 - since) / .8);
      surge.value.y = -240 + since * 210;
      return since <= 6;
    },
  };
}
export type Wind = ReturnType<typeof createWind>;
