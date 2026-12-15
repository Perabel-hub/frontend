// Coordinates are in grid intervals. Z is height, Y points towards the player.
// Interleave positions and unit normals so the browser and GLB use the same mesh.
export type Mesh = { vertices: number[]; indices: number[] };

function bridge(mesh: Mesh, sides: number) {
  const start = mesh.vertices.length / 6 - 2 * sides;
  for (let i = 0; i < sides; i++) {
    const a = start + i, b = start + (i + 1) % sides;
    mesh.indices.push(a, b, a + sides, a + sides, b, b + sides);
  }
}

function cap(mesh: Mesh, sides: number, z: number, sign: number) {
  const center = mesh.vertices.length / 6;
  mesh.vertices.push(0, 0, z, 0, 0, sign);
  const start = sign < 0 ? 0 : center - sides;
  for (let i = 0; i < sides; i++) {
    const a = start + i, b = start + (i + 1) % sides;
    mesh.indices.push(center, sign > 0 ? a : b, sign > 0 ? b : a);
  }
}

export function stoneModel(): Mesh {
  const mesh: Mesh = { vertices: [], indices: [] };
  const sides = 48, rings = 24;
  // Revolve a slightly squared lens, with a small flat contact patch.
  const profile = (t: number) => .47 * Math.cos(t) * (1 + .15 * Math.sin(t) ** 2);
  const rise = (t: number) => .19 * (1 + Math.sin(t));
  for (let j = 1; j < rings; j++) {
    const t = Math.PI * (j / rings - .5);
    const r = profile(t);
    const dz = .19 * Math.cos(t);
    const dr = (profile(t + .001) - profile(t - .001)) / .002;
    const length = Math.hypot(dz, dr);
    for (let i = 0; i < sides; i++) {
      const a = i * Math.PI * 2 / sides;
      const x = Math.cos(a), y = Math.sin(a);
      mesh.vertices.push(r*x, r*y, j === 1 ? 0 : rise(t), x*dz/length, y*dz/length, -dr/length);
    }
    if (j > 1) bridge(mesh, sides);
  }
  cap(mesh, sides, .38, 1);
  cap(mesh, sides, 0, -1);
  return mesh;
}

export function boardModel(size: number): Mesh {
  const mesh: Mesh = { vertices: [], indices: [] };
  const depth = size * .072;
  const bevel = .055, radius = .16, core = size * .525 - radius;
  const sides = 36;
  // Quarter-circle bevels at both ends of the vertical side wall.
  for (let j = 0; j <= 11; j++) {
    const pitch = (j < 6 ? j - 5 : j - 6) * Math.PI / 10;
    const q = Math.cos(pitch), h = Math.sin(pitch);
    const r = radius - bevel * (1 - q);
    const z = (j < 6 ? bevel - depth : -bevel) + h * bevel;
    for (let i = 0; i < sides; i++) {
      const corner = Math.floor(i / 9);
      const angle = (corner + (i % 9) / 8) * Math.PI / 2;
      const x = Math.cos(angle), y = Math.sin(angle);
      mesh.vertices.push((corner === 0 || corner === 3 ? core : -core) + r*x,
        (corner < 2 ? core : -core) + r*y, z, q*x, q*y, h);
    }
    if (j) bridge(mesh, sides);
  }
  cap(mesh, sides, 0, 1);
  cap(mesh, sides, -depth, -1);
  return mesh;
}
