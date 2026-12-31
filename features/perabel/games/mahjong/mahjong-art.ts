import { felt, icon, rounded, SERIF, write, type Art, type Ctx } from "@/features/perabel/games/table-game/paint";

export const kindOf = (tile: number) => tile >> 2;
const RED = [16, 52, 88];
const NUMBERS = "一二三四五六七八九", HONORS = ["東", "南", "西", "北", "", "發", "中"];
const HONOR_NAMES = ["동", "남", "서", "북", "백", "발", "중"], SUIT_NAMES = ["만", "통", "삭"];
export const kindName = (kind: number) => kind >= 27 ? HONOR_NAMES[kind - 27] : `${kind % 9 + 1}${SUIT_NAMES[Math.floor(kind / 9)]}`;
export const tileName = (tile: number) => `${RED.includes(tile) ? "적" : ""}${kindName(kindOf(tile))}`;

/** Places of circles and sticks on a grid of 3 x 4, given as column and row. */
const SPREAD: [number, number][][] = [
  [[1, 1.5]], [[1, 0.4], [1, 2.6]], [[0.1, 0.2], [1, 1.5], [1.9, 2.8]], [[0.3, 0.4], [1.7, 0.4], [0.3, 2.6], [1.7, 2.6]],
  [[0.1, 0.3], [1.9, 0.3], [1, 1.5], [0.1, 2.7], [1.9, 2.7]], [[0.4, 0.1], [1.6, 0.1], [0.4, 1.6], [1.6, 1.6], [0.4, 2.8], [1.6, 2.8]],
  [[0, 0], [1, 0.4], [2, 0.8], [0.4, 1.9], [1.6, 1.9], [0.4, 3], [1.6, 3]], [[0.4, 0], [1.6, 0], [0.4, 1], [1.6, 1], [0.4, 2], [1.6, 2], [0.4, 3], [1.6, 3]],
  [[0, 0.1], [1, 0.1], [2, 0.1], [0, 1.5], [1, 1.5], [2, 1.5], [0, 2.9], [1, 2.9], [2, 2.9]],
];
function paintTile(c: Ctx, tile: number, height: number) {
  const kind = kindOf(tile), n = kind % 9, red = RED.includes(tile), middle = height / 2;
  const at = ([column, row]: [number, number]): [number, number] => [23 + column * 27, height * 0.2 + row * height * 0.205];
  if (kind >= 27) {
    const honor = kind - 27;
    if (honor === 4) {
      c.strokeStyle = "#2b5fa0"; c.lineWidth = 5; rounded(c, 20, height * 0.17, 60, height * 0.66, 6); c.stroke();
      c.lineWidth = 2; rounded(c, 28, height * 0.23, 44, height * 0.54, 4); c.stroke();
    } else write(c, HONORS[honor], 50, middle + 4, 78, { color: honor === 5 ? "#1d7a45" : honor === 6 ? "#c0291f" : "#1f2937", font: SERIF, weight: 900 });
    return;
  }
  const suit = Math.floor(kind / 9);
  // A small number in the corner helps on a phone, where nine circles are hard to count.
  write(c, String(n + 1), 87, 16, 21, { color: red ? "#d0271d" : "#7b7a70", weight: 800 });
  if (suit === 0) {
    write(c, NUMBERS[n], 50, height * 0.31, 50, { color: red ? "#d0271d" : "#1f2937", font: SERIF, weight: 900 });
    write(c, "萬", 50, height * 0.71, 52, { color: "#c0291f", font: SERIF, weight: 900 });
  } else if (suit === 1) for (const place of SPREAD[n]) {
    const [x, y] = at(place), r = n === 0 ? 34 : n < 5 ? 14 : 11.5, color = red ? "#d0271d" : n === 0 ? "#c0291f" : (place[1] > 1.4 ? "#1d7a45" : "#2b5fa0");
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = color; c.fill();
    c.beginPath(); c.arc(x, y, r * 0.62, 0, 7); c.strokeStyle = "#fdf8ea"; c.lineWidth = r * 0.16; c.stroke();
    c.beginPath(); c.arc(x, y, r * 0.24, 0, 7); c.fillStyle = "#fdf8ea"; c.fill();
  } else if (n === 0) icon(c, "bird", 50, middle, 72, { stroke: "#1d7a45", fill: "#1d7a4533", width: 1.7 });
  else for (const place of SPREAD[n]) {
    const [x, y] = at(place), long = n < 3 ? 38 : 25;
    rounded(c, x - 5, y - long / 2, 10, long, 5);
    c.fillStyle = red ? "#d0271d" : place[0] === 1 ? "#c0291f" : "#1d7a45";
    c.fill();
    c.fillStyle = "#fdf8ea88";
    c.fillRect(x - 5, y - 1.2, 10, 2.4);
  }
}
export const mahjongArt: Art = {
  ground(c, _, height) {
    felt(c, "#1f6a5b", "#0c352f", "#e8d59a33", height);
    rounded(c, 360, height / 2 - 140, 280, 280, 18);
    c.fillStyle = "#0d2622";
    c.fill();
    c.strokeStyle = "#c9a45c";
    c.lineWidth = 4;
    c.stroke();
  },
  face(c, face, height) {
    rounded(c, 1, 1, 98, height - 2, 12);
    c.fillStyle = face === "back" ? "#2f7a57" : "#faf4e3";
    c.fill();
    c.strokeStyle = face === "back" ? "#1c5139" : "#cbbf9f";
    c.lineWidth = 3;
    c.stroke();
    if (face !== "back") paintTile(c, Number(face), height);
  },
};
