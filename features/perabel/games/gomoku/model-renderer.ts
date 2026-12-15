import { boardModel, stoneModel, type Mesh } from "@/features/perabel/games/gomoku/model";

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 stone;
uniform vec2 camera;
uniform float size, lift;
uniform int pass;
out vec3 world, local, direction;
flat out float white, seed, height;
void main() {
  height = stone.w * lift;
  white = stone.z;
  seed = dot(stone.xy,vec2(37.9,18.2));
  local = position;
  world = local;
  direction = normal;
  if (pass != 0) {
    world.xy += stone.xy + .5 - size*.5;
    world.z += pass == 1 ? .001 : height;
  }
  // Project elevated vertices onto the same plane as the native hit targets.
  // CSS applies the final perspective transform to the entire board.
  float w = 1. - world.z * camera.y;
  vec2 p = world.xy - vec2(0.,camera.x) * world.z;
  gl_Position = vec4(p * vec2(2.,-2.) / (size*1.24), -world.z*.4, w);
}`;

const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform float size;
uniform vec2 camera;
uniform int pass;
in vec3 world, local, direction;
flat in float white, seed, height;
out vec4 color;

float noise1(float x) {
  return fract(sin(x)*43758.545);
}

vec3 wood(vec3 n) {
  vec2 uv = world.xy / size;
  float u = uv.x + .002*sin(uv.y*6.+uv.x*17.) + .001*sin(uv.y*12.+uv.x*38.);
  float fiber = noise1(floor(u*610.))-.5;
  float grain = .018*sin(u*480.+sin(u*138.)*2.) + .054*fiber + .014*sin(u*143.);
  vec3 base = vec3(.94,.706,.391) + vec3(.57,.92,1.)*grain;
  base *= 1.-.12*uv.x-.085*uv.y;
  base *= .59 + .41*max(0.,n.z) - .14*n.x;
  base += vec3(.21,.16,.09)*pow(max(dot(n, normalize(vec3(-.42,.36,1.))),0.),42.);
  if (world.z < -.0001) return base * (1.+.034*sin(world.z*100.));
  float bound = (size-1.)*.5;
  vec2 d = abs(fract(world.xy+.5)-.5);
  float pixel = max(fwidth(world.x),fwidth(world.y));
  float line = max(min(d.x,d.y),max(abs(world.x),abs(world.y))-bound);
  float star = bound - (size == 9. ? 2. : 3.);
  float dotDist = length(min(abs(world.xy),abs(abs(world.xy)-star)))-.066;
  float ink = 1.-smoothstep(-pixel*.5,pixel*.5,min(line-max(.014,pixel*.47),dotDist));
  return mix(base,vec3(.203,.108,.041),ink);
}
void main() {
  if (pass == 0) {
    color = vec4(wood(normalize(direction)),1.);
    return;
  }
  if (pass == 1) {
    vec2 p = local.xy;
    float ao = (1.-smoothstep(.18,.62,length(p)))*exp(-6.*height);
    vec2 offset = vec2(.11,.14)*(1.+height*2.);
    float castShadow = 1.-smoothstep(.33-height*.2,.64+height*.3,length(p-offset));
    color = vec4(.09,.034,.009,.53*ao+.44*castShadow/(1.+height*2.));
    return;
  }
  vec3 hit = local / vec3(.47,.47,.19);
  vec3 n = normalize(direction);
  vec3 view = normalize(vec3(0.,camera.x,1.) - world*camera.y);
  vec3 light = normalize(vec3(-.64,-.72,1.));
  float diffuse = max(dot(n,light),0.);
  float shine = max(dot(n,normalize(light+view)),0.);
  float grain = sin(46.*hit.y + seed + 5.*hit.x*hit.x + 3.*sin(seed)*hit.x);
  // Broad sky reflection, narrow window catchlight and warm reflected wood.
  vec3 r = reflect(-view,n);
  float sky = smoothstep(.08,.92,r.z-.55*r.y);
  float bounce = smoothstep(.04,.78,-r.z);
  vec2 pane = abs(vec2(dot(r-light,vec3(.82,0.,.57)),
                       dot(r-light,vec3(-.3,.85,.45))));
  float paneLight = (1.-smoothstep(.16,.34,pane.x)) *
                      (1.-smoothstep(.06,.19,pane.y)) * max(0.,dot(r,light));
  float fresnel = pow(1.-clamp(dot(n,view),0.,1.),3.);
  vec3 ink = vec3(.023,.022,.024) + vec3(.094,.106,.124)*sky*sky
           + vec3(.08,.078,.07)*diffuse*diffuse + vec3(.13,.074,.032)*bounce;
  vec3 pearl = vec3(.995,.977,.937)*(.46+.29*diffuse+.29*max(n.z,0.)+.012*grain)
             + vec3(.14,.068,.02)*bounce;
  vec3 surface = mix(ink,pearl,white) + vec3(.96,.975,1.) *
            (.32*paneLight+.19*pow(shine,32.)+.16*pow(shine,180.));
  surface += vec3(.66,.5,.33)*fresnel*.62;
  color = vec4(surface,1.);
}`;

export function createModelRenderer(canvas: HTMLCanvasElement, size: number) {
  const gl = canvas.getContext("webgl2", { antialias: true, depth: true });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) { gl.deleteProgram(program); return; }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const geometry: number[] = [], indices: number[] = [];
  function append(mesh: Mesh) {
    const base = geometry.length / 6;
    const offset = indices.length * 2;
    geometry.push(...mesh.vertices);
    indices.push(...mesh.indices.map(i => i + base));
    return { offset, count: mesh.indices.length };
  }
  const board = append(boardModel(size));
  const shadow = append({
    vertices: [-1.3,-1.3,0,0,0,1, 1.3,-1.3,0,0,0,1, 1.3,1.3,0,0,0,1, -1.3,1.3,0,0,0,1],
    indices: [0,1,2,0,2,3],
  });
  const stone = append(stoneModel());
  const vertices = gl.createBuffer(), faces = gl.createBuffer(), instances = gl.createBuffer();
  if (!vertices || !faces || !instances) {
    for (const buffer of [vertices, faces, instances]) gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    return;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geometry), gl.STATIC_DRAW);
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i*12);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, instances);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 16, 0);
  gl.vertexAttribDivisor(2, 1);
  gl.uniform1f(gl.getUniformLocation(program, "size"), size);
  const camera = gl.getUniformLocation(program, "camera");
  const pass = gl.getUniformLocation(program, "pass");
  const lift = gl.getUniformLocation(program, "lift");
  gl.enable(gl.DEPTH_TEST);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let count = 0;
  return {
    camera(degrees: number, width: number) {
      const a = degrees * Math.PI / 180;
      gl.uniform2f(camera, Math.tan(a), a ? width / 1.24 / size * .94 / (2400 * Math.cos(a)) : 0);
    },
    upload(data: number[]) {
      count = data.length / 4;
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    },
    draw(z: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(lift, z);
      gl.uniform1i(pass, 0);
      gl.disableVertexAttribArray(2);
      gl.drawElements(gl.TRIANGLES, board.count, gl.UNSIGNED_SHORT, board.offset);
      if (!count) return;
      gl.enableVertexAttribArray(2);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.uniform1i(pass, 1);
      gl.drawElementsInstanced(gl.TRIANGLES, shadow.count, gl.UNSIGNED_SHORT, shadow.offset, count);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.uniform1i(pass, 2);
      gl.drawElementsInstanced(gl.TRIANGLES, stone.count, gl.UNSIGNED_SHORT, stone.offset, count);
    },
    dispose() {
      for (const buffer of [vertices, faces, instances]) gl.deleteBuffer(buffer);
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}
