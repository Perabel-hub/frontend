import { model } from "@/features/perabel/games/board/piece-models";
import type { BoardView } from "@/features/perabel/shared/types";

const vertex = `#version 300 es
layout(location=0) in vec4 vertex;
uniform vec2 grid;
uniform vec4 pose; // centre, lift, rotation
uniform vec3 shape; // horizontal size, height, camera sine
uniform bool shadow;
out vec3 position;
flat out float finish;
void main() {
  float s = sin(pose.w), c = cos(pose.w);
  vec3 p = vertex.xyz * shape.xxy;
  p.yz = mat2(c,s,-s,c)*p.yz;
  position = p;
  finish = vertex.w;
  float tilt = shape.z, down = sqrt(1.-tilt*tilt);
  vec2 uv = pose.xy + vec2(p.x, p.y*down - (p.z+pose.z)*tilt);
  float depth = pose.y + tilt*p.y + down*p.z + pose.z;
  if (shadow) {
    uv = pose.xy + vertex.xy * vec2(shape.x,shape.x*shape.y) + vec2(.038,.044)*(1.+pose.z);
    depth = 0.;
  }
  vec2 clip = uv/grid*vec2(2.,-2.)+vec2(-1.,1.);
  gl_Position = vec4(clip, -depth*.075, 1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 position;
flat in float finish;
uniform bool shadow;
uniform vec3 shape;
uniform float ivory;
uniform bool wood;
uniform bool disc;
out vec4 color;
void main() {
  if (shadow) {
    float r = length(position.xy/vec2(shape.x,shape.x*shape.y));
    color = vec4(.09,.045,.017,.56*(1.-smoothstep(.49,1.,r)));
    return;
  }
  vec3 n = normalize(cross(dFdy(position),dFdx(position)));
  vec3 v = vec3(0.,shape.z,sqrt(1.-shape.z*shape.z));
  vec3 l = normalize(vec3(-.61,-.34,1.));
  float light = .5+.5*dot(n,l);
  float gloss = pow(max(0.,dot(n,normalize(l+v))),24.);
  float rim = pow(1.-clamp(dot(v,n),0.,1.),3.);
  float side = finish == 1. ? 1.-ivory : ivory;
  vec3 base = mix(vec3(.034,.029,.026)+vec3(.19,.175,.165)*light*light,
                  vec3(1.,.96,.86)*(.34+.71*light),side);
  if (disc) {
    float r = length(position.xy);
    float bevel = smoothstep(.32,.405,r);
    float ring = 1.-smoothstep(.002,.013,abs(r-.322));
    base *= .93-.14*bevel-.12*ring;
    base += vec3(.14,.13,.12)*max(0.,.27-position.x-position.y);
    base += .09*smoothstep(.32,.33,r)*(1.-smoothstep(.33,.35,r));
    gloss *= .35;
  }
  if (wood) {
    float grain = sin(105.*position.x+sin(11.*position.y));
    base = vec3(1.,.855,.59)*(.35+.73*light+.016*grain);
    if (finish == 2.) base *= .52;
  }
  color = vec4(base + gloss*(wood?.085:.28) + vec3(.21,.18,.14)*rim,1.);
}`;

export function createPieceRenderer(canvas: HTMLCanvasElement, type: BoardView["type"], width: number, height: number) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: true });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex],[gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) { gl.deleteProgram(program); return; }
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program,name);
  const pose = uniform("pose"), shape = uniform("shape"), ivory = uniform("ivory"), shadow = uniform("shadow");
  gl.uniform2f(uniform("grid"),width,height);
  const tile = type === "janggi";
  gl.uniform1i(uniform("wood"),Number(tile));
  gl.uniform1i(uniform("disc"),Number(type === "othello"));
  const buffer = gl.createBuffer();
  if (!buffer) { gl.deleteProgram(program); return; }
  const mesh = model(tile ? "tile" : "disc");
  const data = new Float32Array(16 + mesh.length);
  data.set([-1,-1,0,0, 1,-1,0,0, -1,1,0,0, 1,1,0,0]);
  data.set(mesh, 16);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  const dispose = () => {
    gl.deleteBuffer(buffer);
    gl.useProgram(null);
    gl.deleteProgram(program);
  };
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return {
    draw(pieces: Piece[]) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const shadows of [true,false]) {
        gl.uniform1i(shadow,Number(shadows));
        if (shadows) { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); }
        else { gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); }
        for (const { code, x, y, z, angle } of pieces) {
          const kind = code.toLowerCase();
          const scale = tile ? (kind === "k" ? 1.09 : kind === "p" ? .82 : .97) : 1;
          gl.uniform1f(ivory, Number(code === "w"));
          gl.uniform4f(pose,x,y,z+(tile ? 0 : .065),angle);
          if (shadows) {
            gl.uniform3f(shape,scale*.588,.92,0);
            gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
          } else {
            gl.uniform3f(shape,scale,1,.37);
            gl.drawArrays(gl.TRIANGLES,4,mesh.length/4);
          }
        }
      }
    },
    dispose,
  };
}

export type Piece = { code: string; x: number; y: number; z: number; angle: number };
