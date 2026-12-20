// Run from frontend with Node 22.18+ to export a self-contained, Y-up glTF 2.0 scene.
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { boardModel, stoneModel } from "../features/perabel/games/stones/model.ts";

const chunks = [], bufferViews = [], accessors = [], meshes = [], nodes = [];
let length = 0;
function add(bytes) {
  const index = bufferViews.push({ buffer: 0, byteOffset: length, byteLength: bytes.length }) - 1;
  const padding = (4 - bytes.length % 4) % 4;
  chunks.push(bytes, Buffer.alloc(padding));
  length += bytes.length + padding;
  return index;
}
function attribute(values, width) {
  const array = width === 1 ? new Uint16Array(values) : new Float32Array(values);
  const accessor = {
    bufferView: add(Buffer.from(array.buffer)), componentType: width === 1 ? 5123 : 5126,
    count: array.length / width, type: ["","SCALAR","VEC2","VEC3"][width],
  };
  if (width === 3) {
    const axes = [0,1,2].map(axis => array.filter((_,i) => i%3 === axis));
    accessor.min = axes.map(a => Math.min(...a));
    accessor.max = axes.map(a => Math.max(...a));
  }
  return accessors.push(accessor) - 1;
}

const pitch = .023; // metres
function geometry({vertices, indices}, textured) {
  const positions = [], normals = [], uv = [];
  for (let i=0; i<vertices.length; i+=6) {
    const [x,y,z,nx,ny,nz] = vertices.slice(i,i+6);
    positions.push(x*pitch,z*pitch,y*pitch);
    normals.push(nx,nz,ny);
    uv.push(.5+x/15.75,.5+y/15.75);
  }
  // Swapping Y and Z reverses handedness.
  for (let i=0; i<indices.length; i+=3) [indices[i],indices[i+1]] = [indices[i+1],indices[i]];
  const attributes = { POSITION: attribute(positions,3), NORMAL: attribute(normals,3) };
  if (textured) attributes.TEXCOORD_0 = attribute(uv,2);
  return { attributes, indices: attribute(indices,1) };
}

const board = geometry(boardModel(15),true), stone = geometry(stoneModel(),false);
const materials = [
  {name:"Kaya", pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.47}},
  {name:"Slate", pbrMetallicRoughness:{baseColorFactor:[.012,.014,.017,1],metallicFactor:0,roughnessFactor:.24}},
  {name:"Shell", pbrMetallicRoughness:{baseColorFactor:[.94,.91,.84,1],metallicFactor:0,roughnessFactor:.31}},
];
materials.forEach(({name},material) => meshes.push({name,primitives:[{...(material ? stone : board),material}]}));
nodes.push({name:"Gomoku 15x15",mesh:0});
const moves = [[7,7],[8,7],[7,8],[7,6],[6,8],[8,6],[9,6],[8,8],
  [8,9],[6,7],[6,6],[5,5],[5,8],[4,8],[7,9],[7,10],[9,7],[9,8],
  [10,9],[6,9],[5,10],[5,7],[4,7],[6,5],[8,5],[10,5],[9,4],[10,6],
  [10,7],[11,7],[11,8],[9,9]];
moves.forEach(([x,y],i) => nodes.push({
  name: (i%2 ? "White " : "Black ") + (i+1), mesh: i%2+1, translation:[(x-7)*pitch,0,(y-7)*pitch],
}));

const grid = [];
for (let i=-7; i<=7; i++)
  grid.push(`<path stroke="#402210" stroke-width=".028" d="M-7 ${i}h14 M${i} -7v14"/>`);
for (const x of [-4,0,4]) for (const y of [-4,0,4])
  grid.push(`<circle fill="#30180a" cx="${x}" cy="${y}" r=".067"/>`);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="-7.875 -7.875 15.75 15.75">${grid.join("")}</svg>`;
const texture = await sharp("public/textures/gomoku-kaya.webp").resize(2048,2048)
  .composite([{input:Buffer.from(svg)}]).jpeg({quality:94}).toBuffer();
const image = add(texture);
const json = JSON.stringify({
  asset:{version:"2.0",generator:"Perabel Gomoku"},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],
  nodes,meshes,materials,textures:[{source:0}],images:[{bufferView:image,mimeType:"image/jpeg"}],
  buffers:[{byteLength:length}],bufferViews,accessors,
});
const data = Buffer.from(json.padEnd(Math.ceil(json.length/4)*4));
const words = (...args) => Buffer.from(new Uint32Array(args).buffer);
writeFileSync(process.argv[2] || "Gomoku.glb", Buffer.concat([
  words(0x46546c67,2,28+data.length+length,data.length,0x4e4f534a),data,words(length,0x004e4942),...chunks,
]));
