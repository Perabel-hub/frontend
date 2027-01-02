"use client";
import "@/features/perabel/games/yutnori/yutnori.css";
import { useEffect, useState } from "react";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import { useLanded } from "@/features/perabel/games/table-game/use-landed";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { useYutSound } from "@/features/perabel/games/yutnori/sound/use-yut-sound";
import { DONE, endTiming, FAST, HOME, isCorner, NAMES, THROW_MS } from "@/features/perabel/games/yutnori/yut-config";
import { useCalm, useYutSettings } from "@/features/perabel/games/yutnori/yut-settings";
import { shownMs, type Goal, type YutState, type YutView } from "@/features/perabel/games/yutnori/yut-state";
import { YutTable } from "@/features/perabel/games/yutnori/yut-table";
import { clock } from "@/features/perabel/shared/effects/clock";

/** The numbers under which the table tells what was pressed, besides those of the spots. */
const WAITING = 40, EXIT = 50, STICKS = 60;

export function YutnoriGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<YutView, null>(props as TableGameProps<YutView, null>), settings = useYutSettings(), calm = useCalm(), sound = useYutSound();
  const { game: g, view: v, t, active, mine, stage, picks, seats, name, seat } = match, rate = settings.fast ? FAST : 1;
  const acting = g.players.indexOf(g.turnIds[0]), side = acting < 0 ? null : v.sides[acting], own = seat >= 0 ? v.sides[seat] : null, landed = useLanded(v.thrown, calm ? 0 : THROW_MS * rate + 60), moving = stage === "move" && mine && landed;
  const movable = [...new Set(v.moves.map((move) => move.piece))], chosen = movable.includes(picks[0]) ? picks[0] : movable.length === 1 ? movable[0] : undefined;
  const moves = moving ? v.moves.flatMap((move, index) => move.piece === chosen ? [{ ...move, index }] : []) : [];
  const go = (index: number) => { const move = v.moves[index]; if (move) void match.send({ type: "move", piece: move.piece, use: move.use }); };
  const toss = () => void match.send({ type: "throw" });
  const owners = (at: number) => seats.filter((one) => v.sides[one] === at), label = (at: number) => owners(at).map(name).join(", ");
  const winner = g.phase === "finished" ? [v.sides[g.players.indexOf(g.winnerIds[0])]].find((at) => at !== undefined) ?? null : null;

  // Only an end that is seen is told: a match that was over when it was opened shows its result at once.
  const [revealed, setRevealed] = useState<string | null>(() => (g.phase === "finished" ? g.id : null)), finale = g.phase === "finished" && winner !== null && !calm && revealed !== g.id;
  // Somebody who won because the others gave up has no last move that is shown before.
  const home = winner !== null && v.pieces[winner].every(({ at }) => at === DONE);
  useEffect(() => (finale ? clock.after((home ? shownMs(g.log) : 0) * rate + endTiming.result * rate, () => setRevealed(g.id)) : undefined), [finale, home, g.id, g.log, rate]);

  // Two throws of the same kind lead to the same place: one of them is enough.
  const goals: Goal[] = moves.flatMap(({ index, path, use }, i) => moves.findIndex((other) => v.throws[other.use] === v.throws[use] && other.path.at(-1) === path.at(-1)) === i ? [{ index, path, to: path.at(-1)!, steps: v.throws[use] }] : []);
  const names = Object.fromEntries(Object.entries(NAMES).map(([steps, word]) => [steps, t(word)]));
  const state: YutState = {
    run: g.id, phase: g.phase, stage, pieces: v.pieces.map((line) => line.map(({ at }) => at)), throws: v.throws, throwsLeft: v.throwsLeft, sticks: v.sticks, last: v.last, thrown: v.thrown, log: g.log, sides: v.sides,
    own, turn: g.phase === "playing" ? side : null, names: v.pieces.map((_, at) => label(at)), canThrow: stage === "throw" && active && landed, canMove: moving && active, movable: moving ? movable : [], chosen: moving ? chosen ?? null : null, goals,
    ways: stage === "move" && side !== null ? v.moves.map(({ piece, path }) => [v.pieces[side][piece].at, ...path]) : [], winner,
    words: { steps: names, start: t("출발"), begin: t("시작"), caught: t("잡았다!"), streak: t("연속"), home: t("완주"), won: winner === null ? "" : winner === own ? t("승리") : t("{name} 승리").replace("{name}", label(winner)) },
    look: { shows: settings.shows, shake: settings.shake, fast: settings.fast, calm },
  };
  function pick(at: number) {
    if (at === STICKS) { if (state.canThrow) toss(); return; }
    if (!state.canMove || own === null) return;
    const goal = at === EXIT ? goals.find(({ to }) => to === DONE) : at < WAITING ? goals.find(({ to }) => to === at) : undefined;
    if (goal) { go(goal.index); return; }
    const wanted = at >= WAITING ? movable.find((i) => v.pieces[own][i].at === HOME) : movable.find((i) => v.pieces[own][i].at === at);
    if (wanted !== undefined) match.choose([wanted]);
  }
  /** What a screen reader says about a place. */
  function describe(at: number) {
    if (at === STICKS) return t("윷 던지기"); if (at === EXIT) return `${t("나가기")}, ${t("이동")}`; if (at >= WAITING) return `${own === null ? "" : label(own)} ${t("말")} ${at - WAITING + 1}`;
    const here = v.pieces.flatMap((line, team) => { const many = line.filter((piece) => piece.at === at).length; return many ? [`${label(team)} ${t("말")} ${many}`] : []; }), goal = goals.find(({ to }) => to === at);
    return [at === 0 ? t("출발") : isCorner(at) ? `${t("갈림길")} ${at}` : String(at), ...here, goal && `${names[goal.steps]} ${t("이동")}`].filter(Boolean).join(", ");
  }
  const earned = g.log.at(-1), again = stage === "throw" && mine && landed && (earned?.kind === "catch" || (earned?.kind === "throw" && Number(earned.steps) >= 4));
  const status = !landed && v.thrown ? t("윷가락이 구르고 있어요.") : stage === "throw" && mine ? t("윷을 던져 주세요.")
    : moving ? t(chosen === undefined ? "움직일 말을 골라 주세요." : "갈 곳을 선택해 주세요.")
    : stage === "passed" ? t(v.last === 0 ? "윷가락이 판 밖으로 떨어졌어요." : "움직일 수 있는 말이 없어요.") : waiting(match);
  return <TableMatch match={match} status={status} sign usual="hanok" finale={finale}
    table={({ view3d, label: title, desk }) => <YutTable view3d={view3d} scene={{ count: v.pieces.length, pieces: v.pieces[0]?.length ?? 4, start: t("출발"), label: title, active: state.canThrow || state.canMove, state, describe, desk, sound, onPick: pick }} />}
    note={(at) => `${v.pieces[v.sides[at]].filter((piece) => piece.at !== HOME && piece.at !== DONE).length}${t("개 이동 중")}`}
    actions={finale ? <button type="button" className="secondary-button" onClick={() => setRevealed(g.id)}>{t("결과 보기")}</button> : mine && <>
      {stage === "throw" && <button type="button" className="primary-button yut-throw" data-again={again || undefined} disabled={!active || !landed} onClick={toss}>{t("윷 던지기")}{v.throwsLeft > 1 ? ` (${v.throwsLeft})` : ""}</button>}
      {goals.map(({ index, steps, to }) => <button key={index} type="button" className="secondary-button" disabled={!active} onClick={() => go(index)}>{names[steps]} · {t(to === DONE ? "나가기" : "이동")}</button>)}
    </>} />;
}
