"use client";
import { useState } from "react";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  Eye,
  Gamepad2,
  Grid3X3,
  LogOut,
  Pencil,
  Play,
  Spade,
  LockKeyhole,
} from "lucide-react";
import { RoomRoster } from "@/features/perabel/room/room-roster";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { MobileRoomChat } from "@/features/perabel/room/mobile-room-chat";
import { RoomOptions } from "@/features/perabel/room/room-options";
import { RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import type { GameRoom } from "@/features/perabel/shared/types";
import "@/features/perabel/room/room-lounge.css";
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
  const host = room.hostId === viewerId;
  const disabled =
    pending || status !== "connected" || room.status !== "watting";
  const capacity = Math.min(room.gameType === "gomoku" ? 2 : 7, room.maxPlayer);
  return (
    <RoomIdentity value={{ viewerId, profile, profiles: room?.memberProfiles }}>
      <div className="room-lounge">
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
            <span className="lounge-heading-icon">
              <Gamepad2 size={36} />
            </span>
            <div>
              <div className="lounge-title">
                <h1>{room.name}</h1>
                {room.hasPassword && (
                  <LockKeyhole size={18} aria-label="비밀번호가 설정된 방" />
                )}
                {host && (
                  <button
                    className="lounge-edit"
                    aria-label="방 이름 변경"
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
            <span className="lounge-selected">
              {room.gameType === "gomoku" ? (
                <Grid3X3 size={17} />
              ) : (
                <Spade size={17} />
              )}{" "}
              {room.gameType === "gomoku" ? "오목" : "7홀덤"}
            </span>
          </section>
          {room.status === "playing" && (
            <p className="room-return-wait" role="status">
              다른 참가자가 결과를 확인하고 있어요. 모두 돌아오면 다음 게임을
              시작할 수 있어요.
            </p>
          )}
          <div className="lounge-layout">
            <section className="lounge-people" aria-label="참가자와 관전자">
              <RoomRoster room={room} />
            </section>
            <RoomChat room={room} />
          </div>
        </motion.div>
        <footer className="lounge-toolbar">
          <button
            className="lounge-leave"
            disabled={pending || status !== "connected"}
            onClick={() => void leave()}
          >
            <LogOut size={21} />방 나가기
          </button>
          <div className="lounge-actions">
            <button
              className="lounge-select"
              onClick={() => setSelecting(true)}
            >
              <Gamepad2 size={23} />
              게임 선택
            </button>
            <RoomOptions
              room={room}
              open={settings}
              onOpenChange={setSettings}
              label="게임 설정"
              mode="game"
            />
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
              <Play size={21} fill="currentColor" />
              {host ? "게임 시작" : "방장 시작 대기"}
            </button>
          </div>
        </footer>
        <MobileRoomChat room={room} />
        {selecting && (
          <GameDialog
            title="게임 선택"
            onClose={() => setSelecting(false)}
            className="lounge-dialog"
          >
            <div className="lounge-game-list">
              {(["gomoku", "poker"] as const).map((type) => (
                <button
                  key={type}
                  disabled={!host || disabled}
                  aria-pressed={room.gameType === type}
                  onClick={async () => {
                    try {
                      if (room.gameType !== type) await client.selectGame(type);
                      setSelecting(false);
                    } catch {}
                  }}
                >
                  <span className={`lounge-game-icon ${type}`}>
                    {type === "gomoku" ? (
                      <Grid3X3 size={29} />
                    ) : (
                      <Spade size={29} />
                    )}
                  </span>
                  <span>
                    <strong>{type === "gomoku" ? "오목" : "7홀덤"}</strong>
                    <small>
                      {type === "gomoku"
                        ? "2명 · 한 수씩 이어가는 대결"
                        : "2~7명 · 텍사스 홀덤"}
                    </small>
                  </span>
                  {room.gameType === type && (
                    <Check className="lounge-game-check" size={22} />
                  )}
                </button>
              ))}
            </div>
            {!host && <p>게임은 방장이 선택할 수 있어요.</p>}
          </GameDialog>
        )}
      </div>
    </RoomIdentity>
  );
}
