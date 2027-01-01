import { Arrow, Card, Cards, Person, Scene, Speech, Tag, type Guide, type Words } from "@/features/perabel/guide/picture";
import { tichuArt as art } from "@/features/perabel/games/tichu/tichu-art";

const SPARROW = 52, DOG = 53, PHOENIX = 54, DRAGON = 55;
/** Suits are jade, sword, pagoda and star. */
const of = (suit: number, rank: number) => suit * 13 + rank - 2;
const Set = ({ x, y, faces, name }: { x: number; y: number; faces: number[]; name: Words }) => <g><Cards x={x} y={y} faces={faces} art={art} w={62} step={faces.length > 4 ? 34 : 42} /><Tag x={x} y={y + 64} say={name} size={19} /></g>;

const guide: Guide = { pages: [
  {
    title: ["마주 앉은 둘이 한 팀", "Partners sit opposite", "向かい合う二人がチーム"],
    text: ["네 명이 두 팀으로 겨뤄요. 손에 든 카드를 먼저 모두 내고, 점수 카드를 모아 목표 점수에 먼저 닿으면 이겨요.", "Four players form two teams. Get rid of your cards first, collect the cards with points, and reach the target score before the other team.", "四人が二チームに分かれます。手札を先に出し切り、得点カードを集めて、先に目標点に着いたチームの勝ちです。"],
    Picture: () => <Scene cloth="red"><ellipse cx={320} cy={170} rx={180} ry={92} fill="#4d1c1b" stroke="#e9c27a" strokeWidth={4} /><Arrow from={[320, 170]} to={[320, 92]} /><Arrow from={[320, 170]} to={[320, 248]} /><Arrow from={[320, 170]} to={[184, 170]} tone="#8fd3ff" /><Arrow from={[320, 170]} to={[456, 170]} tone="#8fd3ff" /><Person x={320} y={52} seat={0} r={34} /><Person x={320} y={288} seat={0} r={34} /><Person x={136} y={170} seat={1} r={34} /><Person x={504} y={170} seat={1} r={34} /></Scene>,
  },
  {
    title: ["세 장을 나눠 줘요", "Pass three cards", "三枚を渡す"],
    text: ["카드 열네 장을 받으면 다른 세 사람에게 한 장씩 건네요. 우리 편에게는 좋은 카드를, 상대에게는 쓸모없는 카드를 주세요.", "After getting 14 cards, hand one to each other player: something good to your partner, something useless to your opponents.", "十四枚受け取ったら、ほかの三人に一枚ずつ渡します。味方には良いカードを、相手にはいらないカードを渡しましょう。"],
    Picture: () => <Scene cloth="red"><Person x={320} y={56} seat={0} r={34} /><Person x={90} y={110} seat={1} r={34} /><Person x={550} y={110} seat={1} r={34} /><Card x={320} y={216} art={art} face={of(3, 14)} w={92} /><Card x={196} y={230} art={art} face={of(0, 3)} w={92} turn={-10} /><Card x={444} y={230} art={art} face={of(2, 4)} w={92} turn={10} /><Arrow from={[320, 142]} to={[320, 96]} /><Arrow from={[158, 164]} to={[122, 136]} /><Arrow from={[482, 164]} to={[518, 136]} /></Scene>,
  },
  {
    title: ["같은 모양의 더 높은 조합", "Same kind, but higher", "同じ形のより強い組"],
    text: ["앞사람이 낸 것과 종류와 장수가 같고 더 높아야 낼 수 있어요. 낼 수 없거나 내기 싫으면 패스해요. 모두 패스하면 마지막에 낸 사람이 카드를 가져가요.", "Play the same kind with as many cards, only higher, or pass. When everyone passes, whoever played last takes the cards.", "前の人と同じ種類、同じ枚数で、より強い組だけ出せます。出せない、または出したくないときはパスします。全員がパスすると、最後に出した人がカードを取ります。"],
    Picture: () => <Scene cloth="red"><Set x={92} y={82} faces={[of(1, 9)]} name={["싱글", "Single", "シングル"]} /><Set x={250} y={82} faces={[of(0, 8), of(3, 8)]} name={["페어", "Pair", "ペア"]} /><Set x={450} y={82} faces={[of(0, 6), of(2, 6), of(3, 6)]} name={["트리플", "Three of a kind", "トリプル"]} /><Set x={116} y={242} faces={[of(0, 5), of(1, 5), of(2, 6), of(3, 6)]} name={["연속 페어", "Pairs in a row", "連続ペア"]} /><Set x={320} y={242} faces={[of(0, 11), of(1, 11), of(3, 11), of(2, 4), of(3, 4)]} name={["풀하우스", "Full house", "フルハウス"]} /><Set x={528} y={242} faces={[of(0, 5), of(2, 6), of(1, 7), of(3, 8), of(0, 9)]} name={["스트레이트 (5장 이상)", "Straight (5+)", "ストレート（5枚以上）"]} /></Scene>,
  },
  {
    title: ["폭탄은 모든 것을 이겨요", "A bomb beats everything", "爆弾は何にでも勝つ"],
    text: ["같은 숫자 네 장이나 같은 무늬로 이어진 다섯 장 이상이 폭탄이에요. 내 차례가 아니어도 낼 수 있고, 더 센 폭탄만 이길 수 있어요.", "Four of a kind, or five or more in a row of one suit. You may play it even out of turn, and only a stronger bomb beats it.", "同じ数字四枚、または同じマークで続く五枚以上が爆弾です。自分の番でなくても出せて、より強い爆弾だけが勝てます。"],
    Picture: () => <Scene cloth="red"><Cards x={160} y={170} faces={[of(0, 7), of(1, 7), of(2, 7), of(3, 7)]} art={art} w={98} step={54} glow={[0, 1, 2, 3]} /><Cards x={474} y={170} faces={[3, 4, 5, 6, 7].map((n) => of(2, n))} art={art} w={98} step={46} glow={[0, 1, 2, 3, 4]} /></Scene>,
  },
  {
    title: ["특별한 카드 네 장", "Four special cards", "四枚の特別なカード"],
    text: ["참새를 가진 사람이 시작하고, 참새를 내며 원하는 숫자를 부를 수 있어요. 개는 차례를 우리 편에게 넘겨요. 봉황은 아무 카드나 대신하고, 용은 가장 높은 싱글이에요. 용으로 딴 카드는 상대에게 줘요.", "The Sparrow starts and may ask for a number. The Dog hands the lead to your partner. The Phoenix stands in for any card. The Dragon is the highest single, but the cards it wins go to an opponent.", "雀を持つ人から始め、雀を出すときに欲しい数字を言えます。犬は味方に番を渡します。鳳凰はどのカードの代わりにもなり、龍は最強のシングルです。龍で取ったカードは相手に渡します。"],
    Picture: () => <Scene cloth="red"><Cards x={320} y={170} faces={[SPARROW, DOG, PHOENIX, DRAGON]} art={art} w={130} step={150} /></Scene>,
  },
  {
    title: ["점수가 있는 카드", "Cards with points", "得点のあるカード"],
    text: ["5는 5점, 10과 K는 10점, 용은 25점, 봉황은 −25점이에요. 한 팀이 1등과 2등을 모두 하면 카드와 상관없이 200점을 받아요.", "A 5 is worth 5, a 10 or king 10, the Dragon 25 and the Phoenix −25. If partners finish first and second, they get 200 instead.", "5は5点、10とKは10点、龍は25点、鳳凰は−25点です。一チームが1位と2位を取ると、カードに関係なく200点です。"],
    Picture: () => <Scene cloth="red"><Cards x={320} y={140} faces={[of(3, 5), of(0, 10), of(2, 13), DRAGON, PHOENIX]} art={art} w={104} step={122} />{["5", "10", "10", "25", "−25"].map((say, i) => <Tag key={i} x={76 + i * 122} y={262} say={say} tone={i === 4 ? "bad" : "gold"} size={30} />)}</Scene>,
  },
  {
    title: ["1등을 걸고 티츄!", "Bet on finishing first", "1位を賭けてティチュー！"],
    text: ["첫 카드를 내기 전에 티츄를 부르면 100점, 여덟 장만 보고 라지 티츄를 부르면 200점을 걸어요. 1등으로 나가면 얻고, 아니면 잃어요.", "Call Tichu before your first card to stake 100, or Grand Tichu after only eight cards to stake 200. Finish first to win them; otherwise you lose them.", "最初のカードを出す前にティチューを宣言すると100点、八枚だけ見てラージティチューを宣言すると200点を賭けます。1位で上がれば得点、そうでなければ失点です。"],
    Picture: () => <Scene cloth="red"><Person x={180} y={214} seat={0} r={50} crown /><Speech x={180} y={88} say={["티츄!", "Tichu!", "ティチュー！"]} /><Tag x={180} y={298} say="±100" tone="gold" size={28} /><Person x={460} y={214} seat={1} r={50} /><Speech x={460} y={88} say={["라지 티츄!", "Grand Tichu!", "ラージティチュー！"]} /><Tag x={460} y={298} say="±200" tone="gold" size={28} /></Scene>,
  },
] };
export default guide;
