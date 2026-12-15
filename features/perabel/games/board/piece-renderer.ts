import { boardModel } from "@/features/perabel/games/gomoku/model";
import { model } from "@/features/perabel/games/board/piece-models";
import type { BoardView } from "@/features/perabel/shared/types";

const vertex = `#version 300 es
layout(location=0) in vec4 vertex;
layout(location=1) in vec3 normal;
out vec3 surfaceNormal;
uniform bool lightPass;
uniform bool mirrored;
uniform vec2 grid;
uniform bool chess;
uniform bool table;
uniform float slope;
uniform vec4 pose; // centre, lift, rotation
uniform vec3 shape; // horizontal size, height, camera sine
uniform bool shadow;
out vec3 position;
flat out float finish;
void main() {
  surfaceNormal = normal;
  if (table) {
    position = vertex.xyz;
    finish = 0.;
    vec2 xy = vertex.xy - vec2(0.,slope * vertex.z);
    gl_Position = vec4(xy / grid * vec2(2.,-2.) / 1.16, .55 - vertex.z*.2, 1.);
    return;
  }
  float s = sin(pose.w), c = cos(pose.w);
  vec3 p = vertex.xyz * shape.xxy;
  p.yz = mat2(c,s,-s,c)*p.yz;
  position = p;
  finish = vertex.w;
  if (lightPass) {
    vec2 point = pose.xy + p.xy + vec2(.55,.34)*(pose.z+p.z);
    if (mirrored) point = pose.xy + vec2(p.x,p.y*.57+(pose.z+p.z)*.82);
    gl_Position = vec4((point/grid*2.-1.)/1.16,0.,1.);
    return;
  }
  float tilt = shape.z, down = sqrt(1.-tilt*tilt);
  vec2 uv = pose.xy + vec2(p.x, p.y*down - (p.z+pose.z)*tilt);
  float depth = pose.y + tilt*p.y + down*p.z + pose.z;
  if (shadow) {
    uv = pose.xy + vertex.xy * vec2(shape.x,shape.x*shape.y) + vec2(.038,.044)*(1.+pose.z);
    depth = 0.;
  }
  if (chess && !shadow) {
    // Elevated points fan out slightly towards the edges of the field of view.
    uv += (pose.xy-grid*.5)*.021*(p.z+pose.z);
  }
  vec2 clip = uv/grid*vec2(2.,-2.)+vec2(-1.,1.);
  gl_Position = vec4(chess ? clip/1.16 : clip, -depth*.075, 1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 surfaceNormal;
uniform bool lightPass;
uniform bool mirrored;
uniform sampler2D silhouettes;
in vec3 position;
flat in float finish;
uniform bool shadow;
uniform vec3 shape;
uniform float ivory;
uniform bool wood;
uniform bool bishop;
uniform bool disc;
uniform bool table;
uniform bool chess;
out vec4 color;
void main() {
  if (lightPass) {
    float fade = .95-.69*position.z;
    color = mirrored ? vec4(0.,fade*ivory,fade*(1.-ivory),1.) : vec4(1.,0.,0.,1.);
    return;
  }
  if (table) {
    vec2 p = position.xy;
    float edge = max(abs(p.x),abs(p.y));
    vec2 cell = floor(p);
    float seed = dot(cell,vec2(13.47,5.19));
    float u = p.x+.025*sin(p.y*2.+seed)+.013*sin(8.*p.x+p.y*4.);
    float fiber = sin(132.*u+3.*sin(u*18.+seed));
    float grain = .012*fiber+.009*sin(u*274.+seed)+.023*sin(27.*u+seed+sin(11.*u));
    float dark = mod(cell.x+cell.y,2.);
    vec3 maple = vec3(.884,.735,.523);
    vec3 walnut = vec3(.37,.192,.105);
    vec3 tile = mix(maple,walnut,dark);
    vec2 cut = abs(fract(p+.5)-.5);
    float seam = 1.-smoothstep(.0,.015,min(cut.x,cut.y));
    vec3 frame = vec3(.272,.134,.065);
    float inlay = 1.-smoothstep(.008,.021,abs(edge-4.065));
    frame = mix(frame,vec3(.916,.712,.38),inlay);
    vec3 wood = edge >= 4. ? frame : tile*(1.-.14*seam);
    wood += grain + .035 - .011*(p.x+p.y);
    if (position.z < -.001) wood *= .68 + .24*exp(position.z*24.);
    vec3 n = normalize(surfaceNormal);
    float bevel = max(0.,dot(n, normalize(vec3(-.42,.54,1.))));
    wood *= .67+.33*max(n.z,0.);
    wood += vec3(.36,.26,.15)*pow(bevel,24.);
    wood += vec3(.095,.082,.061)*exp(-.22*dot(p+vec2(2.5,2.),p+vec2(2.5,2.)));
    // Sample the projected meshes, widening the penumbra beyond their feet.
    vec3 shade = vec3(0.);
    for (int i=0;i<16;i++) {
      float a = float(i)*2.399963;
      vec2 offset = vec2(cos(a),sin(a))*.027*sqrt(float(i));
      shade += texture(silhouettes, .5+(p+offset)/9.28).rgb;
    }
    shade /= 16.;
    wood *= 1.-shade.r*.37;
    if (edge < 4.) {
      wood = mix(wood,vec3(.96,.86,.68),shade.g*.19);
      wood = mix(wood,vec3(.05,.035,.023),shade.b*.21);
    }
    color = vec4(wood,1.);
    return;
  }
  if (shadow) {
    float r = length(position.xy/vec2(shape.x,shape.x*shape.y));
    color = vec4(.09,.045,.017,.56*(1.-smoothstep(.49,1.,r)));
    return;
  }
  if (bishop && position.z > .548 && abs(position.x + (position.z-.553)*.97) < .019) discard;
  vec3 n = chess ? normalize(surfaceNormal) : normalize(cross(dFdy(position),dFdx(position)));
  vec3 v = vec3(0.,shape.z,sqrt(1.-shape.z*shape.z));
  vec3 l = normalize(vec3(-.61,-.34,1.));
  float light = .5+.5*dot(n,l);
  float gloss = pow(max(0.,dot(n,normalize(l+v))),24.);
  float rim = pow(1.-clamp(dot(v,n),0.,1.),3.);
  float side = finish == 1. ? 1.-ivory : ivory;
  vec3 base = mix(vec3(.025,.028,.037)+vec3(.16,.18,.2)*light*light,
                  vec3(1.,.96,.86)*(.34+.71*light),side);
  if (chess) {
    vec3 ray = reflect(-v,n);
    float sky = smoothstep(-.25,.98,ray.z);
    float warm = smoothstep(.05,.9,-ray.z);
    float sun = max(dot(n,normalize(vec3(-.58,-.46,1.))),0.);
    float ao = .56+.44*smoothstep(0.,.19,position.z);
    float edge = pow(1.-clamp(dot(v,n),0.,1.),2.);
    vec3 ebony = vec3(.021,.015,.014)+vec3(.106,.118,.14)*sky
               +vec3(.066,.047,.032)*warm+.065*sun;
    vec3 bone = vec3(.974,.893,.743)*(.39+.56*sun+.17*sky)
              + vec3(.17,.083,.041)*warm;
    vec3 material = mix(ebony,bone,side);
    float brass = 1.-smoothstep(.005,.012,abs(position.z-.084));
    material = mix(material,vec3(.89,.606,.263)*(.36+.72*sun),brass);
    float windowLight = pow(max(dot(ray,normalize(vec3(-.75,.14,.65))),0.),38.);
    float strip = pow(max(dot(ray,normalize(vec3(.92,.16,.31))),0.),16.);
    vec3 reflections = vec3(.92,.954,1.)*(.56*windowLight+.24*gloss)
                     + vec3(1.,.77,.46)*(.26*strip+.17*edge);
    color = vec4((material+reflections)*ao,1.);
    return;
  }
  if (disc) {
    float r = length(position.xy);
    float bevel = smoothstep(.32,.405,r);
    float ring = 1.-smoothstep(.002,.013,abs(r-.322));
    base *= .93-.14*bevel-.12*ring;
    base += vec3(.12,.13,.14)*max(0.,.27-position.x-position.y);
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
  const chess = type === "chess", tile = type === "janggi";
  const table = uniform("table"), slope = uniform("slope");
  gl.uniform1i(uniform("chess"),Number(chess));
  gl.uniform1i(uniform("wood"),Number(tile));
  gl.uniform1i(uniform("disc"),Number(type === "othello"));
  const bishop = uniform("bishop");
  const buffer = gl.createBuffer();
  if (!buffer) { gl.deleteProgram(program); return; }
  const ranges = new Map<string,[number,number]>();
  const data = [-1,-1,0,0, 1,-1,0,0, -1,1,0,0, 1,1,0,0];
  const normals = Array(12).fill(0);
  if (chess) {
    const slab = boardModel(width);
    for (const i of slab.indices) {
      const k = i*6;
      normals.push(slab.vertices[k+3],slab.vertices[k+4],slab.vertices[k+5]);
      data.push(slab.vertices[k],slab.vertices[k+1],slab.vertices[k+2],0);
    }
    ranges.set("board",[4,data.length/4-4]);
  }
  for (const name of chess ? [..."kqbnrp"] : [tile ? "tile" : "disc"]) {
    const { vertices: mesh, normals: smooth } = model(name);
    for (const f of smooth) normals.push(f);
    ranges.set(name,[data.length/4,mesh.length/4]);
    for (const f of mesh) data.push(f);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  const lightPass = uniform("lightPass"), mirrored = uniform("mirrored");
  const normalBuffer = chess ? gl.createBuffer() : null;
  const target = chess ? gl.createFramebuffer() : null;
  const mask = chess ? gl.createTexture() : null;
  const dispose = () => {
    gl.deleteFramebuffer(target);
    gl.deleteTexture(mask);
    gl.deleteBuffer(normalBuffer);
    gl.deleteBuffer(buffer);
    gl.useProgram(null);
    gl.deleteProgram(program);
  };
  if (chess) {
    if (!normalBuffer || !target || !mask) { dispose(); return; }
    gl.bindBuffer(gl.ARRAY_BUFFER,normalBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(normals),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,mask);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,512,512);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mask,0);
    const valid = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if (!valid) { dispose(); return; }
  }
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return {
    draw(pieces: Piece[]) {
      if (chess) {
        gl.bindTexture(gl.TEXTURE_2D,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,target);
        gl.viewport(0,0,512,512);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1i(lightPass,1);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.MAX);
        // Store shadows and the two reflected materials in separate channels.
        for (const reflection of [0,1]) {
          gl.uniform1i(mirrored,reflection);
          for (const {code,x,y,z} of pieces) {
            const kind = code.toLowerCase();
            const range = ranges.get(kind);
            if (!range) continue;
            gl.uniform1f(ivory,Number(code !== kind));
            gl.uniform4f(pose,x,y+.295,z,0);
            gl.uniform3f(shape,kind === "p" ? .9 : 1.03,1.1,.82);
            gl.drawArrays(gl.TRIANGLES,...range);
          }
        }
        gl.blendEquation(gl.FUNC_ADD);
        gl.disable(gl.BLEND);
        gl.uniform1i(lightPass,0);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.bindTexture(gl.TEXTURE_2D,mask);
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (chess) {
        gl.enable(gl.DEPTH_TEST);
        gl.uniform1i(table,1);
        gl.uniform1f(slope, matchMedia("(min-width: 901px) and (pointer: fine)").matches ? Math.tan(Math.PI/12) : 0);
        gl.drawArrays(gl.TRIANGLES,...ranges.get("board")!);
        gl.uniform1i(table,0);
      }
      for (const shadows of [true,false]) {
        gl.uniform1i(shadow,Number(shadows));
        if (shadows) { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); }
        else { gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); }
        for (const { code, x, y, z, angle } of pieces) {
          const kind = code.toLowerCase();
          const range = ranges.get(chess ? kind : tile ? "tile" : "disc");
          if (!range) continue;
          const scale = chess ? (kind === "p" ? .9 : 1.03) : tile ? (kind === "k" ? 1.09 : kind === "p" ? .82 : .97) : 1;
          gl.uniform1i(bishop,Number(chess && kind === "b"));
          gl.uniform1f(ivory, Number(chess ? code !== kind : code === "w"));
          gl.uniform4f(pose,x,y+(chess ? .295 : 0),z+(chess || tile ? 0 : .065),angle);
          if (shadows) {
            gl.uniform3f(shape,scale*(chess ? .46 : .588),chess ? .53 : .92,0);
            gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
          } else {
            gl.uniform3f(shape,scale,chess ? 1.1 : 1,chess ? .82 : .37);
            gl.drawArrays(gl.TRIANGLES,...range);
          }
        }
      }
    },
    dispose,
  };
}

export type Piece = { code: string; x: number; y: number; z: number; angle: number };
