import { Arrow, Ring, Scene, Tag, type Guide } from "@/features/perabel/guide/picture";
import { seatColor } from "@/features/perabel/shared/game-catalog";

/** A stick shows its flat side or its round one with the crosses. One flat side is marked for the step back. */
function Stick({ x, y, flat, marked, high = 96 }: { x: number; y: number; flat: boolean; marked?: boolean; high?: number }) {
  const w = high * 0.2, cross = (at: number) => `M${x - w * 0.22} ${y + at - w * 0.22}l${w * 0.44} ${w * 0.44}m0 ${-w * 0.44}l${-w * 0.44} ${w * 0.44}`;
  return <g><rect x={x - w / 2 + 2} y={y - high / 2 + 4} width={w} height={high} rx={w * 0.45} fill="#0005" /><rect x={x - w / 2} y={y - high / 2} width={w} height={high} rx={w * 0.45} fill={flat ? "#f6e2b4" : "#8a5226"} stroke="#4a2810" strokeWidth={2} />
    {!flat && <path d={[-0.28, 0, 0.28].map((at) => cross(at * high)).join("")} stroke="#2b1408" strokeWidth={3} strokeLinecap="round" />}
    {marked && <circle cx={x} cy={y} r={w * 0.24} fill="#c8281e" />}</g>;
}
const Throw = ({ x, y, flats, marked, high = 96 }: { x: number; y: number; flats: number; marked?: boolean; high?: number }) => <g>{[0, 1, 2, 3].map((i) => <Stick key={i} x={x + (i - 1.5) * high * 0.25} y={y} flat={i < flats} marked={marked && i === 0} high={high} />)}</g>;

const H = 138, CX = 320, CY = 170;
/** Where a spot of the board is, numbered as on the server: 0 is the start at the lower right. */
function at(spot: number): { x: number; y: number } {
  const step = 2 * H / 5, inner = H / 3, place = (x: number, y: number) => ({ x: CX + x, y: CY + y });
  if (spot === 22) return place(0, 0);
  if (spot <= 5) return place(H, H - spot * step);
  if (spot <= 10) return place(H - (spot - 5) * step, -H);
  if (spot <= 15) return place(-H, -H + (spot - 10) * step);
  if (spot < 20) return place(-H + (spot - 15) * step, H);
  const [sx, sy, far] = ({ 20: [1, -1, 2], 21: [1, -1, 1], 23: [-1, 1, 1], 24: [-1, 1, 2], 25: [-1, -1, 2], 26: [-1, -1, 1], 27: [1, 1, 1], 28: [1, 1, 2] } as Record<number, number[]>)[spot];
  return place(sx * far * inner, sy * far * inner);
}
const Board = () => <g><rect x={CX - H - 22} y={CY - H - 22} width={2 * H + 44} height={2 * H + 44} rx={16} fill="#f3dfb2" stroke="#7a4a22" strokeWidth={4} />
  <path d={`M${CX - H} ${CY - H}h${2 * H}v${2 * H}h${-2 * H}zl${2 * H} ${2 * H}M${CX + H} ${CY - H}l${-2 * H} ${2 * H}`} fill="none" stroke="#b98d55" strokeWidth={3} />
  {Array.from({ length: 29 }, (_, i) => { const big = [0, 5, 10, 15, 22].includes(i); return <circle key={i} cx={at(i).x} cy={at(i).y} r={big ? 15 : 9} fill={big ? "#c9793a" : "#fff8e6"} stroke="#7a4a22" strokeWidth={2.5} />; })}</g>;
const Piece = ({ x, y, seat, n }: { x: number; y: number; seat: number; n?: number }) => <g><circle cx={x + 2} cy={y + 4} r={17} fill="#0005" /><circle cx={x} cy={y} r={17} fill={seatColor(seat)} stroke="#fff" strokeWidth={3.5} />{n && <text x={x} y={y + 1} fontSize={20} fontWeight={900} fill="#fff" textAnchor="middle" dominantBaseline="central">{n}</text>}</g>;
/** A line along spots of the board. */
const Way = ({ spots, tone }: { spots: number[]; tone: string }) => <g>
  <path d={spots.slice(0, -1).map((spot, i) => `${i ? "L" : "M"}${at(spot).x} ${at(spot).y}`).join("")} fill="none" stroke={tone} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
  <Arrow from={[at(spots.at(-2)!).x, at(spots.at(-2)!).y]} to={[at(spots.at(-1)!).x, at(spots.at(-1)!).y]} tone={tone} width={8} /></g>;

const guide: Guide = { pages: [
  {
    title: ["윷을 던져 나온 만큼 가요", "Throw the sticks to move", "ユッを投げた分だけ進む"],
    text: ["평평한 면이 몇 개 나왔는지 세요. 도 1칸, 개 2칸, 걸 3칸, 윷 4칸, 모 5칸이에요. 윷과 모가 나오면 한 번 더 던져요.", "Count the flat sides: do 1, gae 2, geol 3, yut 4, and none at all is mo, 5 steps. Yut and mo give another throw.", "平らな面の数を数えます。ト1マス、ケ2マス、コル3マス、ユッ4マス、平らな面がないモは5マスです。ユッとモはもう一度投げます。"],
    Picture: () => <Scene cloth="green">{([["도", "Do", "ト"], ["개", "Gae", "ケ"], ["걸", "Geol", "コル"], ["윷", "Yut", "ユッ"], ["모", "Mo", "モ"]] as const).map((name, i) => <g key={i}><Throw x={72 + i * 124} y={112} flats={i < 4 ? i + 1 : 0} high={104} /><Tag x={72 + i * 124} y={204} say={name} size={26} /><Tag x={72 + i * 124} y={262} say={`+${i + 1}`} tone={i > 2 ? "gold" : "dark"} size={26} /></g>)}</Scene>,
  },
  {
    title: ["모서리에 멈추면 지름길", "Stop on a corner for a shortcut", "角に止まれば近道"],
    text: ["말은 오른쪽 아래에서 나와 위로 돌아요. 큰 모서리나 가운데에 딱 멈추면 다음에 안쪽 지름길로 갈 수 있어요.", "Pieces start at the lower right and go up and around. Stop exactly on a large corner or the centre, and the next move takes the short way inside.", "駒は右下から出て上へ回ります。大きな角か中央にちょうど止まると、次は内側の近道を進めます。"],
    Picture: () => <Scene cloth="green"><Board /><Way spots={[0, 1, 2, 3, 4, 5]} tone="#2f6fb4" /><Way spots={[5, 20, 21, 22]} tone="#d8402f" /><Way spots={[22, 27, 28, 0]} tone="#d8402f" /><Piece {...at(5)} seat={0} /><Tag x={546} y={at(0).y} say={["출발 · 도착", "Start · finish", "出発・到着"]} tone="gold" size={20} /></Scene>,
  },
  {
    title: ["잡으면 한 번 더", "Capture and throw again", "捕まえたらもう一度"],
    text: ["상대 말이 있는 자리에 멈추면 그 말은 처음으로 돌아가고, 나는 한 번 더 던져요. 윷이나 모로 잡았을 때는 더 던지지 않아요.", "Land on an opposing piece to send it back to the start and throw again. Capturing with a yut or mo gives no further throw.", "相手の駒がいる所に止まると、その駒は最初に戻り、自分はもう一度投げます。ユッやモで捕まえたときは追加で投げません。"],
    Picture: () => <Scene cloth="green"><path d="M60 170H580" stroke="#f3dfb2" strokeWidth={6} />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={100 + i * 110} cy={170} r={24} fill="#fff8e6" stroke="#7a4a22" strokeWidth={4} />)}<Ring x={430} y={170} r={34} /><g transform="translate(430 170) scale(1.4)"><Piece x={0} y={0} seat={1} /></g><g transform="translate(100 170) scale(1.4)"><Piece x={0} y={0} seat={0} /></g><Arrow from={[120, 138]} to={[412, 130]} bend={-60} /><Arrow from={[450, 204]} to={[572, 286]} bend={-20} tone="#8fd3ff" dashed /><Tag x={200} y={282} say={["한 번 더!", "Throw again!", "もう一度！"]} tone="gold" size={27} /></Scene>,
  },
  {
    title: ["우리 말은 업고 가요", "Carry your own pieces", "自分の駒は重ねて進む"],
    text: ["내 말이 있는 자리에 멈추면 업어서 한꺼번에 움직여요. 빠르지만 잡히면 모두 처음으로 돌아가요.", "Land on your own piece and they travel together. It is fast, but if they are caught all of them go back.", "自分の駒がいる所に止まると、重なって一緒に動きます。速いけれど、捕まると全部最初に戻ります。"],
    Picture: () => <Scene cloth="green"><g transform="translate(150 170) scale(1.9)"><Piece x={0} y={0} seat={0} /></g><Tag x={232} y={170} say="+" tone="dark" size={34} /><g transform="translate(314 170) scale(1.9)"><Piece x={0} y={0} seat={0} /></g><Arrow from={[372, 170]} to={[440, 170]} /><g transform="translate(510 180) scale(1.9)"><Piece x={0} y={0} seat={0} /><Piece x={0} y={-10} seat={0} n={2} /></g></Scene>,
  },
  {
    title: ["빽도는 한 칸 뒤로", "Back-do: one step back", "ペクトは一マス戻る"],
    text: ["빨간 점이 있는 윷가락 하나만 평평하게 나오면 빽도예요. 방 설정에서 끌 수 있어요.", "When only the stick with the red dot lies flat, you go back one step. The host can turn this off.", "赤い点のあるユッ一本だけが平らに出たらペクトです。部屋の設定でオフにできます。"],
    Picture: () => <Scene cloth="green"><Throw x={170} y={170} flats={1} marked high={170} />{[0, 1, 2].map((i) => <circle key={i} cx={370 + i * 90} cy={190} r={24} fill="#fff8e6" stroke="#7a4a22" strokeWidth={4} />)}<g transform="translate(460 190) scale(1.5)"><Piece x={0} y={0} seat={0} /></g><Arrow from={[452, 152]} to={[372, 156]} bend={-26} tone="#ff8a6b" /><Tag x={415} y={88} say="−1" tone="bad" size={30} /></Scene>,
  },
  {
    title: ["모든 말이 먼저 나면 승리", "Bring every piece home", "すべての駒が先に上がれば勝ち"],
    text: ["한 바퀴 돌아 출발점을 지나쳐야 말이 나요. 출발점에 딱 멈춘 말은 아직 난 것이 아니에요. 네 명이면 두 명씩 팀으로도 할 수 있어요.", "A piece is home once it passes the start again; stopping exactly on it is not enough yet. Four players can also play in teams of two.", "一周して出発点を通り過ぎると駒が上がります。出発点にちょうど止まっただけではまだです。四人なら二人ずつのチーム戦もできます。"],
    Picture: () => <Scene cloth="green"><Board /><Way spots={[15, 16, 17, 18, 19, 0]} tone="#2f6fb4" /><Arrow from={[at(0).x + 8, at(0).y]} to={[560, at(0).y]} tone="#ffd257" width={9} /><Piece {...at(17)} seat={0} /><g transform="translate(594 308)"><Piece x={0} y={-52} seat={0} /><Piece x={0} y={-94} seat={0} /><Piece x={0} y={-136} seat={0} /></g></Scene>,
  },
] };
export default guide;
