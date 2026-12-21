"use client";
import { useState } from "react";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  Eye,
  Gamepad2,
  LogOut,
  Play,
  LockKeyhole,
  Settings,
  Settings2,
} from "lucide-react";
import { RoomRoster } from "@/features/perabel/room/room-roster";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { RoomOptions } from "@/features/perabel/room/room-options";
import { RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import type { GameRoom, GameType } from "@/features/perabel/shared/types";
import { GameChoiceIcon } from "@/features/perabel/lobby/game-choice-icon";
import { GAME_CATEGORIES, gameDetails } from '@/features/perabel/shared/game-catalog';
import { GamePreview } from '@/features/perabel/shared/game-preview';
import "@/features/perabel/room/room-lounge.css";

const bannerPieces = {
  gomoku: ["●", "●", "●", "●", "●", "○"],
  go: ["●", "○", "○", "●", "○", "●", "●", "○", "●"],
  chess: ["♞", "♔", "♟"],
  janggi: ["楚", "漢", "馬"],
  othello: ["●", "○", "○", "●"],
  poker: ["♠", "♥", "♣"],
} satisfies Record<GameType, string[]>;

function GameRuleSummary({ room, gameType }: { room: GameRoom; gameType: GameType }) {
  const seconds = room.gomokuTurnSeconds ?? 60;
  const rows = gameType === "gomoku" ? [
    ["오목판 크기", `${room.boardSize ?? 15} × ${room.boardSize ?? 15}`],
    ["3·3 금수", (room.gomokuForbidDoubleThree ?? true) ? "흑·백 모두 적용" : "미적용"],
    ["한 수 제한 시간", seconds === 0 ? "무제한" : seconds < 60 ? `${seconds}초` : `${Math.floor(seconds / 60)}분${seconds % 60 ? ` ${seconds % 60}초` : ""}`],
    ["무르기", room.gomokuAllowUndo ? "허용" : "미허용"],
  ] : gameType === "go" ? [
    ["바둑판 크기", `${room.boardSize === 15 ? 19 : room.boardSize ?? 19} × ${room.boardSize === 15 ? 19 : room.boardSize ?? 19}`],
    ["착수 시간 제한", "없음"],
  ] : gameType === "poker" ? [
    ["시작 골드", "1,000 G"],
    ["라운드", "10"],
    ["참가 인원", "2~7명"],
  ] : [
    ["대국 인원", "2명"],
    ["착수 시간 제한", "없음"],
  ];
  const rules = gameType === "gomoku" ? [
    "흑돌부터 번갈아 착수",
    "가로·세로·대각선으로 다섯 돌 이상 연결하면 승리",
    "두 플레이어가 합의하면 무승부",
  ] : gameType === "poker" ? ["텍사스 홀덤", "자유 금액 베팅 · 올인 · 사이드 팟"] : gameDetails(gameType).rules.split(" · ");
  return (
    <>
      <div className="lounge-rule-game">
        <GameChoiceIcon type={gameType} size={24} />
        <strong>{gameDetails(gameType).label}</strong>
      </div>
      <dl className="lounge-rule-list">
        {rows.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <div className="lounge-rule-description">
        <h3>게임 규칙</h3>
        <ul>{rules.map(rule => <li key={rule}>{rule}</li>)}</ul>
      </div>
    </>
  );
}

export function RoomLounge({
  room,
  leave,
  onCopy,
  copyStatus,
}: {
  room: GameRoom;
  leave: () => Promise<void>;
  onCopy: () => Promise<void>;
  copyStatus: string;
}) {
  const { viewerId, client, status, pending } = useGameClient();
  const { profile } = useRoomProfile();
  const [selecting, setSelecting] = useState(false),
    [roomSettings, setRoomSettings] = useState(false),
    [settings, setSettings] = useState(false);
  const reduced = useReducedMotion();
  const gameType = room.gameType ?? "poker";
  const host = room.hostId === viewerId;
  const disabled =
    pending || status !== "connected" || room.status !== "watting";
  const capacity = Math.min(gameDetails(room.gameType).playerLimit, room.maxPlayer);
  return (
    <RoomIdentity value={{ viewerId, profile, profiles: room?.memberProfiles }}>
      <div className="room-lounge" data-duel={capacity === 2}>
        <PerabelHeader
          roomCode={room.roomCode}
          onCopy={onCopy}
          copyStatus={copyStatus}
        />
        <motion.div
          className="lounge-content"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <section className="lounge-heading">
            <span className="lounge-banner-art" aria-hidden="true">
              <AnimatePresence initial={false}>
                <motion.span
                  key={gameType}
                  className="lounge-banner-board"
                  data-game={gameType}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.32 }}
                >
                  {bannerPieces[gameType].map((piece, index) => (
                    <span key={index}>{piece}</span>
                  ))}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="lounge-heading-icon">
              <GameChoiceIcon type={gameType} size={32} />
            </span>
            <div>
              <div className="lounge-kicker">{gameDetails(room.gameType).label} · 대기실</div>
              <div className="lounge-title">
                <h1>{room.name}</h1>
                {room.hasPassword && (
                  <LockKeyhole size={18} aria-label="비밀번호가 설정된 방" />
                )}
              </div>
              <div className="lounge-counts">
                <span>
                  <Gamepad2 size={19} />
                  참가 인원{" "}
                  <strong>
                    {room.players.length}/{capacity}
                  </strong>
                </span>
                <span>
                  <Eye size={19} />
                  관전 인원 <strong>{room.spectatorIds?.length ?? 0}</strong>
                </span>
              </div>
            </div>
            <button
              className="lounge-leave"
              disabled={pending || status !== "connected"}
              onClick={() => void leave()}
            >
              <LogOut size={21} />방 나가기
            </button>
          </section>
          <div className="lounge-layout">
            <section className="lounge-people" aria-label="참가자와 관전자">
              <RoomRoster
                room={room}
                actions={host && (
                  <div className="lounge-actions">
                    <button className="lounge-room-edit" disabled={disabled} onClick={() => setRoomSettings(true)}>
                      <Settings2 size={17} aria-hidden="true" />방 설정
                    </button>
                    <button className="lounge-select" disabled={disabled} onClick={() => setSelecting(true)}>
                      <Gamepad2 size={17} aria-hidden="true" />게임 선택
                    </button>
                  </div>
                )}
                playerChat={<RoomChat room={room} />}
                playerFooter={
                  <button
                    className="lounge-start"
                    disabled={
                      !host ||
                      disabled ||
                      room.players.length < 2 ||
                      Object.keys(room.disconnected ?? {}).length > 0
                    }
                    onClick={() => void client.startGame().catch(() => {})}
                  >
                    <Play size={21} fill="currentColor" aria-hidden="true" />
                    {host ? "게임 시작" : "방장 시작 대기"}
                  </button>
                }
              />
            </section>
            <aside className="lounge-settings-panel">
              <header className="lounge-rule-heading">
                <h2>게임 설정</h2>
                {host && (gameType === "gomoku" || gameType === "go") && (
                  <button className="lounge-rule-edit" aria-label="게임 설정 수정" title="게임 설정 수정" disabled={disabled} onClick={() => setSettings(true)}>
                    <Settings size={20} aria-hidden="true" />
                  </button>
                )}
              </header>
              <GameRuleSummary room={room} gameType={gameType} />
            </aside>
          </div>
        </motion.div>
        {host && roomSettings && <RoomOptions room={room} mode="room" open hideTrigger onOpenChange={setRoomSettings} />}
        {host && settings && <RoomOptions key={gameType} room={room} mode="game" open hideTrigger onOpenChange={setSettings} />}
        {host && selecting && (
          <GameDialog
            title="게임 선택"
            onClose={() => setSelecting(false)}
            className="lounge-dialog"
          >
            <div className="lounge-game-list">
              {GAME_CATEGORIES.map(category => (
                <section className="lounge-game-category" key={category.id}>
                  <h3>{category.label}</h3>
                  <div className="lounge-game-grid">
              {category.games.map((type) => (
                <button
                  key={type}
                  className={type}
                  disabled={disabled}
                  aria-pressed={room.gameType === type}
                  onClick={async () => {
                    try {
                      if (room.gameType !== type) await client.selectGame(type);
                      setSelecting(false);
                    } catch {}
                  }}
                >
                  <GamePreview type={type} />
                  {room.gameType === type && (
                    <Check className="lounge-game-check" size={22} />
                  )}
                </button>
              ))}
                  </div>
                </section>
              ))}
            </div>
          </GameDialog>
        )}
      </div>
    </RoomIdentity>
  );
}
