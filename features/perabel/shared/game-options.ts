import type { GameType, OptionValue, GameOptions } from "@/features/perabel/shared/types";

/** One setting of a game. A pair of `true` and `false` is shown as a switch, anything else as a list. */
export type GameOption = {
  key: string;
  label: string;
  note?: string;
  choices: [value: OptionValue, label: string][];
  default: OptionValue;
};
const flag = (key: string, label: string, value: boolean, note?: string, names: [string, string] = ["사용", "사용 안 함"]): GameOption =>
  ({ key, label, note, choices: [[true, names[0]], [false, names[1]]], default: value });
const pick = (key: string, label: string, value: OptionValue, choices: [OptionValue, string][], note?: string): GameOption =>
  ({ key, label, note, choices, default: value });

const seating = pick("seating", "자리 배정", "seat", [["seat", "앉은 자리대로"], ["random", "시작할 때 무작위"]]);
const undo = flag("undo", "무르기 허용", true, undefined, ["허용", "미허용"]);

/** Only for games with hidden hands. The server sends the hands to spectators, never to the players. */
const openHands = flag("openHands", "관전자에게 패 공개", false, "관전자가 모든 참가자의 패를 볼 수 있어요. 참가자끼리는 보이지 않아요.", ["공개", "비공개"]);

/** Keep the keys and values in step with `src/games/game-options.ts` of the backend. */
export const GAME_OPTIONS: Record<GameType, GameOption[]> = {
  gomoku: [seating],
  go: [undo, seating],
  janggi: [undo, seating],
  chess: [undo, seating],
  othello: [undo, seating],
  yacht: [
    pick("rules", "점수 방식", "yacht", [["yacht", "야추"], ["yahtzee", "야찌"]], "야찌는 트리플이 있고 풀하우스와 스트레이트 점수가 고정돼요."),
    pick("rolls", "굴리는 횟수", 3, [[2, "2번"], [3, "3번"], [4, "4번"]]),
    flag("bonus", "윗단 보너스", true, "1~6 족보의 합이 63점 이상이면 35점을 더 받아요."),
    seating,
  ],
  skullking: [
    pick("rounds", "라운드 수", 10, [[5, "5라운드"], [7, "7라운드"], [10, "10라운드"]]),
    pick("scoring", "점수 계산", "classic", [["classic", "기본"], ["rascal", "라스칼"]], "라스칼은 예상이 한 번 빗나가도 절반을 받아요."),
    flag("expansion", "추가 카드", false, "크라켄, 흰 고래, 보물 카드를 섞어요."),
    openHands,
    seating,
  ],
  tichu: [
    pick("target", "목표 점수", 1000, [[300, "300점"], [500, "500점"], [1000, "1000점"]]),
    flag("grand", "라지 티츄", true, "카드 8장을 받았을 때 200점을 걸 수 있어요."),
    openHands,
    seating,
  ],
  mahjong: [
    pick("length", "대국 길이", "east", [["east", "동풍전"], ["south", "반장전"]]),
    pick("start", "시작 점수", 25000, [[25000, "25,000점"], [30000, "30,000점"], [35000, "35,000점"]]),
    flag("reds", "적도라", true, "붉은 5 세 장을 도라로 셉니다."),
    flag("openTanyao", "쿠이탕", true, "운 상태의 탕야오를 인정해요."),
    flag("bust", "토비 종료", true, "점수가 0점 아래로 내려가면 바로 끝나요."),
    openHands,
    seating,
  ],
  yutnori: [
    pick("pieces", "말 개수", 4, [[2, "2개"], [3, "3개"], [4, "4개"]]),
    flag("teams", "팀전", false, "4명이 1·3번과 2·4번 두 편으로 겨뤄요."),
    flag("backDo", "빽도", true, "표시된 윷가락만 뒤집히면 한 칸 뒤로 가요."),
    flag("nak", "낙", false, "가끔 윷가락이 판 밖으로 떨어져요."),
    seating,
  ],
  mighty: [
    pick("rounds", "판 수", 5, [[3, "3판"], [5, "5판"], [10, "10판"]]),
    pick("minBid", "최소 공약", 13, [[12, "12장"], [13, "13장"], [14, "14장"]]),
    flag("misdeal", "딜미스", true, "점수 카드가 거의 없는 패는 다시 돌릴 수 있어요."),
    openHands,
    seating,
  ],
  dixit: [
    pick("target", "목표 점수", 30, [[15, "15점"], [20, "20점"], [30, "30점"]]),
    pick("hand", "손패", 6, [[5, "5장"], [6, "6장"], [7, "7장"]]),
    openHands,
    seating,
  ],
  quoridor: [
    pick("size", "판 크기", 9, [[7, "7 × 7"], [9, "9 × 9"], [11, "11 × 11"]]),
    pick("walls", "벽 개수", 20, [[12, "12개"], [16, "16개"], [20, "20개"], [24, "24개"]], "모두 합친 개수예요. 참가자가 똑같이 나눠 가져요."),
    seating,
  ],
};
export const isSwitch = (option: GameOption) => typeof option.default === "boolean";
export const optionValue = (option: GameOption, options: GameOptions | undefined): OptionValue => {
  const value = options?.[option.key];
  return option.choices.some(([known]) => known === value) ? value! : option.default;
};
export const optionLabel = (option: GameOption, options: GameOptions | undefined) => {
  const value = optionValue(option, options);
  return option.choices.find(([known]) => known === value)![1];
};
/** Reads the fields drawn by `GameOptionFields`. */
export function readOptionForm(type: GameType, data: Pick<FormData, "get">): GameOptions {
  return Object.fromEntries(GAME_OPTIONS[type].map((option) => {
    const sent = data.get(`option-${option.key}`);
    if (isSwitch(option)) return [option.key, sent === "on"];
    return [option.key, (option.choices.find(([value]) => String(value) === sent) ?? [option.default])[0]];
  }));
}
