"use client";
import { useReducedMotion } from "motion/react";
import { useState } from "react";
import { doraOf, kindName, mahjongArt, tileName } from "@/features/perabel/games/mahjong/mahjong-art";
import { useMahjongSound, useTableScore } from "@/features/perabel/games/mahjong/mahjong-sound";
import { TIMES } from "@/features/perabel/games/mahjong/timeline";
import { MahjongRanking, mahjongScenery } from "@/features/perabel/games/mahjong/mahjong-ranking";
import type { Meld, Result } from "@/features/perabel/games/mahjong/mahjong-types";
import { Tiles } from "@/features/perabel/games/mahjong/tiles";
import { useTableCue } from "@/features/perabel/games/mahjong/use-table-cue";
import { useWinShow, WinShow } from "@/features/perabel/games/mahjong/win-show";
import { YAKU } from "@/features/perabel/games/mahjong/yaku";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import type { LoadTheatre } from "@/features/perabel/games/table-game/theatre";
import type { TableShape, Thing } from "@/features/perabel/games/table-game/things";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { seatColor } from "@/features/perabel/shared/game-catalog";
import "@/features/perabel/games/mahjong/mahjong.css";

type MahjongView = {
  wind: number; dealer: number; honba: number; sticks: number; left: number; indicators: number[]; turn: number; last: { seat: number; tile: number } | null;
  seats: { discards: { tile: number; drawn: boolean; riichi?: boolean; called?: boolean }[]; melds: Meld[]; riichi: boolean; count: number }[];
  result: Result | null;
};
type MahjongHand = {
  tiles: number[]; drawn: number | null; waits: number[]; furiten: boolean;
  can: { tsumo?: boolean; ron?: boolean; nine?: boolean; discard?: number[]; riichi?: number[]; kan?: number[]; pon?: number[][]; openKan?: boolean; chi?: number[][] };
};
/** The shows come with the table, and only with the table in three dimensions. */
const loadTheatre: LoadTheatre = () => import("@/features/perabel/games/mahjong/effects/table/theatre");
const SHAPE: TableShape = { deep: 10, tilt: 0.52, theatre: loadTheatre, hushed: true };
const WINDS = ["동", "남", "서", "북"];
const CALL_NAMES = { chi: "치", pon: "퐁", kan: "깡", ankan: "깡", kakan: "깡" };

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

  const calm = !!useReducedMotion(), sound = useMahjongSound(), show = useWinShow(match, `${g.id}/${v.wind}/${v.dealer}/${v.honba}/${v.left}/${v.result?.gains.join()}`, v.result, sound);

  const { cue, dealing } = useTableCue(() => {
    const at = show.now?.at === "call" && v.result ? v.result : null, win = at?.wins[show.now!.win], order = [0, 1, 2, 3].map((place) => seats.find((seat) => rel(seat) === place) ?? 0);
    return {
      round: `${g.id}/${v.wind}/${v.dealer}/${v.honba}`, over: between, turn: rel(v.turn), acts: stage === "turn" || stage === "riichi", wind: v.wind, dealer: rel(v.dealer), honba: v.honba, left: v.left, indicators: v.indicators,
      last: v.last && { seat: rel(v.last.seat), tile: v.last.tile }, seats: order.map((seat) => v.seats[seat]), own: hand && { waits: hand.waits.length, furiten: hand.furiten, drawn: hand.drawn },
      end: at && { id: `${g.id}/${v.wind}/${v.dealer}/${v.honba}/${show.now!.win}`, kind: win ? win.seat === win.from ? "tsumo" : "ron" : at.type === "nine" ? "nine" : "draw", seat: win ? rel(win.seat) : 0, from: win ? rel(win.from) : 0, tile: win?.tile ?? null, again: show.now!.win },
      words: { round: `${t(WINDS[v.wind])} ${v.dealer + 1}${t("국")}`, chi: t("치"), pon: t("퐁"), kan: t("깡"), ron: t("론"), tsumo: t("쯔모"), draw: t("유국"), nine: t("구종구패") },
    };
  }, [v, hand, g.id, stage, between, show.step, show.now?.at, t], calm);
  useTableScore(sound, cue);

  const golden = new Set(v.indicators.map((tile) => doraOf(tile >> 2))), faceOf = (tile: number) => golden.has(tile >> 2) ? `${tile}*` : String(tile), labelOf = (tile: number) => golden.has(tile >> 2) ? `${t(tileName(tile))} (${t("도라")})` : t(tileName(tile));
  const things: Thing[] = [];
  for (const seat of seats) {
    const at = rel(seat), own = v.seats[seat];
    // Everything of a seat is laid out as if it sat at the bottom and then turned to its side.
    const put = (x: number, z: number, turned = 0): Pick<Thing, "x" | "z" | "turn"> => {
      const [px, pz] = [[x, z], [z, -x], [-x, -z], [-z, x]][at];
      return { x: px, z: pz, turn: (360 - at * 90 + turned) % 360 };
    };
    const { x: hx, z: hz } = put(0, 3.8), inHand = at || !hand;
    own.discards.forEach(({ tile, drawn, riichi: declared, called }, i) => {
      if (called) return;
      const row = Math.min(2, Math.floor(i / 6)), column = i - row * 6;
      things.push({
        id: `tile-${tile}`, kind: "tile", face: faceOf(tile), w: 0.45, d: 0.61, ...put((column - 2.5) * 0.47, 1.78 + row * 0.65, declared ? 90 : 0), from: inHand ? [hx, hz] : [0, 6],
        flight: drawn ? TIMES.drawnDiscard : TIMES.discard, label: `${name(seat)}: ${labelOf(tile)}`,
      });
    });
    if (inHand) {
      const shown = between ? v.result?.wins.find((win) => win.seat === seat)?.tiles ?? v.result?.tenpai.find((one) => one.seat === seat)?.tiles : undefined, open = shown ?? (match.hands && tilesOf(match.hands[seat]));
      const start = -(own.count - 1) / 2 * 0.4 - own.melds.length * 0.35;
      for (let i = 0; i < own.count; i++) things.push(open?.[i] !== undefined
        ? { id: `tile-${open[i]}`, kind: "tile", face: faceOf(open[i]), w: 0.4, d: 0.54, ...put(start + i * 0.41, 3.85), label: `${name(seat)}: ${labelOf(open[i])}` }
        : { id: `hidden-${seat}-${i}`, kind: "tile", face: "back", still: !dealing && i < own.count - 1, lean: 82, w: 0.39, d: 0.53, ...put(start + i * 0.4, 3.95) });
    }
    let x = inHand ? 4.2 : 4.75;
    for (const meld of own.melds) {
      for (const [k, tile] of [...meld.tiles].reverse().entries()) {
        const hidden = meld.type === "ankan" && (k === 0 || k === 3), size = inHand ? 0.36 : 0.52;
        x -= size + 0.02;
        things.push({ id: `tile-${tile}`, kind: "tile", face: faceOf(tile), down: hidden, flight: TIMES.meld, w: size, d: size * 1.36, ...put(x + size / 2, inHand ? 3.9 : 4.32), label: `${name(seat)} ${t(CALL_NAMES[meld.type])}: ${t(tileName(tile))}` });
      }
      x -= 0.12;
    }
    // The four sides of the box in the middle show wind and points.
    things.push({ id: `name-${seat}`, kind: "plate", w: 1.75, d: 0.42, layer: 3, ...put(0, 1.12), text: { title: windOf(seat), value: g.scores[seat].toLocaleString(), tone: seatColor(seat), active: match.turn(seat) || (stage === "riichi" && v.turn === seat) } });
    if (v.seats[seat].riichi) things.push({ id: `stick-${seat}`, kind: "plate", w: 1.2, d: 0.2, layer: 4, ...put(0, 0.78), text: { title: "●", tone: "#c0291f" } });
  }
  things.push({ id: "round", kind: "plate", x: 0, z: -0.58, w: 1.6, d: 0.3, layer: 2, text: { title: `${t(WINDS[v.wind])} ${v.dealer + 1}${t("국")} ${v.honba ? `${v.honba}${t("본장")}` : ""}`, bare: true } });
  things.push({ id: "left", kind: "plate", x: 0, z: 0.5, w: 1.6, d: 0.3, layer: 2, text: { title: `${t("남은 패")} ${v.left}`, bare: true } });
  const dora = Math.min(0.38, 1.7 / v.indicators.length - 0.02);
  v.indicators.forEach((tile, i) => things.push({ id: `dora-${i}`, kind: "tile", face: String(tile), w: dora, d: dora * 1.36, x: (i - (v.indicators.length - 1) / 2) * (dora + 0.02), z: 0.02, label: `${t("도라 표시패")}: ${t(tileName(tile))}` }));

  const front = match.front, held = !front ? [] : tilesOf(front).map((tile) => ({
    id: `tile-${tile}`, face: faceOf(tile), label: labelOf(tile), pick: turn && open.includes(tile) ? String(tile) : undefined, selected: chosen === tile, dim: turn && !open.includes(tile), apart: tile === front.drawn,
  }));
  const throwTile = (tile = chosen) => { if (tile !== undefined) void match.send({ type: riichi ? "riichi" : "discard", tile }); };
  const pick = (value: string) => { const tile = Number(value); if (tile === chosen) throwTile(); else match.choose([tile]); };
  const answer = (kind: string, tiles?: number[]) => void match.send({ type: "call", call: kind, ...(tiles ? { tiles } : {}) });
  const result = v.result;
  const status = show.over ? t(g.phase === "finished" ? "대국이 끝났어요." : show.busy ? "이번 국의 결과예요." : "다음 국을 준비하고 있어요.") : call ? t("버린 패를 가져올지 정해 주세요.") : turn ? riichi ? t("리치를 선언하며 버릴 패를 골라 주세요.") : t("버릴 패를 골라 주세요.")
    : stage === "call" ? t("다른 참가자를 기다리고 있어요.") : waiting(match);

  const body = result && <div className="mj-result">
    {result.wins.map((win) => <section key={win.seat}>
      <h4>{name(win.seat)} · {t(win.seat === win.from ? "쯔모" : "론")} · {win.points.toLocaleString()}{t("점")}</h4>
      <p><Tiles tiles={win.tiles} name={names(win.tiles)} /><Tiles tiles={[win.tile]} name={names([win.tile])} />{win.melds.map((meld, i) => <Tiles key={i} tiles={meld.tiles} name={names(meld.tiles)} />)}</p>
      <ul>{win.score.yaku.map((yaku) => <li key={yaku.name}><span>{t(YAKU[yaku.name] ?? yaku.name)}</span><b>{win.score.yakuman ? t("역만") : `${yaku.han}${t("판 (마작)")}`}</b></li>)}</ul>
      {!win.score.yakuman && <small>{win.score.han}{t("판 (마작)")} {win.score.fu}{t("부")}{win.seat !== win.from ? ` · ${name(win.from)}${t("의 패")}` : ""}</small>}
    </section>)}
    {result.tenpai.map((one) => <section key={one.seat}><h4>{name(one.seat)}{one.waits.length ? ` · ${t("텐파이")} (${one.waits.map((kind) => t(kindName(kind))).join(", ")})` : ""}</h4><p><Tiles tiles={one.tiles} name={names(one.tiles)} /></p></section>)}
    <div className="tg-sheet"><table><tbody>{seats.map((seat) => <tr key={seat} data-strong={result.gains[seat] > 0}><th>{name(seat)}</th><td>{result.gains[seat] > 0 ? "+" : ""}{result.gains[seat].toLocaleString()}</td><td>{g.scores[seat].toLocaleString()}</td></tr>)}</tbody></table></div>
  </div>;
  return <TableMatch match={match} art={mahjongArt} ground="table" things={things} status={status} summary={body}
    shape={SHAPE} cue={cue} hand={{ cards: held, kind: "tile", lively: true, ratio: 0.92 / 0.67, onPick: pick, onThrow: (value) => throwTile(Number(value)) }} onPick={pick}
    ranking={{ title: "최종 순위", look: "ink", scenery: mahjongScenery, body: <><MahjongRanking id={g.id} rows={seats.map((seat) => ({ id: g.players[seat], seat, name: name(seat), score: g.scores[seat] }))} winners={g.winnerIds} start={Number(g.options.start) || 25000} viewerId={match.viewerId} sound={sound} />{body && <details className="mj-rank-last"><summary>{t("마지막 국")}</summary>{body}</details>}</> }}
    info={[["국", `${t(WINDS[v.wind])} ${v.dealer + 1}`], ["공탁", String(v.sticks)]]}
    note={(seat) => [windOf(seat), seat === v.dealer && t("친"), v.seats[seat].riichi && t("리치")].filter(Boolean).join(" · ")}
    show={<>{!!hand?.waits.length && !between && <p className="mj-waits" data-furiten={hand.furiten || undefined}><b>{t(hand.furiten ? "후리텐" : "대기")}</b><Tiles tiles={hand.waits.map((kind) => kind * 4 + 3)} name={hand.waits.map((kind) => t(kindName(kind))).join(", ")} /></p>}{dealing && <i className="mj-dealing" hidden />}<WinShow match={match} result={result} show={show} indicators={v.indicators} /></>} finale={g.phase === "finished" && show.busy}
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
