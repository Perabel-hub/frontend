"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { BoardMatch } from "@/features/perabel/games/board/board-match";
import { BoardNotice } from "@/features/perabel/games/board/board-show";
import { stoneMoves, useBoardMatch, type BoardGameProps } from "@/features/perabel/games/board/use-board-match";
import { GoAmbienceSetting } from "@/features/perabel/games/go/go-ambience-setting";
import { GoCountShow, useEndSound } from "@/features/perabel/games/go/go-count-show";
import { koPoints } from "@/features/perabel/games/go/go-events";
import { GoTable } from "@/features/perabel/games/go/go-table";
import { takeLength } from "@/features/perabel/games/go/go-timing";
import type { GoState } from "@/features/perabel/games/go/scene/go-scene";
import { useGoSound } from "@/features/perabel/games/go/sound/use-go-sound";
import { useGoClock } from "@/features/perabel/games/go/use-go-clock";
import { runOf, useGoCount } from "@/features/perabel/games/go/use-go-count";
import { clock } from "@/features/perabel/shared/effects/clock";
import type { BoardView } from "@/features/perabel/shared/types";
import { useTouchDevice } from "@/features/perabel/shared/use-touch-device";

/** How long a second try on a point of ko stays silent. */
const REFUSED = 600;

/** The match as it is counted beside the board: prisoners are only added once they have left the board. */
function useLatePrisoners(g: BoardView): BoardView {
  const run = runOf(g), [told, setTold] = useState({ run, captures: g.captures });
  const more = told.run === run && g.phase === "playing" ? Math.max(g.captures[0] - told.captures[0], g.captures[1] - told.captures[1]) : 0;
  const [black, white] = g.captures;
  useEffect(() => {
    const timer = setTimeout(() => setTold({ run, captures: [black, white] }), more > 0 ? takeLength(more) + 90 : 0);
    return () => clearTimeout(timer);
  }, [run, black, white, more]);
  return more > 0 ? { ...g, captures: told.captures } : g;
}

export function GoGame(props: BoardGameProps) {
  const t = useTranslation();
  const match = useBoardMatch(props);
  const { game: g, room, scoring, viewerId, move, status, player, paused, canMove } = match;
  const moves = stoneMoves(match);
  const touch = useTouchDevice();
  const sound = useGoSound(), count = useGoCount(g), overview = useLatePrisoners(g);
  useGoClock(g, { running: status === "connected" && !paused, viewerId }, sound);
  useEndSound(g, count, sound, viewerId);
  // Whatever happened while the connection was gone is shown as it is now, and not played.
  const [link, setLink] = useState({ status, times: 0 });
  if (link.status !== status) setLink({ status, times: link.times + Number(status === "connected") });
  const ko = useMemo(() => koPoints(g), [g]), refusedAt = useRef(-Infinity);
  const [refused, setRefused] = useState<GoState["refused"]>(null);
  const [candidate, setCandidate] = useState<{ id: string; ply: number; to: number } | null>(null);
  const confirm = touch && g.phase === "playing" && player;
  const selected = confirm && canMove && candidate?.id === g.id && candidate.ply === g.moves.length &&
    moves.destinations.has(candidate.to) ? candidate.to : null;
  function preview(to: number) {
    if (selected === to) return;
    setCandidate(moves.destinations.has(to) ? { id: g.id, ply: g.moves.length, to } : null);
  }
  function click(i: number) {
    if (scoring && g.board[i]) {
      void move({ action: "dead", to: i });
      return;
    }
    if (canMove && ko.includes(i)) {
      const now = clock.now();
      if (now - refusedAt.current < REFUSED) return;
      refusedAt.current = now;
      sound.refuse();
      setRefused({ at: i, times: (refused?.times ?? 0) + 1 });
      return;
    }
    if (confirm && canMove) preview(i);
    else moves.click(i);
  }
  const place = {
    kind: "place" as const, disabled: selected === null,
    label: selected === null ? t("착수") : `${"ABCDEFGHJKLMNOPQRST"[selected % g.width]}${g.height - Math.floor(selected / g.width)} ${t("착수")}`,
    onPress: () => { if (selected !== null) void move({ to: selected }).then((done) => { if (done) setCandidate(null); }); },
  };
  const go: Omit<GoState, "board" | "moves" | "last" | "own" | "canPlace" | "selected" | "captures" | "dead"> = {
    run: runOf(g), link: link.times, phase: g.phase === "setup" ? "playing" : g.phase, passed: !!g.moves.at(-1)?.pass, turn: g.turnId === g.players[1] ? 1 : 0,
    mine: player && g.phase === "playing" && g.turnId === viewerId && !paused && status === "connected",
    ko, blocked: canMove ? g.board.flatMap((code, i) => (!code && !moves.destinations.has(i) && !ko.includes(i) ? [i] : [])) : [], refused,
    ...count.scene,
  };
  return (
    <BoardMatch
      match={match}
      place={touch && player ? place : undefined}
      labels={["흑", "백"]}
      destinations={moves.destinations}
      click={click}
      selected={selected}
      passLabel={t("패스")}
      scoreNote="집계에 덤이 포함되었어요."
      own={{
        table: (scene, view3d) => <GoTable view3d={view3d} scene={{ ...scene, sound, state: { ...scene.state, ...go } }} />,
        waiting: count.showing,
        ending: count.ending ?? undefined,
        overview,
        menuOptions: <GoAmbienceSetting />,
        shows: <>
          <GoCountShow game={g} room={room} count={count} />
          {refused && <BoardNotice key={refused.times} onDone={() => setRefused(null)}>{t("패 자리예요. 다른 곳에 한 수를 둔 뒤 둘 수 있어요.")}</BoardNotice>}
        </>,
      }}
      actions={
        g.phase === "scoring" && player && (
          <>
            <button
              className="primary-button"
              disabled={!scoring || g.scoringApproved?.includes(viewerId)}
              onClick={() => { sound.press(); void move({ action: "approve" }); }}
            >
              <Check size={16} />
              {g.scoringApproved?.includes(viewerId)
                ? t("상대 동의 대기")
                : t("계가 동의")}
            </button>
            <button
              className="secondary-button"
              disabled={!scoring}
              onClick={() => void move({ action: "resume" })}
            >{t("대국 계속")}
            </button>
          </>
        )
      }
      info={g.phase === "scoring" && <p>
        {g.score && <>{t(`면적 · 흑 ${g.score[0]} / 백 ${g.score[1]} · 백 덤 ${g.komi ?? 0}집 포함`)}<br /></>}
        {t("사석을 눌러 표시하고 양쪽이 동의하면 종료됩니다.")}
      </p>}
    />
  );
}
