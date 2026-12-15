/** Orthographic rays intersect a flattened ellipsoid per stone. Coordinates
 * are in grid intervals, with +y toward the player and +z above the wood. */
const vertex = `#version 300 es
layout(location=0) in vec4 stone;
uniform float size;
uniform vec2 camera;
flat out vec2 slope;
uniform float lift;
uniform bool shadows;
out vec2 point;
flat out float height;
flat out float white;
flat out float seed;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  height = stone.w * lift;
  white = stone.z;
  seed = dot(stone.xy,vec2(37.9,18.2));
  point = corner * (shadows ? 1.3 : .54);
  vec2 center = stone.xy + .5;
  // Inverse of the board's CSS camera, in grid units per unit of elevation.
  slope = vec2(0.,camera.x) - (center / size - .5) * camera.y;
  if (!shadows) center -= (.18 + height) * slope;
  vec2 clip = (center + point) / size * 2. - 1.;
  gl_Position = vec4(clip.x,-clip.y,0.,1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 point;
flat in vec2 slope;
flat in float height;
flat in float white;
flat in float seed;
uniform bool shadows;
out vec4 color;
void main() {
  if (shadows) {
    float contact = (1.-smoothstep(.32,.55,length(point))) * exp(-8.*height);
    vec2 offset = vec2(.075,.105) * (1. + height * 3.);
    float shade = 1.-smoothstep(.33-height*.2,.63+height*.28,length(point-offset));
    color = vec4(.15,.065,.018,.46*contact + .39*shade/(1.+height*2.));
    return;
  }
  vec3 radius = vec3(.465,.465,.18);
  vec3 origin = vec3(point,0.) / radius;
  vec3 ray = vec3(slope,1.);
  vec3 d = ray / radius;
  float a = dot(d,d), b = dot(origin,d);
  float disc = b*b/a - dot(origin,origin) + 1.;
  float aa = max(fwidth(disc),.001);
  float coverage = smoothstep(-.5*aa,.5*aa,disc);
  vec3 hit = origin + d * (sqrt(max(0.,disc/a)) - b/a);
  vec3 n = normalize(hit/radius);
  vec3 view = normalize(ray);
  vec3 light = normalize(vec3(-.64,-.72,1.));
  float diffuse = max(dot(n,light),0.);
  float rim = pow(1.-max(0.,dot(view,n)),3.);
  float shine = max(dot(n,normalize(light+view)),0.);
  float grain = sin(46.*hit.y + seed + 5.*hit.x*hit.x + 3.*sin(seed)*hit.x);
  vec3 slate = vec3(.025,.027,.032) + vec3(.09,.10,.12)*diffuse*diffuse;
  vec3 shell = vec3(1.,.977,.91)*(.55+.21*diffuse+.25*max(n.z,0.)+.009*grain);
  vec3 surface = mix(slate,shell,white);
  surface += vec3(.89,.94,1.)*(.35*pow(shine,22.)+.24*pow(shine,145.));
  surface += vec3(.55,.39,.23)*rim*.46;
  color = vec4(surface,coverage);
}`;

export function createRenderer(canvas: HTMLCanvasElement, size: number) {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return;
  }
  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.uniform1f(gl.getUniformLocation(program, "size"), size);
  const camera = gl.getUniformLocation(program, "camera");
  const shadows = gl.getUniformLocation(program, "shadows");
  const lift = gl.getUniformLocation(program, "lift");
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let count = 0;
  return {
    camera(degrees: number) {
      const angle = degrees * Math.PI / 180;
      gl.uniform2f(camera, Math.tan(angle), 0);
    },
    upload(instances: number[]) {
      count = instances.length / 4;
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(instances), gl.DYNAMIC_DRAW);
    },
    draw(z: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(lift, z);
      for (const pass of [1, 0]) {
        gl.uniform1i(shadows, pass);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      }
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}
