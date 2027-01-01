import { Arrow, Scene, Tag, useSay, type Guide, type Words } from "@/features/perabel/guide/picture";
import { BLOCK_COLORS } from "@/features/perabel/solo/blocks/block-engine";

type Look = { x: number; y: number; rows: string[]; size?: number; faint?: boolean };
/** A digit names the colour of a cell, anything else is empty. */
const Blocks = ({ x, y, rows, size = 26, faint }: Look) => <g opacity={faint ? 0.35 : 1}>{rows.flatMap((row, j) => [...row].map((cell, i) => /\d/.test(cell) && <g key={`${i} ${j}`}>
  <rect x={x + i * size + 1} y={y + j * size + 1} width={size - 2} height={size - 2} rx={size * 0.2} fill={BLOCK_COLORS[Number(cell) - 1]} /><rect x={x + i * size + 4} y={y + j * size + 3.5} width={size - 8} height={size * 0.24} rx={size * 0.12} fill="#fff8" /></g>))}</g>;
const Well = ({ x, y, cols, rows, size = 26 }: { x: number; y: number; cols: number; rows: number; size?: number }) => <rect x={x - 5} y={y - 5} width={cols * size + 10} height={rows * size + 10} rx={10} fill="#070a1ccc" stroke="#8fa3ff" strokeWidth={4} />;
const Key = ({ x, y, say, name }: { x: number; y: number; say: string; name: Words }) => <g><rect x={x - 62} y={y - 20} width={Math.max(46, say.length * 15 + 20)} height={42} rx={9} fill="#dfe5fb" stroke="#8fa3ff" strokeWidth={3} /><text x={x - 62 + Math.max(46, say.length * 15 + 20) / 2} y={y + 1} fontSize={22} fontWeight={800} fill="#1c2452" textAnchor="middle" dominantBaseline="central">{say}</text><Label x={x - 50 + Math.max(46, say.length * 15 + 20)} y={y} say={name} /></g>;
function Label({ x, y, say }: { x: number; y: number; say: Words }) {
  const pick = useSay();
  return <text x={x} y={y + 1} fontSize={23} fontWeight={700} fill="#fff" dominantBaseline="central">{pick(say)}</text>;
}

const guide: Guide = { pages: [
  {
    title: ["한 줄을 꽉 채우면 사라져요", "Fill a row to clear it", "一列そろえると消える"],
    text: ["내려오는 블록을 옮기고 돌려 빈틈없이 쌓아요. 가로 한 줄이 가득 차면 지워져요. 새 블록이 나올 자리가 막히면 끝나요.", "Move and turn the falling blocks so that they leave no gaps. A full row disappears. The game ends when a new block has no room to appear.", "落ちてくるブロックを動かして回し、すき間なく積みます。横一列が埋まると消えます。新しいブロックの出る場所がふさがると終わりです。"],
    Picture: () => <Scene cloth="night"><Well x={190} y={24} cols={10} rows={11} /><Blocks x={190} y={24} rows={["", "....1", "....1", "....1", "....1", "", "", "", "3355.77226", "3355.72266", "4444.77776"]} /><Blocks x={190} y={24} faint rows={["", "", "", "", "", "", "", "....1", "....1", "....1", "....1"]} /><Arrow from={[307, 142]} to={[307, 196]} width={6} /></Scene>,
  },
  {
    title: ["기본 조작", "Controls", "基本操作"],
    text: ["PC의 처음 키예요. 설정의 키 설정에서 바꿀 수 있고, 폰에서는 화면 아래 버튼을 써요.", "These are the keys a computer starts with; change them under Settings, Keys. On a phone use the buttons below the board.", "PCの最初のキーです。設定のキー設定で変えられます。スマホでは画面下のボタンを使います。"],
    Picture: () => <Scene cloth="night"><Key x={110} y={60} say="← →" name={["이동", "Move", "移動"]} /><Key x={110} y={134} say="↓" name={["빨리 내리기", "Soft drop", "速く下ろす"]} /><Key x={110} y={208} say="Space" name={["바로 떨어뜨리기", "Hard drop", "一気に落とす"]} /><Key x={110} y={282} say="C" name={["홀드", "Hold", "ホールド"]} /><Key x={420} y={60} say="↑" name={["오른쪽 회전", "Turn right", "右回転"]} /><Key x={420} y={134} say="Z" name={["왼쪽 회전", "Turn left", "左回転"]} /><Key x={420} y={208} say="A" name={["반 바퀴 회전", "Half turn", "180度回転"]} /><Key x={420} y={282} say="Esc" name={["메뉴", "Menu", "メニュー"]} /></Scene>,
  },
  {
    title: ["홀드와 다음 블록", "Hold and next", "ホールドと次のブロック"],
    text: ["지금 쓰기 싫은 블록은 홀드에 넣었다가 나중에 꺼내세요. 다음에 나올 블록을 보고 자리를 미리 비워 두면 좋아요.", "Put a block you cannot use now on hold and take it back later. Watch the next blocks and keep a place ready for them.", "今使いたくないブロックはホールドに入れ、あとで取り出しましょう。次のブロックを見て場所を空けておくと便利です。"],
    Picture: () => <Scene cloth="night"><Well x={216} y={38} cols={8} rows={10} /><Blocks x={216} y={38} rows={["", "...3", "..333", "", "", "", "", "55.77.22", "557.7226", "4447.666"]} /><Well x={62} y={74} cols={4} rows={2} /><Blocks x={62} y={87} rows={["1111"]} /><Tag x={114} y={44} say={["홀드", "Hold", "ホールド"]} size={20} /><Arrow from={[204, 118]} to={[178, 104]} width={5} /><Well x={478} y={74} cols={4} rows={9} /><Blocks x={491} y={87} rows={["22", "22", "", "..5", "555", "", "4", "444"]} /><Tag x={530} y={44} say={["다음", "Next", "次"]} size={20} /></Scene>,
  },
  {
    title: ["한꺼번에 지울수록 고득점", "Clear more at once", "まとめて消すほど高得点"],
    text: ["긴 블록으로 네 줄을 한 번에 지우면 점수가 커요. 쉬지 않고 이어 지우는 콤보, T 블록을 틈에 돌려 넣는 T스핀, 판을 완전히 비우는 퍼펙트 클리어도 노려 보세요.", "Four rows at once with the long block score high. Also try combos without a break, T-spins that turn a T into a gap, and perfect clears that empty the board.", "長いブロックで四列を一度に消すと高得点です。続けて消すコンボ、Tブロックをすき間に回し入れるTスピン、盤を空にするパーフェクトクリアも狙いましょう。"],
    Picture: () => <Scene cloth="night"><Well x={60} y={60} cols={8} rows={8} /><Blocks x={60} y={60} rows={["1", "1", "1", "1", "5533772", "5533722", "4466722", "4446622"].map((row, i) => (i < 4 ? "......." : "") + row)} /><Tag x={164} y={302} say={["네 줄", "Four rows", "四列"]} tone="gold" /><Well x={368} y={60} cols={8} rows={8} /><Blocks x={368} y={60} rows={["", "", "", "", "44", "4...6622", "55333622", "5553..22"]} /><Arrow from={[440, 128]} to={[486, 150]} bend={-24} width={6} /><Tag x={472} y={302} say={["T스핀", "T-spin", "Tスピン"]} tone="gold" /></Scene>,
  },
  {
    title: ["네 가지 모드", "Four modes", "四つのモード"],
    text: ["마라톤은 점점 빨라지며 끝없이, 스프린트는 정한 줄을 가장 빨리, 디그는 아래의 장애물을 파내며, 블리츠는 정한 시간 안에 점수를 겨뤄요. 로그인하면 랭킹에 기록돼요.", "Marathon goes on and gets faster, Sprint is a race to clear a set number of rows, Dig clears rubble from below, and Blitz is for points against the clock. Sign in to enter the ranking.", "マラソンは速くなりながら終わりなく、スプリントは決めた列数を最速で、ディグは下の障害物を掘り、ブリッツは制限時間内の点数を競います。ログインするとランキングに記録されます。"],
    Picture: () => <Scene cloth="night">{([["∞", ["마라톤", "Marathon", "マラソン"], 0], ["20 · 40 · 100", ["스프린트", "Sprint", "スプリント"], 1], ["100", ["디그", "Dig", "ディグ"], 4], ["1 · 2 · 5 min", ["블리츠", "Blitz", "ブリッツ"], 2]] as [string, Words, number][]).map(([much, name, color], i) => { const x = 170 + i % 2 * 300, y = 92 + Math.floor(i / 2) * 156; return <g key={i}><rect x={x - 136} y={y - 64} width={272} height={130} rx={18} fill="#0d1233" stroke={BLOCK_COLORS[color]} strokeWidth={5} /><text x={x} y={y - 16} fontSize={34} fontWeight={900} fill={BLOCK_COLORS[color]} textAnchor="middle" dominantBaseline="central">{much}</text><Tag x={x} y={y + 34} say={name} /></g>; })}</Scene>,
  },
] };
export default guide;
