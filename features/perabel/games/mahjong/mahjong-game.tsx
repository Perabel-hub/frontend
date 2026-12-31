"use client";
import { useState } from "react";
import { kindName, mahjongArt, tileName } from "@/features/perabel/games/mahjong/mahjong-art";
import { faceKey, paintFace, pictureUrl } from "@/features/perabel/games/table-game/paint";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import type { Thing } from "@/features/perabel/games/table-game/things";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { seatColor } from "@/features/perabel/shared/game-catalog";
import "@/features/perabel/games/mahjong/mahjong.css";

type Meld = { type: "chi" | "pon" | "kan" | "ankan" | "kakan"; tiles: number[]; from: number; called?: number };
type Win = { seat: number; from: number; tile: number; tiles: number[]; melds: Meld[]; points: number; score: { yaku: { name: string; han: number }[]; han: number; fu: number; yakuman: number } };
type MahjongView = {
  wind: number; dealer: number; honba: number; sticks: number; left: number; indicators: number[]; turn: number; last: { seat: number; tile: number } | null;
  seats: { discards: { tile: number; drawn: boolean; riichi?: boolean; called?: boolean }[]; melds: Meld[]; riichi: boolean; count: number }[];
  result: { type: "win" | "draw" | "nine"; wins: Win[]; gains: number[]; ura: number[]; tenpai: { seat: number; tiles: number[]; waits: number[] }[] } | null;
};
type MahjongHand = {
  tiles: number[]; drawn: number | null; waits: number[]; furiten: boolean;
  can: { tsumo?: boolean; ron?: boolean; nine?: boolean; discard?: number[]; riichi?: number[]; kan?: number[]; pon?: number[][]; openKan?: boolean; chi?: number[][] };
};
const WINDS = ["동", "남", "서", "북"];
const YAKU: Record<string, string> = {
  riichi: "리치", doubleRiichi: "더블 리치", ippatsu: "일발", tsumo: "멘젠쯔모", rinshan: "영상개화", chankan: "창깡", haitei: "해저로월", houtei: "하저로어",
  tanyao: "탕야오", honitsu: "혼일색", chinitsu: "청일색", chiitoitsu: "치또이쯔", honroutou: "혼노두", pinfu: "핑후", haku: "역패 백", hatsu: "역패 발", chun: "역패 중",
  seatWind: "자풍", roundWind: "장풍", ryanpeikou: "량페코", iipeikou: "이페코", sanshoku: "삼색동순", sanshokuDoukou: "삼색동각", ittsu: "일기통관", chanta: "찬타",
  junchan: "준찬타", toitoi: "또이또이", sanankou: "산안커", sankantsu: "산깡쯔", shousangen: "소삼원", dora: "도라", red: "적도라", ura: "뒷도라",
  tenhou: "천화", chiihou: "지화", tsuuiisou: "자일색", kokushi: "국사무쌍", chinroutou: "청노두", suuankou: "스안커", suukantsu: "스깡쯔", daisangen: "대삼원",
  daisuushii: "대사희", shousuushii: "소사희", ryuuiisou: "녹일색", chuuren: "구련보등",
};
const CALL_NAMES = { chi: "치", pon: "퐁", kan: "깡", ankan: "깡", kakan: "깡" };
const RULES = [
  "네 명이 하는 리치 마작이에요. 패 13장을 들고 한 장을 뽑아 한 장을 버리며, 몸통 네 개와 머리 하나를 먼저 완성하면 이겨요.",
  "역이 하나 이상 있어야 화료할 수 있어요. 도라는 점수만 올려 줘요.",
  "울지 않고 한 장만 기다리면 1000점을 걸고 리치를 선언할 수 있어요. 그 뒤에는 뽑은 패를 그대로 버려요.",
  "다른 사람이 버린 패로 퐁, 깡을 할 수 있고, 치는 왼쪽 사람이 버린 패로만 할 수 있어요.",
  "내가 버린 패가 기다리는 패에 있으면 후리텐이라 다른 사람의 패로는 화료할 수 없어요.",
  "패산이 떨어지면 유국이에요. 텐파이인 사람이 아닌 사람에게 점수를 받아요.",
  "대국이 끝났을 때 점수가 가장 높은 사람이 이겨요.",
];

function Tiles({ tiles, name }: { tiles: number[]; name: string }) {
  return <span className="mj-tiles" role="img" aria-label={name}>
    {tiles.map((tile) => {
      const thing: Thing = { id: "", kind: "tile", face: String(tile), x: 0, z: 0, w: 0.6, d: 0.82 };
      return <i key={tile} style={{ backgroundImage: pictureUrl(mahjongArt, faceKey(thing), () => paintFace(mahjongArt, thing)) }} />;
    })}
  </span>;
}

export function MahjongGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<MahjongView, MahjongHand>(props as TableGameProps<MahjongView, MahjongHand>);
  const { game: g, view: v, hand, t, active, mine, stage, picks, rel, seats, name } = match;
  const [declaring, setDeclaring] = useState<number | null>(null);
  const can = hand?.can ?? {}, turn = stage === "turn" && mine, call = stage === "call" && mine;
  const riichi = turn && declaring === g.step && !!can.riichi, open = (riichi ? can.riichi : can.discard) ?? [];
  const chosen = turn && open.includes(picks[0]) ? picks[0] : undefined;
  const names = (tiles: number[]) => tiles.map((tile) => t(tileName(tile))).join(" ");
  const tilesOf = (held: MahjongHand) => [...held.tiles, ...(held.drawn === null ? [] : [held.drawn])];
  const windOf = (seat: number) => t(WINDS[(seat - v.dealer + 4) % 4]);
  const between = stage === "roundEnd" || g.phase === "finished";

  const things: Thing[] = [];
  for (const seat of seats) {
    const at = rel(seat), own = v.seats[seat];
    // Everything of a seat is laid out as if it sat at the bottom and then turned to its side.
    const put = (x: number, z: number, turned = 0): Pick<Thing, "x" | "z" | "turn"> => {
      const [px, pz] = [[x, z], [z, -x], [-x, -z], [-z, x]][at];
      return { x: px, z: pz, turn: (360 - at * 90 + turned) % 360 };
    };
    const { x: hx, z: hz } = put(0, 3.8), inHand = at || !hand;
    own.discards.forEach(({ tile, riichi: declared, called }, i) => {
      if (called) return;
      const row = Math.min(2, Math.floor(i / 6)), column = i - row * 6;
      things.push({
        id: `tile-${tile}`, kind: "tile", face: String(tile), w: 0.45, d: 0.61, ...put((column - 2.5) * 0.47, 1.78 + row * 0.65, declared ? 90 : 0), from: inHand ? [hx, hz] : [0, 6],
        glow: v.last?.tile === tile, label: `${name(seat)}: ${t(tileName(tile))}`,
      });
    });
    if (inHand) {
      const shown = between ? v.result?.wins.find((win) => win.seat === seat)?.tiles ?? v.result?.tenpai.find((one) => one.seat === seat)?.tiles : undefined, open = shown ?? (match.hands && tilesOf(match.hands[seat]));
      const start = -(own.count - 1) / 2 * 0.4 - own.melds.length * 0.35;
      for (let i = 0; i < own.count; i++) things.push(open?.[i] !== undefined
        ? { id: `tile-${open[i]}`, kind: "tile", face: String(open[i]), w: 0.4, d: 0.54, ...put(start + i * 0.41, 3.85), label: `${name(seat)}: ${t(tileName(open[i]))}` }
        : { id: `hidden-${seat}-${i}`, kind: "tile", face: "back", still: true, lean: 82, w: 0.39, d: 0.53, ...put(start + i * 0.4, 3.95) });
    }
    let x = inHand ? 4.2 : 4.75;
    for (const meld of own.melds) {
      for (const [k, tile] of [...meld.tiles].reverse().entries()) {
        const hidden = meld.type === "ankan" && (k === 0 || k === 3), size = inHand ? 0.36 : 0.52;
        x -= size + 0.02;
        things.push({ id: `tile-${tile}`, kind: "tile", face: String(tile), down: hidden, w: size, d: size * 1.36, ...put(x + size / 2, inHand ? 3.9 : 4.32), label: `${name(seat)} ${t(CALL_NAMES[meld.type])}: ${t(tileName(tile))}` });
      }
      x -= 0.12;
    }
    // The four sides of the box in the middle show wind and points.
    things.push({ id: `name-${seat}`, kind: "plate", w: 1.75, d: 0.42, layer: 3, ...put(0, 1.12), text: { title: windOf(seat), value: g.scores[seat].toLocaleString(), tone: seatColor(seat), active: match.turn(seat) || (stage === "riichi" && v.turn === seat) } });
    if (v.seats[seat].riichi) things.push({ id: `stick-${seat}`, kind: "plate", w: 1.2, d: 0.2, layer: 4, ...put(0, 0.78), text: { title: "●", tone: "#c0291f" } });
  }
  things.push({ id: "round", kind: "plate", x: 0, z: -0.5, w: 1.6, d: 0.32, layer: 2, text: { title: `${t(WINDS[v.wind])} ${v.dealer + 1}${t("국")} ${v.honba ? `${v.honba}${t("본장")}` : ""}`, bare: true } });
  things.push({ id: "left", kind: "plate", x: 0, z: 0.49, w: 1.6, d: 0.32, layer: 2, text: { title: `${t("남은 패")} ${v.left}`, bare: true } });
  const dora = Math.min(0.42, 1.7 / v.indicators.length - 0.02);
  v.indicators.forEach((tile, i) => things.push({ id: `dora-${i}`, kind: "tile", face: String(tile), w: dora, d: dora * 1.36, x: (i - (v.indicators.length - 1) / 2) * (dora + 0.02), z: 0, label: `${t("도라 표시패")}: ${t(tileName(tile))}` }));

  const front = match.front, held = !front ? [] : tilesOf(front).map((tile) => ({
    id: `tile-${tile}`, face: String(tile), label: t(tileName(tile)), pick: turn && open.includes(tile) ? String(tile) : undefined, selected: chosen === tile, dim: turn && !open.includes(tile), apart: tile === front.drawn,
  }));
  const throwTile = (tile = chosen) => { if (tile !== undefined) void match.send({ type: riichi ? "riichi" : "discard", tile }); };
  const pick = (value: string) => { const tile = Number(value); if (tile === chosen) throwTile(); else match.choose([tile]); };
  const answer = (kind: string, tiles?: number[]) => void match.send({ type: "call", call: kind, ...(tiles ? { tiles } : {}) });
  const result = v.result, waits = hand?.waits.length ? `${t("대기")}: ${hand.waits.map((kind) => t(kindName(kind))).join(", ")}${hand.furiten ? ` (${t("후리텐")})` : ""}` : "";
  const status = call ? t("버린 패를 가져올지 정해 주세요.") : turn ? riichi ? t("리치를 선언하며 버릴 패를 골라 주세요.") : [t("버릴 패를 골라 주세요."), waits].filter(Boolean).join(" · ")
    : [stage === "call" ? t("다른 참가자를 기다리고 있어요.") : waiting(match), waits].filter(Boolean).join(" · ");

  const body = result && <div className="mj-result">
    {result.wins.map((win) => <section key={win.seat}>
      <h3>{name(win.seat)} · {t(win.seat === win.from ? "쯔모" : "론")} · {win.points.toLocaleString()}{t("점")}</h3>
      <p><Tiles tiles={win.tiles} name={names(win.tiles)} /><Tiles tiles={[win.tile]} name={names([win.tile])} />{win.melds.map((meld, i) => <Tiles key={i} tiles={meld.tiles} name={names(meld.tiles)} />)}</p>
      <ul>{win.score.yaku.map((yaku) => <li key={yaku.name}><span>{t(YAKU[yaku.name] ?? yaku.name)}</span><b>{win.score.yakuman ? t("역만") : `${yaku.han}${t("판 (마작)")}`}</b></li>)}</ul>
      {!win.score.yakuman && <small>{win.score.han}{t("판 (마작)")} {win.score.fu}{t("부")}{win.seat !== win.from ? ` · ${name(win.from)}${t("의 패")}` : ""}</small>}
    </section>)}
    {result.tenpai.map((one) => <section key={one.seat}><h3>{name(one.seat)}{one.waits.length ? ` · ${t("텐파이")} (${one.waits.map((kind) => t(kindName(kind))).join(", ")})` : ""}</h3><p><Tiles tiles={one.tiles} name={names(one.tiles)} /></p></section>)}
    <div className="tg-sheet"><table><tbody>{seats.map((seat) => <tr key={seat} data-strong={result.gains[seat] > 0}><th>{name(seat)}</th><td>{result.gains[seat] > 0 ? "+" : ""}{result.gains[seat].toLocaleString()}</td><td>{g.scores[seat].toLocaleString()}</td></tr>)}</tbody></table></div>
  </div>;
  return <TableMatch match={match} art={mahjongArt} ground="table" things={things} status={status} rules={RULES} summary={body}
    shape={{ deep: 10, tilt: 0.52 }} hand={{ cards: held, kind: "tile", ratio: 0.92 / 0.67, onPick: pick, onThrow: (value) => throwTile(Number(value)) }} onPick={pick}
    info={[["국", `${t(WINDS[v.wind])} ${v.dealer + 1}`], ["공탁", String(v.sticks)]]}
    note={(seat) => [windOf(seat), seat === v.dealer && t("친"), v.seats[seat].riichi && t("리치")].filter(Boolean).join(" · ")}
    round={result && body ? { title: t(result.type === "win" ? "화료" : result.type === "draw" ? "유국" : "구종구패"), body } : undefined}
    actions={<>
      {call && <>
        {can.ron && <button type="button" className="primary-button" disabled={!active} onClick={() => answer("ron")}>{t("론")}</button>}
        {can.openKan && <button type="button" className="secondary-button" disabled={!active} onClick={() => answer("kan")}>{t("깡")}</button>}
        {can.pon?.map((tiles) => <button key={`pon${tiles}`} type="button" className="secondary-button" disabled={!active} onClick={() => answer("pon", tiles)}>{t("퐁")} <Tiles tiles={tiles} name={names(tiles)} /></button>)}
        {can.chi?.map((tiles) => <button key={`chi${tiles}`} type="button" className="secondary-button" disabled={!active} onClick={() => answer("chi", tiles)}>{t("치")} <Tiles tiles={tiles} name={names(tiles)} /></button>)}
        <button type="button" className="secondary-button" disabled={!active} onClick={() => answer("none")}>{t("넘기기")}</button></>}
      {turn && <>
        {can.tsumo && <button type="button" className="primary-button" disabled={!active} onClick={() => void match.send({ type: "tsumo" })}>{t("쯔모")}</button>}
        {can.riichi && <button type="button" className="secondary-button" aria-pressed={riichi} disabled={!active} onClick={() => setDeclaring(riichi ? null : g.step)}>{t("리치")}</button>}
        {can.kan?.map((tile) => <button key={tile} type="button" className="secondary-button" disabled={!active} onClick={() => void match.send({ type: "kan", tile })}>{t("깡")} <Tiles tiles={[tile]} name={names([tile])} /></button>)}
        {can.nine && <button type="button" className="secondary-button" disabled={!active} onClick={() => void match.send({ type: "nine" })}>{t("구종구패")}</button>}
        <button type="button" className="primary-button" disabled={!active || chosen === undefined} onClick={() => throwTile()}>{t(riichi ? "리치하고 버리기" : "버리기")}</button></>}
    </>} />;
}
