"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { AnyGame, Effect, EffectTools, Shot } from "@/features/perabel/effects/effect";
import { loadEffects } from "@/features/perabel/effects/effects";
import { EffectsPanel } from "@/features/perabel/effects/effects-panel";
import { EffectsTools, type Order } from "@/features/perabel/effects/effects-tools";
import { EntranceContext } from "@/features/perabel/room/room-entrance";
import { GameContext, useGameClient } from "@/features/perabel/shared/room-provider";
import type { GameClient, GameSnapshot } from "@/features/perabel/shared/room-socket";
import { clock, luck } from "@/features/perabel/shared/effects/clock";
import type { GameRoom } from "@/features/perabel/shared/types";

const NAMES = ["Emma", "Liam", "Olivia", "Noah", "Mia", "Lucas", "Ethan"];
/** How long the last state of a show is looked at, unless the show says otherwise. */
const REST = 5000;
let runs = 0;

/** A client that shows this state and sends nothing. Leaving the match only ends the show. */
export function stageClient(client: GameClient, snapshot: GameSnapshot, rest: () => void, answer?: (action: Record<string, unknown>) => void): GameClient {
  const quiet = Object.fromEntries(Object.keys(client).map((name) => [name, async () => undefined]));
  const leave = async () => rest();
  const boardMove = async (_id: string, _count: number, action: Record<string, unknown>) => answer?.(action);
  return { ...quiet, boardMove, getSnapshot: () => snapshot, getServerSnapshot: () => snapshot, subscribe: () => () => {}, returnToRoom: leave, stopGame: leave } as unknown as GameClient;
}
/** The room as the game on the stage sees it: nobody is away, and bots sit beside the viewer. */
export function stageRoom(room: GameRoom, game: AnyGame, viewerId: string): GameRoom {
  const own = room.memberProfiles?.[viewerId];
  return {
    ...room, hostId: viewerId, players: game.players, spectatorIds: [], maxPlayer: game.players.length, chat: [], disconnected: {}, loading: undefined, returnedIds: [], status: "playing",
    memberProfiles: { ...(own && { [viewerId]: own }), ...Object.fromEntries(game.players.slice(1).map((id, i) => [id, { name: NAMES[i], photo: "" }])) },
    gomoku: room.gameType === "gomoku" || !room.gameType ? game as GameRoom["gomoku"] : null,
    boardGame: "board" in game && "legalMoves" in game ? game : null,
    tableGame: "view" in game ? game : null,
  };
}
/** Prepares one run. Every run has an id of its own, so that nothing counts as already seen. */
export function rehearse(effect: Effect, viewerId: string): Shot[] {
  return effect.shots({ id: `show-${++runs}`, now: Date.now(), players: [viewerId, ...Array.from({ length: effect.players - 1 }, (_, i) => `show:${i + 1}`)] });
}

/** What is seen before a show is chosen. A choice before the match lies over the whole page, also over the list, so it is never that. */
export const opening = (effects: readonly Effect[], viewerId: string) => effects.map((effect) => rehearse(effect, viewerId)).find(([{ game }]) => game.phase !== "setup")!;

type Props = { room: GameRoom; /** The real match waits for the viewer. */ called: boolean; onClose: () => void; children: (room: GameRoom) => ReactNode };
/** Plays the shows of a game on the viewer's own screen, in place of the real match. */
export function EffectsStage({ room, called, onClose, children }: Props) {
  const t = useTranslation(), { client, viewerId } = useGameClient(), type = room.gameType ?? "gomoku";
  const [{ effects, tools }, setList] = useState<{ effects: Effect[]; tools?: EffectTools }>({ effects: [] }), [order, setOrder] = useState<Order>("once"), [current, setCurrent] = useState<Effect | null>(null), [failed, setFailed] = useState(false);
  const [run, setRun] = useState<{ shots: Shot[]; at: number } | null>(null), [ready, setReady] = useState(false), [playing, setPlaying] = useState(false);
  useEffect(() => {
    let gone = false;
    loadEffects(type).then((list) => {
      if (gone) return;
      setList(list);
      setRun({ shots: opening(list.effects, viewerId), at: 0 });
    }, () => { if (!gone) setFailed(true); });
    return () => { gone = true; };
  }, [type, viewerId]);
  const play = useCallback((effect: Effect) => {
    luck.again();
    setCurrent(effect); setRun({ shots: rehearse(effect, viewerId), at: 0 }); setPlaying(true);
  }, [viewerId]);
  useEffect(() => {
    // The first state is seen on a finished table, so that nothing of the show is missed.
    if (!run || !playing || !ready) return;
    if (run.at >= run.shots.length - 1) return order === "once" || !current ? undefined : clock.after(current.rest ?? REST, () => play(order === "again" ? current : effects[(effects.indexOf(current) + 1) % effects.length]));
    return clock.after(run.shots[run.at].wait, () => setRun((now) => now === run ? { ...run, at: run.at + 1 } : now));
  }, [run, playing, ready, order, current, effects, play]);
  const game = run?.shots[run.at].game;
  const stage = useMemo(() => {
    if (!game) return null;
    const shown = stageRoom(room, game, viewerId);
    return { room: shown, client: stageClient(client, { ...client.getSnapshot(), room: shown, status: "connected", pending: false, error: "", chatOutbox: [] }, () => {
      setPlaying(false);
      setRun((now) => now && { shots: now.shots[0].game.phase === "setup" ? opening(effects, viewerId) : now.shots, at: 0 });
    }, (action) => {
      const shots = current?.answer?.(game, action);
      if (shots) setRun({ shots, at: 0 });
    }) };
  }, [game, room, viewerId, client, current, effects]);
  const entrance = useMemo(() => ({ phase: null, onReady: setReady }), []);
  return <>
    {stage && <GameContext.Provider value={stage.client}><EntranceContext value={entrance}>{children(stage.room)}</EntranceContext></GameContext.Provider>}
    <EffectsPanel effects={effects} current={current} disabled={!ready} closeLabel={t("대국으로 돌아가기")} onClose={onClose}
      notice={failed ? t("연출 목록을 불러오지 못했어요.") : called ? t("지금 내 차례예요.") : undefined}
      onPlay={play} tools={effects.length > 0 && <EffectsTools tools={tools} order={order} onOrder={setOrder} />} />
  </>;
}
