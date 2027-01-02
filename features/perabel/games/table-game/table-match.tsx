"use client";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Award } from "lucide-react";
import { Things3D } from "@/features/perabel/games/table-game/lazy-things-3d";
import type { MatchAction } from "@/features/perabel/shared/match-actions";
import { holdPainted, type Art } from "@/features/perabel/games/table-game/paint";
import { TablePlayers, type InfoLine } from "@/features/perabel/games/table-game/table-players";
import { CardHand, type Hand } from "@/features/perabel/games/table-game/card-hand";
import { ACROSS, DEEP, type Burst, type Cloth, type Dial, type TableShape, type Thing } from "@/features/perabel/games/table-game/things";
import type { TableMatchState } from "@/features/perabel/games/table-game/use-table-game";
import { createDesk, type Desk } from "@/features/perabel/games/table/desk";
import { gomokuElapsedMs } from "@/features/perabel/games/gomoku/gomoku-clock";
import type { About } from "@/features/perabel/games/table/stage/input";
import { TableView } from "@/features/perabel/games/table/table-view";
import { BottomBar } from "@/features/perabel/shared/bottom-bar";
import type { Place } from "@/features/perabel/games/table/places";
import { gameDetails, seatColor } from "@/features/perabel/shared/game-catalog";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { GameResultDialog, type Ranking } from "@/features/perabel/shared/game-result-dialog";
import { MatchRoomShell } from "@/features/perabel/shared/match-room-shell";
import { useView3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/table-game/table-match.css";

/** What is lent to a game that lays a table of its own. */
export type OwnTable = (lent: { view3d: ReturnType<typeof useView3D>; label: string; desk: Desk }) => ReactNode;
/** A game of cards, tiles or dice says what lies on the shared table; any other brings its own table. */
type Laid = { table?: undefined; art: Art; ground: string; things: Thing[] } | { table: OwnTable; art?: undefined; ground?: undefined; things?: undefined };
type Props = Laid & {
  /** The place for whoever has never chosen one. */
  usual?: Place;
  /** Other proportions than usual, or a view from the side. */
  shape?: TableShape;
  /** The viewer's own cards, or those of the player a spectator watches, held in front of the table. */
  hand?: Hand;
  match: TableMatchState;
  /** Another cloth of the same art that covers the table for now, such as one in the colour that was led. */
  cloth?: Cloth;
  /** A clock on the table itself. The things then show the players with their points, and the first line of `info` lies beside the table. */
  dial?: Dial;
  /** False for a game that nobody can give up. */
  resign?: boolean;
  /** What flies up from the table at this moment. */
  bursts?: Burst[];
  /** What the shows of the game have to know, as plain data. */
  cue?: unknown;
  /** Lies over the table while something is celebrated. */
  show?: ReactNode;
  /** What is happening, or what the viewer should do now. */
  status: string;
  onPick?: (pick: string) => void;
  /** Hears which thing with an `about` the mouse stays over or a finger rests on; null once it has gone. */
  onAbout?: (about: About | null) => void;
  /** Buttons and choices under the table. */
  actions?: ReactNode;
  note?: (seat: number) => string;
  info?: InfoLine[];
  /** The result of the round, shown until the viewer is ready for the next one. */
  round?: { title: string; body: ReactNode };
  /** Shown in the final result, under the points. */
  summary?: ReactNode;
  /** For a game that has places instead of a winner: it is shown in the final result instead of who won. */
  ranking?: Ranking;
  menu?: ReactNode;
  /** False for a game that has no points, only a winner. */
  points?: boolean;
  /** Things may be chosen even while others act, for example to prepare a bomb. */
  open?: boolean;
  /** The table itself shows the players: nothing beside it does, and nothing points out whose turn it is. */
  plain?: boolean;
  /** Says whose turn it is on a sign below the clock instead of in the notebook. */
  sign?: boolean;
  /** False for a game that shows its players itself: no card lies beside it, and the first line of `info` stands below the clock. */
  roster?: boolean;
  /** Buttons that lie on the table beside the game. */
  tools?: MatchAction[];
  /** False for a game whose buttons all lie on the table: nothing stands at the bottom of the window. */
  bar?: boolean;
  /** The desk, for a game that wants to know how wide the picture is. */
  desk?: Desk;
  /** Nothing is written or pressed below the table: the cards and the table say it all. What is happening is only read aloud. */
  silent?: boolean;
  /** The end of the game is still being shown on the table; the result waits for it. */
  finale?: boolean;
};

/** One game on the shared table: players, table, controls and results. */
export function TableMatch({ shape: { deep = DEEP, tilt, over, tray, page, stacked, theatre, hushed } = {}, hand, match, table, art, ground, cloth, things, bursts, cue, dial, show, status, onPick, onAbout, actions, note, info, round, summary, ranking, menu, points = true, open, plain, sign, roster, resign = true, tools, bar = true, desk: own, usual, finale, silent }: Props) {
  const { room, game: g, t, active, ready, player, client, viewerId, connected, pending, seats } = match;
  const view3d = useView3D(usual);
  useEffect(holdPainted, []);
  const [desk] = useState(() => own ?? createDesk());
  const [seen, setSeen] = useState("");
  const between = g.stage === "roundEnd" && g.phase === "playing", here = `${g.id}/${g.log.at(-1)?.n}`;
  const label = `${t(gameDetails(g.type).label)} ${t("게임판")}`;
  const watching = match.hands && g.phase === "playing";
  const choosing = active || (!!open && ready);
  const pick = (index: number) => { const chosen = things?.[index]?.pick; if (chosen !== undefined && (choosing || things?.[index].free)) onPick?.(chosen); };
  const next = <button type="button" className="primary-button" disabled={!active} onClick={() => void match.send({ type: "ready" })}>{t(match.mine ? "다음 라운드" : "다른 참가자를 기다리는 중")}</button>;
  return (
    <MatchRoomShell room={room} game={g} view3d={view3d} desk={desk}
      overview={<TablePlayers match={match} note={note} info={info} points={points} plain={plain} sign={sign} roster={roster} dial={!!dial} desk={desk} />} plain={plain}
      canResign={ready} actions={tools} onResign={player && resign ? () => client.tableResign(g.id) : undefined}
      resignNote={g.players.length > 2 ? "기권하면 남은 게임은 자동으로 진행되고 다시 참여할 수 없어요." : undefined}
      menuActions={menu}>
      <section className="table-match" data-game={g.type} data-hand={!!hand?.cards.length || !!watching} data-turn={active && !plain ? "mine" : undefined}>
        <div className="table-place">
          {table ? table({ view3d, label, desk }) : <TableView view3d={view3d} game={g.type} across={ACROSS} down={deep} Table={Things3D}
            scene={{ art, ground, cloth, things, bursts, cue, dial, deep, tilt, over, tray, page, stacked, theatre, hushed, active: choosing, quiet: plain, label, onPick: pick, onAbout, desk }} />}
        </div>
        {show}
        {!bar && <p className="sr-only" role="status" aria-live="polite">{g.phase === "playing" ? status : ""}</p>}
        {bar && (g.phase === "playing" || finale) && <BottomBar className={silent ? "table-actions table-silent" : "table-actions"} mine={active && !plain}>
          {silent ? <p role="status" aria-live="polite" className={holdup(match) ? "table-held" : "pb-sr-only"}>{holdup(match) || status}</p> : <div className="table-say">
            <p role="status" aria-live="polite">{status}</p>
            <div className="table-buttons">{between
            ? <>{round && <button type="button" className="secondary-button" onClick={() => setSeen("")}>{t("결과 보기")}</button>}{player && next}</>
            : actions}</div>
          </div>}
          {watching && <div className="table-watch" role="group" aria-label={t("패를 볼 참가자")}>
            {seats.map((seat) => <button key={seat} type="button" aria-pressed={match.watched === seat} data-turn={match.turn(seat)}
              style={{ "--seat": seatColor(g.teams?.[seat] ?? seat) } as CSSProperties} onClick={() => match.watch(seat)}><span>{match.name(seat)}</span></button>)}
          </div>}
          {!!hand?.cards.length && art && <CardHand key={watching ? match.watched : "own"} {...hand} art={art} active={choosing} label={watching ? match.name(match.watched) : t("내 손패")} />}
        </BottomBar>}
        {between && round && seen !== here && <GameDialog title={round.title} className="table-round" photo={g.type} icon={<Award />} onClose={() => setSeen(here)}>
          {round.body}
          <div className="dialog-actions"><button type="button" className="secondary-button" onClick={() => setSeen(here)}>{t("판 보기")}</button>{player && next}</div>
        </GameDialog>}
        <GameResultDialog gameId={g.id} finished={g.phase === "finished" && connected && !finale} players={g.players} winnerIds={g.winnerIds}
          result={g.result} room={room} viewerId={viewerId} canReturn={!pending && connected} onReturn={client.returnToRoom}
          playedMs={gomokuElapsedMs(g, g.finishedAt ?? 0)} scores={points ? g.scores : undefined} notes={note && seats.map(note)} ranking={ranking}>
          {summary}
        </GameResultDialog>
      </section>
    </MatchRoomShell>
  );
}
/** Says why nobody can play right now, if that is so. */
export function holdup({ room, t, paused, connected }: Pick<TableMatchState, "room" | "t" | "paused" | "connected">): string {
  if (connected && room.loading) return t("곧 시작해요.");
  return !connected || paused ? t("참가자가 다시 연결되기를 기다리고 있어요.") : "";
}
/** Says whose turn it is while the viewer waits. */
export function waiting({ room, game, t, paused, connected, turn, seats, name }: TableMatchState): string {
  const halted = holdup({ room, t, paused, connected });
  if (halted) return halted;
  const others = seats.filter(turn);
  if (others.length !== 1) return t(game.turnIds.length ? "다른 참가자를 기다리고 있어요." : "잠시만 기다려 주세요.");
  return `${name(others[0])} · ${t("차례를 기다리고 있어요.")}`;
}
