"use client";

import { RoomOptions } from "@/features/perabel/room/room-options";
import Link from "next/link";
import { ArrowRight, Plus, RefreshCw, Spade, WifiOff } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import type { GameType } from "@/features/perabel/shared/types";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { CreateRoomForm } from "@/features/perabel/lobby/create-room-form";
import { getLobbyRoom, LobbyRoomList } from "@/features/perabel/lobby/lobby-room-list";
import "@/features/perabel/lobby/lobby.css";

export function PerabelLobby() {
  const {
    rooms,
    room: currentRoom,
    client,
    loading,
    error,
    status,
    pending,
  } = useGameClient();
  const router = useRouter();
  const [filter, setFilter] = useState<GameType | "all">("all");
  const [creating, setCreating] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const reduced = useReducedMotion();
  const connected = status === "connected";
  const canCreate = connected && !pending && !currentRoom;
  const lobbyRooms = rooms
    .filter((room) => filter === "all" || (room.gameType ?? "poker") === filter)
    .map(getLobbyRoom);
  const visibleRooms = availableOnly
    ? lobbyRooms.filter(({ full }) => !full)
    : lobbyRooms;

  return (
    <div className="pb-lobby-shell">
      <PerabelHeader />
      <main className="pb-page pb-lobby">
        <motion.header
          className="pb-lobby-header"
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="pb-lobby-intro">
            <div>
              <span className="pb-lobby-eyebrow">
                친구와 함께하는 게임 라운지
              </span>
              <h1>로비</h1>
              <p>방에 참가하거나 진행 중인 대국을 관전해 보세요.</p>
            </div>
            <Button
              className="primary-button"
              disabled={!canCreate}
              onClick={() => setCreating(true)}
            >
              <Plus size={18} aria-hidden="true" /> 방 만들기
            </Button>
          </div>
        </motion.header>

        <motion.div
          className="pb-lobby-overview"
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: reduced ? 0 : 0.1 }}
        >
          <span>
            <i data-connected={connected} />
            {connected ? "실시간 연결" : "연결 확인 중"}
          </span>
          <span>
            <strong>{rooms.length}</strong> 전체 방
          </span>
          <span>
            <strong>
              {rooms.filter((room) => room.status === "playing").length}
            </strong>{" "}
            플레이 중
          </span>
        </motion.div>

        {creating && (
          <CreateRoomForm
            onClose={() => setCreating(false)}
            onCreated={(room) => {
              setCreating(false);
              router.push(`/rooms/${encodeURIComponent(room.roomCode)}`);
            }}
          />
        )}

        {currentRoom && (
          <motion.div layout={!reduced} className="pb-lobby-current">
            <div>
              <p>참여 중인 방</p>
              <strong>{currentRoom.name}</strong>
            </div>
            <div className="pb-lobby-current-actions">
              {currentRoom.status === "watting" && (
                <RoomOptions room={currentRoom} />
              )}
              <button
                className="text-button"
                disabled={pending || !connected}
                onClick={() => void client.leave().catch(() => {})}
              >
                방 나가기
              </button>
              <Link
                className="text-button"
                href={`/rooms/${encodeURIComponent(currentRoom.roomCode)}`}
              >
                돌아가기 <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </motion.div>
        )}

        <nav className="pb-game-filters" aria-label="게임 선택">
          {(["all", "gomoku", "poker"] as const).map((type) => (
            <motion.button
              key={type}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              aria-pressed={filter === type}
              onClick={() => setFilter(type)}
            >
              {type === "all"
                ? "모든 게임"
                : type === "gomoku"
                  ? "오목 · 2인"
                  : "7홀덤 · 2~7인"}
            </motion.button>
          ))}
        </nav>
        <motion.section
          aria-labelledby="pb-lobby-title"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: reduced ? 0 : 0.16 }}
        >
          <div className="pb-lobby-list-heading">
            <div className="pb-lobby-list-title">
              <h2 id="pb-lobby-title">방 목록</h2>
              <span className="pb-lobby-count">
                {availableOnly
                  ? `${visibleRooms.length} / ${rooms.length}`
                  : rooms.length}
                개
              </span>
            </div>
            <label className="pb-lobby-filter">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(event) => setAvailableOnly(event.target.checked)}
              />
              입장 가능한 방만
            </label>
          </div>

          <div aria-live="polite" aria-busy={loading}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={
                  loading
                    ? "loading"
                    : error
                      ? "error"
                      : visibleRooms.length
                        ? "rooms"
                        : "empty"
                }
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.15 }}
              >
                {loading ? (
                  <div className="pb-lobby-message">
                    <span>
                      <RefreshCw size={22} aria-hidden="true" />
                    </span>
                    <p>불러오는 중</p>
                  </div>
                ) : error ? (
                  <div className="pb-lobby-message">
                    <span>
                      <WifiOff size={22} aria-hidden="true" />
                    </span>
                    <h3>연결 오류</h3>
                    <p>{error}</p>
                    <button
                      className="text-button"
                      onClick={() =>
                        connected ? void client.refresh() : client.reconnect()
                      }
                    >
                      다시 시도 <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                ) : visibleRooms.length === 0 ? (
                  <div className="pb-lobby-message">
                    <span>
                      <Spade size={24} aria-hidden="true" />
                    </span>
                    <h3>
                      {rooms.length ? "입장 가능한 방 없음" : "개설된 방 없음"}
                    </h3>
                    {rooms.length > 0 && (
                      <button
                        className="text-button"
                        onClick={() => setAvailableOnly(false)}
                      >
                        전체 방 보기 <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ) : (
                  <LobbyRoomList
                    rooms={visibleRooms}
                    canEnter={connected && !pending}
                    currentRoomCode={currentRoom?.roomCode}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
