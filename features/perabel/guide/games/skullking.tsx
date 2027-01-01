import { Arrow, Card, Cards, Mark, Person, Scene, Speech, Tag, type Guide } from "@/features/perabel/guide/picture";
import { skullArt } from "@/features/perabel/games/skullking/skull-art";
import { useLanguage } from "@/features/i18n/language-provider";

const useArt = () => skullArt(useLanguage().locale);
const red = (n: number) => n - 1, blue = (n: number) => 13 + n, yellow = (n: number) => 27 + n, black = (n: number) => 41 + n;
const FLAG = 56, PIRATE = 61, TIGRESS = 66, MERMAID = 67, KING = 69, LOOT = 70, KRAKEN = 72, WHALE = 73;

const guide: Guide = {
  credit: ["카드 문양은 game-icons.net(CC BY 3.0)의 그림을 바탕으로 만들었어요.", "The signs on the cards are based on pictures from game-icons.net (CC BY 3.0).", "カードの模様は game-icons.net（CC BY 3.0）の絵をもとに作りました。"],
  pages: [
    {
      title: ["몇 번 이길지 맞히는 게임", "Predict how often you win", "何回勝つかを当てるゲーム"],
      text: ["라운드마다 받는 카드가 한 장씩 늘어요. 카드를 보고 이번 라운드에 몇 번 이길지 모두 동시에 정해요.", "Each round you get one card more. Look at your hand, and everybody predicts at the same time how many tricks they will win.", "ラウンドごとに手札が一枚ずつ増えます。手札を見て、このラウンドで何回勝つかを全員同時に決めます。"],
      Picture: function Picture() { const art = useArt(); return <Scene cloth="navy"><Cards x={200} y={190} faces={[red(4), PIRATE, black(12)]} art={art} w={112} step={92} /><Person x={490} y={216} seat={1} r={56} /><Speech x={490} y={100} say={["2번!", "Two!", "2回！"]} /></Scene>; },
    },
    {
      title: ["처음 낸 색을 따라 내요", "Follow the colour that was led", "最初の色に合わせて出す"],
      text: ["처음 낸 색이 손에 있으면 같은 색을 내야 해요. 그 색 가운데 가장 큰 숫자가 이겨요. 특수 카드는 언제든지 낼 수 있어요.", "If you hold the colour that was led, you must play it, and its highest number wins. Special cards may be played at any time.", "最初に出た色を持っていれば、同じ色を出します。その色で一番大きい数字が勝ちます。特殊カードはいつでも出せます。"],
      Picture: function Picture() { const art = useArt(); return <Scene cloth="navy"><Cards x={320} y={92} faces={[blue(5), blue(11), blue(8)]} art={art} w={96} step={112} glow={[1]} /><Cards x={320} y={264} faces={[red(13), blue(3), yellow(9), KING]} art={art} w={96} step={108} dim={[0, 2]} /><Mark x={266} y={206} ok size={18} /><Mark x={482} y={206} ok size={18} /></Scene>; },
    },
    {
      title: ["검정은 다른 색을 이겨요", "Black beats every colour", "黒はほかの色に勝つ"],
      text: ["검정은 으뜸패라 숫자가 작아도 빨강, 파랑, 노랑을 이겨요. 백기는 항상 져서, 이기고 싶지 않을 때 내기 좋아요.", "Black is trump: even a low one beats red, blue and yellow. A white flag always loses, which helps when you do not want the trick.", "黒は切り札なので、数字が小さくても赤、青、黄に勝ちます。白旗は必ず負けるので、勝ちたくないときに便利です。"],
      Picture: function Picture() { const art = useArt(); return <Scene cloth="navy"><Card x={110} y={170} art={art} face={black(2)} w={120} glow /><Tag x={212} y={170} say="&gt;" tone="gold" size={34} /><Cards x={345} y={170} faces={[red(14), blue(13), yellow(14)]} art={art} w={100} step={62} /><Tag x={480} y={170} say="&gt;" tone="gold" size={34} /><Card x={570} y={170} art={art} face={FLAG} w={106} /></Scene>; },
    },
    {
      title: ["해적, 스컬킹, 인어", "Pirate, Skull King, mermaid", "海賊、スカルキング、人魚"],
      text: ["셋 다 숫자를 이겨요. 해적은 인어를, 스컬킹은 해적을, 인어는 스컬킹을 이겨요. 셋이 함께 나오면 인어가 이겨요.", "All three beat numbers. Pirates beat mermaids, the Skull King beats pirates, and a mermaid beats the Skull King. If all three are out, the mermaid wins.", "三つとも数字に勝ちます。海賊は人魚に、スカルキングは海賊に、人魚はスカルキングに勝ちます。三つそろったら人魚の勝ちです。"],
      Picture: function Picture() { const art = useArt(); return <Scene cloth="navy"><Card x={320} y={88} art={art} face={KING} w={104} /><Card x={130} y={238} art={art} face={MERMAID} w={104} /><Card x={510} y={238} art={art} face={PIRATE} w={104} /><Arrow from={[386, 96]} to={[500, 152]} bend={-24} /><Arrow from={[440, 250]} to={[200, 250]} /><Arrow from={[140, 152]} to={[254, 96]} bend={-24} /></Scene>; },
    },
    {
      title: ["티그리스는 둘 중 하나", "The Tigress is either one", "ティグリスはどちらかに"],
      text: ["낼 때 해적이 될지 백기가 될지 골라요. 이기고 싶으면 해적, 피하고 싶으면 백기예요.", "When you play her, choose pirate or white flag: pirate to win, flag to slip away.", "出すときに海賊か白旗かを選びます。勝ちたいなら海賊、避けたいなら白旗です。"],
      Picture: function Picture() { const art = useArt(); return <Scene cloth="navy"><Card x={150} y={170} art={art} face={TIGRESS} w={132} /><Arrow from={[236, 140]} to={[354, 120]} bend={-16} /><Arrow from={[236, 200]} to={[474, 236]} bend={22} /><Card x={416} y={140} art={art} face={`${TIGRESS}/pirate`} w={108} /><Card x={548} y={200} art={art} face={`${TIGRESS}/escape`} w={108} /></Scene>; },
    },
    {
      title: ["정확히 맞혀야 점수", "Only an exact guess scores", "ぴったり当てると得点"],
      text: ["맞히면 1승마다 20점, 빗나가면 차이마다 10점을 잃어요. 0번을 예상하면 카드 수의 10배를 걸어요. 라스칼 방식은 방 설정에서 고를 수 있어요.", "An exact guess earns 20 per win; otherwise you lose 10 for each one you are off. Predicting 0 stakes 10 per card dealt. The host can choose Rascal scoring instead.", "当たれば1勝につき20点、外れると差1につき10点を失います。0回の予想は配られた枚数の10倍を賭けます。ラスカル方式は部屋の設定で選べます。"],
      Picture: () => <Scene cloth="navy">{([["2", "2", "+40", true], ["2", "4", "−20", false], ["0", "0", "+50", true]] as const).map(([bid, won, points, ok], i) => <g key={i}><Tag x={170} y={102 + i * 84} say={bid} size={34} /><Arrow from={[222, 102 + i * 84]} to={[298, 102 + i * 84]} /><Tag x={350} y={102 + i * 84} say={won} size={34} /><Mark x={432} y={102 + i * 84} ok={ok} /><Tag x={536} y={102 + i * 84} say={points} tone={ok ? "gold" : "bad"} size={32} /></g>)}<Tag x={170} y={36} say={["예상", "Guess", "予想"]} tone="dark" /><Tag x={350} y={36} say={["실제", "Won", "実際"]} tone="dark" /><Tag x={80} y={270} say={["5장", "5 cards", "5枚"]} tone="dark" size={18} /></Scene>,
    },
    {
      title: ["맞혔을 때 받는 보너스", "Bonuses for an exact guess", "当てたときのボーナス"],
      text: ["색깔 14를 따면 10점, 검정 14는 20점이에요. 해적으로 인어를 잡으면 20점, 스컬킹으로 해적을 잡으면 30점, 인어로 스컬킹을 잡으면 40점이에요.", "Winning a coloured 14 gives 10, the black one 20. A pirate taking a mermaid gives 20, the Skull King taking a pirate 30, a mermaid taking the Skull King 40.", "色の14を取ると10点、黒の14は20点です。海賊で人魚を取ると20点、スカルキングで海賊を取ると30点、人魚でスカルキングを取ると40点です。"],
      Picture: function Picture() { const art = useArt(); const two = (x: number, a: number, b: number, say: string) => <g><Card x={x + 30} y={96} art={art} face={b} w={82} turn={9} /><Card x={x - 26} y={104} art={art} face={a} w={82} turn={-7} /><Tag x={x} y={186} say={say} tone="gold" size={25} /></g>; return <Scene cloth="navy">{two(110, PIRATE, MERMAID, "+20")}{two(320, KING, PIRATE + 1, "+30")}{two(530, MERMAID, KING, "+40")}<Card x={180} y={274} art={art} face={yellow(14)} w={70} /><Tag x={264} y={274} say="+10" tone="gold" size={25} /><Card x={410} y={274} art={art} face={black(14)} w={70} /><Tag x={494} y={274} say="+20" tone="gold" size={25} /></Scene>; },
    },
    {
      title: ["추가 카드", "Expansion cards", "追加カード"],
      text: ["방 설정에서 켤 수 있어요. 크라켄은 그 판을 무효로 만들고, 흰 고래가 나오면 색과 상관없이 가장 큰 숫자가 이겨요. 보물은 낸 사람과 딴 사람이 둘 다 예상을 맞히면 20점씩 줘요.", "The host can add them. The Kraken cancels the trick; with the White Whale the highest number of any colour wins. Loot gives 20 to both its player and the winner of the trick if both guess right.", "部屋の設定で加えられます。クラーケンはその回を無効にし、白クジラが出ると色に関係なく一番大きい数字が勝ちます。宝は、出した人と取った人の両方が予想を当てると20点ずつもらえます。"],
      Picture: function Picture() { const art = useArt(); return <Scene cloth="navy"><Cards x={320} y={170} faces={[KRAKEN, WHALE, LOOT]} art={art} w={150} step={186} /></Scene>; },
    },
    {
      title: ["카드 내는 법", "How to play a card", "カードの出し方"],
      text: ["카드를 누르면 올라오고, 한 번 더 누르거나 위로 끌어 올리면 내요. 가운데 화살표가 누구 차례인지 알려 줘요. 먼저 시작하는 사람은 라운드마다 바뀌어요.", "Tap a card to raise it, then tap again or drag it up to play. The arrow in the middle shows whose turn it is. Another player starts each round.", "カードを押すと上がり、もう一度押すか上へ引くと出せます。中央の矢印が誰の番かを示します。最初に出す人はラウンドごとに変わります。"],
      Picture: function Picture() { const art = useArt(); return <Scene cloth="navy"><Cards x={320} y={276} faces={[red(7), blue(12), 0, yellow(6), FLAG + 1]} art={art} w={100} step={96} dim={[2]} /><Card x={320} y={200} art={art} face={PIRATE + 2} w={112} glow /><Arrow from={[420, 190]} to={[420, 60]} /><Person x={320} y={56} seat={2} r={34} /></Scene>; },
    },
  ],
};
export default guide;
