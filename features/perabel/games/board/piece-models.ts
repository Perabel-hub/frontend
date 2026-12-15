// Profiles are measured in square widths, from the foot up.
// Each ring specifies height, radius and optional centre, depth and finish.
type Ring = [number, number, number?, number?, number?, number?];
type Point = [number, number, number];
const tau = 2 * Math.PI;

export function model(kind: string) {
  const vertices: number[] = [];
  const normals: number[] = [];
  function turn(profile: Ring[], sides = 40) {
    function point([z, r, x = 0, y = 0, depth = r]: Ring, i: number): Point {
      const angle = tau * (i + .5) / sides;
      return [x + r * Math.cos(angle), y + depth * Math.sin(angle), z];
    }
    // Average neighbouring tangents on curved sections, preserving sharp ledges.
    function normal(j: number, i: number, face: number) {
      const a = tau * (i + (sides === 4 ? 1 : .5)) / sides;
      const x = Math.cos(a), y = Math.sin(a);
      const tangent = (k: number) => {
        const lo = point(profile[k-1],i), hi = point(profile[k],i);
        const dz = hi[2]-lo[2], dr = (hi[0]-lo[0])*x+(hi[1]-lo[1])*y;
        const length = Math.hypot(dz,dr) || 1;
        return [dz/length,-dr/length];
      };
      let [radial,up] = tangent(face);
      const other = j === face ? face+1 : face-1;
      if (other > 0 && other < profile.length) {
        const [r,z] = tangent(other);
        if (radial*r+up*z > .65) { radial += r; up += z; }
      }
      const length = Math.hypot(radial,up) || 1;
      return [x*radial/length,y*radial/length,up/length];
    }
    for (let j = 1; j < profile.length; j++) {
      const lower = profile[j-1], upper = profile[j], finish = upper[5] ?? 0;
      for (let i = 0; i < sides; i++) {
        const a = point(lower, i), b = point(lower, i+1);
        const c = point(upper, i+1), d = point(upper, i);
        for (const v of [a,b,c,a,c,d]) vertices.push(...v, finish);
        if (kind !== "disc" && kind !== "tile") {
          const k = sides === 4 ? i : i+1;
          const na = normal(j-1,i,j), nb = normal(j-1,k,j);
          const nc = normal(j,k,j), nd = normal(j,i,j);
          normals.push(...na,...nb,...nc,...na,...nc,...nd);
        }
      }
    }
  }
  function ball(z: number, r: number, x = 0, y = 0, finish = 0) {
    turn(Array.from({ length: 15 }, (_, i): Ring => {
      const a = Math.PI * (i/14 - .5);
      return [z + r*Math.sin(a), r*Math.cos(a), x, y, undefined, finish];
    }), 24);
  }
  function block(x: number, y: number, z: number, w: number, d: number, h: number) {
    const ring = (height: number, scale: number): Ring =>
      [height, w*scale/Math.SQRT2, x, y, d*scale/Math.SQRT2];
    turn([ring(z,0),ring(z,1),ring(z+h-.008,1),ring(z+h,.88),ring(z+h,0)],4);
  }
  if (kind === "disc") {
    // The underside is the opposing colour, including its bevel.
    turn([[-.064,0],[-.064,.36,0,0,.36,1],[-.061,.39,0,0,.39,1],
      [-.044,.409,0,0,.409,1],[0,.41,0,0,.41,1],[.044,.409],
      [.061,.39],[.064,.36],[.066,0]],64);
  } else if (kind === "tile") {
    turn([[0,0],[0,.43],[.022,.46],[.112,.46],[.15,.425],
      [.15,.392],[.144,.379,0,0,.379,2],[.15,.365,0,0,.365,2],[.15,0]],8);
  } else {
    turn([[0,0],[0,.30],[.012,.326],[.027,.336],[.047,.337],[.061,.328],
      [.072,.308],[.08,.308],[.087,.321],[.102,.31],[.122,.27],
      [.129,.246],[.136,.25],[.15,.25],[.16,.236],[.169,.21]]);
    if (kind === "n") {
      // Swept neck, projecting muzzle, mane, ears and inset eyes.
      turn([[.15,.217],[.24,.206,.044,0,.163],[.39,.153,.098,0,.13],
        [.55,.163,.065,0,.119],[.66,.15,-.008,0,.112],[.73,.071,-.04,0,.07],[.74,0,-.04]]);
      turn([[.385,.049,-.239],[.412,.091,-.239,0,.079],[.48,.124,-.194,0,.087],
        [.57,.155,-.124,0,.114],[.667,.115,-.083,0,.105],[.71,0,-.06]]);
      // Tapered mane follows the back of the neck.
      for (let j=0; j<8; j++) {
        const t = j/7;
        ball(.285+t*.374,.055-.02*t,.226-.112*t*t,0);
      }
      for (const side of [-1,1]) {
        turn([[.65,.068,.012,side*.066,.044],[.792,.004,.063,side*.076]]);
        ball(.585,.022,-.134,side*.104,1);
        ball(.45,.013,-.308,side*.056,1);
      }
    } else if (kind === "r") {
      turn([[.155,.21],[.21,.187],[.4,.172],[.445,.186],[.455,.212],[.48,.216],[.51,.248],[.6,.248],[.61,.238],[.61,.146],[.566,.142],[.566,0]]);
      for (let i=0;i<8;i++) block(.19*Math.cos(i*tau/8),.19*Math.sin(i*tau/8),.59,.101,.101,.092);
    } else {
      const collar = kind === "p" ? .316 : .44;
      turn([[.158,.214],[.185,.174],[.21,.143],[collar-.073,.109],[collar-.03,.112],[collar,.144],
        [collar+.018,.193],[collar+.044,.19],[collar+.063,.126],[collar+.063,0]]);
      if (kind === "p") ball(.477,.152);
      if (kind === "b") {
        turn([[.486,.082],[.549,.157],[.61,.162],[.68,.125],[.779,0]]);
        ball(.768,.039);
      }
      if (kind === "q") {
        turn([[.49,.119],[.528,.132],[.555,.124],[.642,.17],[.704,.231],[.704,.185],[.636,0]]);
        for (let i=0;i<9;i++) ball(.733,.037,.213*Math.cos(i*tau/9),.213*Math.sin(i*tau/9));
        ball(.74,.083);
      }
      if (kind === "k") {
        turn([[.494,.135],[.59,.202],[.636,.187],[.67,.079],[.67,0]]);
        block(0,0,.65,.069,.07,.238);
        block(0,0,.752,.229,.072,.065);
      }
    }
  }
  return { vertices: new Float32Array(vertices), normals };
}
