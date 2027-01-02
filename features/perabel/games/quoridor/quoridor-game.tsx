"use client";
import { useEffect, useState } from "react";
import { calmEndTiming, winTiming } from "@/features/perabel/games/quoridor/quoridor-config";
import { useCalm, useQuoridorSettings } from "@/features/perabel/games/quoridor/quoridor-settings";
import { endingOf, fitting, readPick, type Dir, type QuoridorState, type QuoridorView } from "@/features/perabel/games/quoridor/quoridor-state";
import { QuoridorTable } from "@/features/perabel/games/quoridor/quoridor-table";
import { useQuoridorSound } from "@/features/perabel/games/quoridor/sound/use-quoridor-sound";
import { holdup, TableMatch } from "@/features/perabel/games/table-game/table-match";
import { useFinale } from "@/features/perabel/games/table-game/use-finale";
import { usePhotos } from "@/features/perabel/games/table-game/use-photos";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";

const seenKey = (id: string) => `perabel:quoridor-opened:${id}`;
/** A match opens once for each player. Who comes back or only watches finds it as it stands. */
function opensNow(id: string) { try { return sessionStorage.getItem(seenKey(id)) === null; } catch { return false; } }

export function QuoridorGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<QuoridorView, null>(props as TableGameProps<QuoridorView, null>), sound = useQuoridorSound(), settings = useQuoridorSettings(), reduced = useCalm();
  const { view: v, game: g, room, t, active, mine, seat, seats, name } = match, { size } = v, shown = v.rehearsal;
  const photos = usePhotos(seats.map(match.photo)), step = `${g.id}/${g.step}`;
  // What the viewer thinks of belongs to this one turn.
  const [plan, setPlan] = useState<{ step: string; walling: boolean; cross: { x: number; y: number } | null }>({ step: "", walling: false, cross: null }), [turned, setTurned] = useState<Dir>("h"), [refused, setRefused] = useState<QuoridorState["refused"]>(null);
  const [fresh] = useState(() => ({ id: g.id, now: !shown && seat >= 0 && g.phase === "playing" && !v.last && !v.walls.length && opensNow(g.id) }));
  useEffect(() => { if (shown) return; try { sessionStorage.setItem(seenKey(g.id), "1"); } catch { /* Then it opens once more after a reload. */ } }, [g.id, shown]);
  const quiet = !!shown?.mute; useEffect(() => { sound.mute(quiet); return () => sound.mute(false); }, [sound, quiet]);

  const ending = endingOf(g, v.pawns, size), calm = reduced || !!shown?.calm, beat = useFinale(g, [calm ? 700 : ending?.kind === "arrive" ? winTiming.end : calmEndTiming.end]), showing = beat === 0;
  const now = shown ? { step, walling: !!shown.walling, cross: shown.cross ?? null } : plan.step === step ? plan : { step, walling: false, cross: null }, wanted = shown?.dir ?? turned;
  const placing = mine && now.walling && v.left[seat] > 0, fit = placing && now.cross ? fitting(v.spots, now.cross.x, now.cross.y, wanted) : null, cross = fit && now.cross ? { ...now.cross, ...fit } : null;
  const walk = () => setPlan({ step, walling: false, cross: null });
  const wall = () => setPlan({ step, walling: true, cross: null });
  const turnWall = () => { if (cross?.turns) setTurned(cross.dir === "h" ? "v" : "h"); };
  const build = () => { if (active && cross) void match.send({ type: "wall", x: cross.x, y: cross.y, dir: cross.dir }); };
  function pick(at: number) {
    if (!active) return;
    const press = readPick(at);
    if ("rack" in press) { if (placing) walk(); else if (v.spots.length) wall(); return; }
    if (press.cell !== undefined) { if (v.moves.includes(press.cell)) void match.send({ type: "move", to: press.cell }); return; }
    const { x, y } = press.cross!;
    if (cross && cross.x === x && cross.y === y) return turnWall();
    if (fitting(v.spots, x, y, wanted)) setPlan({ step, walling: true, cross: { x, y } }); else setRefused((last) => ({ n: (last?.n ?? 0) + 1, x, y, dir: wanted }));
  }

  const names = seats.map(name), last = v.last, own = seat >= 0 ? seat : null, turn = g.phase === "playing" ? g.players.indexOf(g.turnIds[0] ?? "") : -1;
  const won = ending ? ending.winner === own ? t("승리!") : t("{name} 승리").replace("{name}", names[ending.winner]) : "";
  const starts = v.left.map((left, one) => left + v.walls.filter((each) => each.seat === one).length);
  const state: QuoridorState = {
    run: g.id, pawns: v.pawns, walls: v.walls, left: v.left, last: last ?? null, own, turn: turn < 0 ? null : turn, active, moves: mine ? v.moves : [], placing, spots: placing ? v.spots : [], cross, wanted,
    refused: shown?.refuse ? { n: g.step + 1, ...shown.refuse } : refused, ending, fresh: shown ? !!shown.opening : fresh.now && fresh.id === g.id, loading: !!room.loading, names, photos,
    words: { turn: t("내 턴"), won: ending ? t("승리!") : "", reason: ending && ending.kind !== "arrive" ? t(g.result) : "" }, look: { shows: settings.shows, calm },
  };
  const spot = (x: number, y: number) => `${x + 1}, ${size - y}`;
  function describe(at: number) {
    const press = readPick(at);
    if ("rack" in press) return `${t("벽")} ${v.left[Math.max(0, seat)]}`;
    if (press.cross) { const fits = fitting(v.spots, press.cross.x, press.cross.y, wanted); return `${t("벽 위치")} ${press.cross.x + 1}, ${size - 1 - press.cross.y}${fits ? "" : ` · ${t("이곳에는 벽을 놓을 수 없어요.")}`}`; }
    const cell = press.cell!, stands = v.pawns.findIndex((pawn) => pawn.cell === cell), place = spot(cell % size, Math.floor(cell / size));
    return stands >= 0 ? `${names[stands]} ${t("말")} ${place}` : v.moves.includes(cell) ? `${t("이동")} ${place}` : place;
  }
  const news = last ? `${names[last.seat]} · ${t(last.wall ? "벽을 놓았어요." : "말을 옮겼어요.")}` : "", status = ending ? won : !mine ? holdup(match) || news : holdup(match);
  return <TableMatch match={match} status={status} points={false} plain finale={showing} note={(one) => `${t("벽")} ${v.left[one]}`}
    table={({ view3d, label, desk }) => <QuoridorTable view3d={shown?.low ? { ...view3d, quality: "low" } : view3d} scene={{ size, goals: v.pawns.map(({ goal }) => goal).join(), starts: starts.join(), home: Math.max(0, seat), label, state, describe, desk, sound, onPick: pick }} />}
    actions={mine && <>
      <button type="button" className="secondary-button" aria-pressed={!placing} disabled={!active} onClick={walk}>{t("이동")}</button>
      <button type="button" className="secondary-button" aria-pressed={placing} disabled={!active || !v.spots.length} onClick={wall}>{t("벽")} ({v.left[seat]})</button>
      {placing && <>
        <button type="button" className="secondary-button" disabled={!active || !cross?.turns} onClick={turnWall}>{t("벽 돌리기")}</button>
        <button type="button" className="primary-button" disabled={!active || !cross} onClick={build}>{t("벽 놓기")}</button>
      </>}
    </>} />;
}
