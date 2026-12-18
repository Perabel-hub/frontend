"use client";
import { useState } from "react";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  Eye,
  Gamepad2,
  LogOut,
  Pencil,
  Play,
  LockKeyhole,
} from "lucide-react";
import { RoomRoster } from "@/features/perabel/room/room-roster";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { MobileRoomChat } from "@/features/perabel/room/mobile-room-chat";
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
    [settings, setSettings] = useState(false),
    [roomSettings, setRoomSettings] = useState(false);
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
        <RoomOptions
          room={room}
          mode="room"
          open={roomSettings}
          onOpenChange={setRoomSettings}
          hideTrigger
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
                {host && (
                  <button
                    className="lounge-edit"
                    aria-label="방 설정"
                    onClick={() => setRoomSettings(true)}
                  >
                    <Pencil size={21} />
                  </button>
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
          {room.status === "playing" && (
            <p className="room-return-wait" role="status">
              다른 참가자가 결과를 확인하고 있어요. 모두 돌아오면 다음 게임을
              시작할 수 있어요.
            </p>
          )}
          <div className="lounge-layout">
            <section className="lounge-people" aria-label="참가자와 관전자">
              <RoomRoster
                room={room}
                actions={host && (
                  <div className="lounge-actions">
                    <button
                      className="lounge-select"
                      onClick={() => setSelecting(true)}
                    >
                      <Gamepad2 size={20} aria-hidden="true" />
                      게임 선택
                    </button>
                    <RoomOptions
                      room={room}
                      open={settings}
                      onOpenChange={setSettings}
                      label="게임 설정"
                      mode="game"
                    />
                  </div>
                )}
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
            <RoomChat room={room} />
          </div>
        </motion.div>
        <MobileRoomChat room={room} />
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
