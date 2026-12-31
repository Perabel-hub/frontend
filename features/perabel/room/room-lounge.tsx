"use client";
import { GameCategories } from "@/features/perabel/shared/game-categories";
import { useTranslation } from "@/features/i18n/language-provider";
import Image from "next/image";
import { useState } from "react";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  Dices,
  Eye,
  Gamepad2,
  LogOut,
  Play,
  LockKeyhole,
  Settings,
  Settings2,
} from "lucide-react";
import { RoomRoster } from "@/features/perabel/room/room-roster";
import { MobileRoomChat } from "@/features/perabel/room/mobile-room-chat";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { RoomOptions } from "@/features/perabel/room/room-options";
import { RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { ConnectionDialog } from "@/features/perabel/shared/reconnect-dialog";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { maxPlayers, playerCounts, seatLimit, type GameRoom, type GameType } from "@/features/perabel/shared/types";
import { GAME_OPTIONS, optionLabel } from "@/features/perabel/shared/game-options";
import { GameChoiceIcon } from "@/features/perabel/lobby/game-choice-icon";
import { gameDetails } from '@/features/perabel/shared/game-catalog';
import { GamePreview } from '@/features/perabel/shared/game-preview';
import "@/features/perabel/room/room-lounge.css";

const bannerPieces: Partial<Record<GameType, string[]>> = {
  gomoku: ["●", "●", "●", "●", "●", "○"],
  go: ["●", "○", "○", "●", "○", "●", "●", "○", "●"],
  chess: ["♞", "♔", "♟"],
  janggi: ["楚", "漢", "馬"],
  othello: ["●", "○", "○", "●"],
  yutnori: ["도", "개", "걸", "윷", "모"],
  skullking: ["☠", "⚓", "♛"],
  tichu: ["龍", "鳳", "狗", "雀"],
  mighty: ["♠", "♦", "♥", "♣"],
  yacht: ["⚀", "⚁", "⚂", "⚃", "⚄"],
  mahjong: ["東", "南", "西", "北", "中"],
  dixit: ["☾", "✦", "☁"],
};
/** Games whose own 3D table stands in the banner instead of a few signs. */
const bannerPhotos: Partial<Record<GameType, string>> = { quoridor: "/textures/quoridor-table.webp" };

function GameSettingsSummary({ room, gameType }: { room: GameRoom; gameType: GameType }) {
  const t = useTranslation();
  const seconds = room.gomokuTurnSeconds ?? 60;
  const own = GAME_OPTIONS[gameType].map((option) => [option.label, optionLabel(option, room.gameOptions)]);
  const tableSeconds = room.gameOptions?.turnSeconds ?? 60;
  const rows = maxPlayers(gameType) > 2 ? [
    ["제한시간", tableSeconds ? `${tableSeconds}초` : "무제한"],
  ] : gameType === "gomoku" ? [
    ["제한시간", seconds === 0 ? "무제한" : seconds < 60 ? `${seconds}초` : `${Math.floor(seconds / 60)}분${seconds % 60 ? ` ${seconds % 60}초` : ""}`],
    ["오목판 크기", `${room.boardSize ?? 15} × ${room.boardSize ?? 15}`],
    ["3·3 금수", (room.gomokuForbidDoubleThree ?? true) ? "흑·백 모두 적용" : "미적용"],
    ["무르기", room.gomokuAllowUndo ? "허용" : "미허용"],
  ] : gameType === "go" ? [
    ["바둑판 크기", `${room.boardSize === 15 ? 19 : room.boardSize ?? 19} × ${room.boardSize === 15 ? 19 : room.boardSize ?? 19}`],
    ["접바둑", room.goHandicap ? `${room.goHandicap}점` : "없음"],
    ["덤", room.goKomi === 0 ? "없음" : `${room.goKomi ?? 6.5}집`],
    ["제한시간", room.goTurnSeconds ? `${room.goTurnSeconds}초` : "무제한"],
  ] : [
    ["제한시간", (room.boardTurnSeconds ?? 60) ? `${room.boardTurnSeconds ?? 60}초` : "무제한"],
  ];
  return (
    <>
      <div className="lounge-rule-game">
        <GameChoiceIcon type={gameType} size={24} />
        <strong>{t(gameDetails(gameType).label)}</strong>
      </div>
      <dl className="lounge-rule-list">
        {[...rows, ...own].map(([label, value]) => (
          <div key={label}><dt>{t(label)}</dt><dd>{typeof value === "string" ? t(value) : value}</dd></div>
        ))}
      </dl>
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
  const t = useTranslation();
  const { viewerId, client, status, pending } = useGameClient();
  const { profile } = useRoomProfile();
  const [selecting, setSelecting] = useState(false),
    [roomSettings, setRoomSettings] = useState(false),
    [settings, setSettings] = useState(false);
  const reduced = useReducedMotion();
  const gameType = room.gameType ?? "gomoku";
  const host = room.hostId === viewerId;
  const disabled =
    pending || status !== "connected" || room.status !== "watting";
  const capacity = seatLimit(room);
  const counts = playerCounts(gameType), enough = counts.includes(room.players.length) &&
    !(gameType === "yutnori" && room.gameOptions?.teams && room.players.length !== 4);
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
                  data-photo={!!bannerPhotos[gameType]}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.32 }}
                >
                  {bannerPhotos[gameType] && <Image src={bannerPhotos[gameType]} alt="" width={1120} height={437} unoptimized />}
                  {bannerPieces[gameType]?.map((piece, index) => (
                    <span key={index}>{piece}</span>
                  ))}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="lounge-heading-icon"><Image src={`/textures/game-previews/${gameType}.webp`} alt="" width={64} height={64} unoptimized /></span>
            <div>
              <div className="lounge-title">
                <h1>{room.name}</h1>
                {room.hasPassword && (
                  <LockKeyhole size={18} aria-label={t("비밀번호가 설정된 방")} />
                )}
              </div>
              <div className="lounge-counts">
                <span>
                  <Gamepad2 size={19} />{t("참가")}{" "}
                  <strong>
                    {room.players.length}/{capacity}
                  </strong>
                </span>
                <span>
                  <Eye size={19} />
                  {t("관전")} <strong>{room.spectatorIds?.length ?? 0}</strong>
                </span>
              </div>
            </div>
            <button
              className="lounge-leave"
              disabled={pending || status !== "connected"}
              onClick={() => void leave()}
            >
              <LogOut size={21} />{t("방 나가기")}
            </button>
          </section>
          <div className="lounge-layout">
            <section className="lounge-people" aria-label="참가자와 관전자">
              <RoomRoster
                room={room}
                actions={(
                  <div className="lounge-actions">
                    <MobileRoomChat room={room} />
                    {host && <>
                    <button className="lounge-room-edit" disabled={disabled} onClick={() => setRoomSettings(true)}>
                      <Settings2 size={17} aria-hidden="true" />{t("방 설정")}
                    </button>
                    <button className="lounge-select" disabled={disabled} onClick={() => setSelecting(true)}>
                      <Gamepad2 size={17} aria-hidden="true" />{t("게임 선택")}
                    </button>
                    </>}
                    <button className="lounge-game-settings" onClick={() => setSettings(true)}>
                      <Settings size={17} aria-hidden="true" />{t("게임 설정")}
                    </button>
                  </div>
                )}
                playerChat={<RoomChat room={room} />}
                playerFooter={
                  <>
                  {host && !enough && maxPlayers(gameType) > 2 && (
                    <p className="lounge-start-note" role="status">
                      {(gameType === "yutnori" && room.gameOptions?.teams ? [4] : counts).join(", ")}{t("명이 모이면 시작할 수 있어요.")}
                    </p>
                  )}
                  <button
                    className="lounge-start"
                    disabled={
                      !host ||
                      disabled ||
                      !enough ||
                      room.players.some((id) => room.disconnected?.[id])
                    }
                    onClick={() => void client.startGame().catch(() => {})}
                  >
                    <Play size={21} fill="currentColor" aria-hidden="true" />
                    {host ? t("게임 시작") : t("방장 시작 대기")}
                  </button>
                  </>
                }
              />
            </section>
            <aside className="lounge-settings-panel">
              <header className="lounge-rule-heading">
                <h2>{t("게임 설정")}</h2>
                {host && (
                  <button className="lounge-rule-edit" aria-label={t("게임 설정 수정")} title={t("게임 설정 수정")} disabled={disabled} onClick={() => setSettings(true)}>
                    <Settings size={20} aria-hidden="true" />
                  </button>
                )}
              </header>
              <GameSettingsSummary room={room} gameType={gameType} />
            </aside>
          </div>
        </motion.div>
        {status !== "connected" && <ConnectionDialog status={status} />}
        {host && roomSettings && <RoomOptions room={room} mode="room" open hideTrigger onOpenChange={setRoomSettings} />}
        {settings && <RoomOptions key={gameType} room={room} mode="game" open hideTrigger onOpenChange={setSettings} />}
        {host && selecting && (
          <GameDialog
            icon={<Dices />}
            title={t("게임 선택")}
            onClose={() => setSelecting(false)}
            className="lounge-dialog"
          >
            <div className="lounge-game-list">
              <GameCategories selected={room.gameType ?? "all"}>
                {games => (
                  <div className="lounge-game-grid">
                    {games.map((type) => (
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
                )}
              </GameCategories>
            </div>
          </GameDialog>
        )}
      </div>
    </RoomIdentity>
  );
}
