// Profiles are measured in square widths, from the foot up.
// Each ring specifies height, radius and optional centre, depth and finish.
type Ring = [number, number, number?, number?, number?, number?];
type Point = [number, number, number];
const tau = 2 * Math.PI;

export function model(kind: "disc" | "tile") {
  const vertices: number[] = [];
  function turn(profile: Ring[], sides = 40) {
    function point([z, r, x = 0, y = 0, depth = r]: Ring, i: number): Point {
      const angle = tau * (i + .5) / sides;
      return [x + r * Math.cos(angle), y + depth * Math.sin(angle), z];
    }
    for (let j = 1; j < profile.length; j++) {
      const lower = profile[j-1], upper = profile[j], finish = upper[5] ?? 0;
      for (let i = 0; i < sides; i++) {
        const a = point(lower, i), b = point(lower, i+1);
        const c = point(upper, i+1), d = point(upper, i);
        for (const v of [a,b,c,a,c,d]) vertices.push(...v, finish);
      }
    }
  }
  if (kind === "disc") {
    // The underside is the opposing colour, including its bevel.
    turn([[-.064,0],[-.064,.36,0,0,.36,1],[-.061,.39,0,0,.39,1],
      [-.044,.409,0,0,.409,1],[0,.41,0,0,.41,1],[.044,.409],
      [.061,.39],[.064,.36],[.066,0]],64);
  } else {
    turn([[0,0],[0,.43],[.022,.46],[.112,.46],[.15,.425],
      [.15,.392],[.144,.379,0,0,.379,2],[.15,.365,0,0,.365,2],[.15,0]],8);
  }
  return new Float32Array(vertices);
}
