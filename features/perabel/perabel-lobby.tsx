"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Layers3,
  Plus,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useGameClient } from "./room-provider";
import { CreateRoomForm } from "./create-room-form";
import { normalizeRoomCode } from "./types";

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
  const reduced = useReducedMotion();
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const available = rooms.filter(
    (room) =>
      room.players.length + (room.spectatorIds?.length ?? 0) < room.maxPlayer,
  );
  const filtered = rooms.filter(
    (room) =>
      room.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()) &&
      (!availableOnly || available.includes(room)),
  );

  return (
    <main className="pb-page pb-lobby-page">
      {creating && (
        <CreateRoomForm
          onClose={() => setCreating(false)}
          onCreated={(room) => {
            setCreating(false);
            router.push(`/rooms/${encodeURIComponent(room.roomCode)}`);
          }}
        />
      )}
      <header className="pb-finder-heading">
        <Link href="/" className="pb-brand">
          Perabel<span>.</span>
        </Link>
      </header>
      <section aria-labelledby="pb-lobby-title" className="pb-panel">
        <div className="pb-section-heading">
          <div>
            <h2 id="pb-lobby-title">
              Lobby <span className="pb-count">{rooms.length}</span>
            </h2>
          </div>
          <div className="pb-lobby-actions">
            <Button
              className="primary-button"
              disabled={status !== "connected" || pending || !!currentRoom}
              onClick={() => setCreating(true)}
            >
              <Plus size={16} />방 생성
            </Button>
          </div>
        </div>
        {currentRoom && (
          <div className="pb-current-room">
            <span>현재 참여 중: {currentRoom.name}</span>
            <Link
              className="text-button"
              href={`/rooms/${encodeURIComponent(currentRoom.roomCode)}`}
            >
              대기방으로 돌아가기
            </Link>
            <button
              className="text-button"
              disabled={pending || status !== "connected"}
              onClick={() => void client.leave().catch(() => {})}
            >
              방 나가기
            </button>
          </div>
        )}
        <form
          className="pb-code-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (status !== "connected" || pending || currentRoom) return;
            try {
              const code = normalizeRoomCode(roomCode);
              setCodeError("");
              router.push(`/rooms/${encodeURIComponent(code)}`);
            } catch (cause) {
              setCodeError(
                cause instanceof Error
                  ? cause.message
                  : "방 코드를 확인해 주세요.",
              );
            }
          }}
        >
          <label htmlFor="pb-room-code">방 코드로 입장</label>
          <div className="pb-code-controls">
            <input
              id="pb-room-code"
              name="roomCode"
              placeholder="예: ABC123"
              value={roomCode}
              onChange={(event) => {
                setRoomCode(event.target.value.toUpperCase());
                setCodeError("");
              }}
              required
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={!!codeError}
              aria-describedby={codeError ? "pb-code-error" : undefined}
            />
            <button
              className="primary-button"
              type="submit"
              disabled={
                status !== "connected" ||
                pending ||
                !!currentRoom ||
                !roomCode.trim()
              }
            >
              코드로 입장
              <ArrowRight size={16} />
            </button>
          </div>
          {codeError && (
            <p id="pb-code-error" role="alert">
              {codeError}
            </p>
          )}
        </form>
        <div className="pb-toolbar">
          <label className="pb-search">
            <Search size={18} />
            <input
              aria-label="게임방 이름 검색"
              placeholder="방 검색"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <label className="pb-filter">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(event) => setAvailableOnly(event.target.checked)}
            />
            입장 가능한 방만
          </label>
        </div>
        <div aria-live="polite" aria-busy={loading}>
          {loading ? (
            <div className="pb-empty">
              <RefreshCw size={28} />
              <p>게임방을 불러오는 중입니다.</p>
            </div>
          ) : error ? (
            <div className="pb-empty">
              <Layers3 size={32} />
              <h3>잠시 연결을 확인해 주세요</h3>
              <p role="alert">{error}</p>
              <button
                className="text-button"
                onClick={() =>
                  status === "connected"
                    ? void client.refresh()
                    : client.reconnect()
                }
              >
                다시 시도
                <ArrowRight size={15} />
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="pb-empty">
              <Users size={32} />
              <h3>
                {rooms.length
                  ? "조건에 맞는 방이 없어요"
                  : "아직 열린 게임방이 없어요"}
              </h3>
              <p>
                {rooms.length
                  ? "검색 조건을 바꾸거나 새 방을 만들어보세요."
                  : "방 생성 버튼으로 첫 테이블을 열어보세요."}
              </p>
            </div>
          ) : (
            <ul className="pb-room-grid">
              <AnimatePresence initial={false}>
                {filtered.map((room) => {
                  const joinable =
                    room.players.length + (room.spectatorIds?.length ?? 0) <
                    room.maxPlayer;
                  const canEnter =
                    status === "connected" &&
                    !pending &&
                    (!currentRoom || currentRoom.roomCode === room.roomCode) &&
                    joinable;
                  return (
                    <motion.li
                      layout={!reduced}
                      initial={{ opacity: 0, y: reduced ? 0 : 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: reduced ? 1 : 0.96 }}
                      transition={{ duration: 0.2 }}
                      className="pb-room-card"
                      key={room.roomCode}
                    >
                      <div className="pb-room-top">
                        <span
                          className={`pb-badge ${joinable ? "pb-badge-green" : ""}`}
                        >
                          {room.status === "playing"
                            ? "게임 중"
                            : joinable
                              ? "참가자 모집 중"
                              : "인원 마감"}
                        </span>
                        <span className="pb-room-kind">
                          {room.gameType === "poker"
                            ? "7포커"
                            : room.gameType === "gomoku"
                              ? "오목"
                              : "그림 맞히기"}
                        </span>
                      </div>
                      <h3>{room.name}</h3>
                      <p className="pb-room-meta">
                        방 코드 <strong>{room.roomCode}</strong>
                      </p>
                      <p className="pb-room-meta">
                        <Users size={15} />
                        {room.players.length} /{" "}
                        {room.gameType === "gomoku"
                          ? 2
                          : room.gameType === "poker"
                            ? Math.min(7, room.maxPlayer)
                            : room.maxPlayer}
                        명 · 관전 {room.spectatorIds?.length ?? 0}
                      </p>
                      {canEnter ? (
                        <Link
                          className="pb-join"
                          href={`/rooms/${encodeURIComponent(room.roomCode)}`}
                        >
                          {room.status === "playing" ||
                          room.players.length >=
                            (room.gameType === "gomoku" ? 2 : room.maxPlayer)
                            ? "관전하기"
                            : "참가하기"}
                          <ArrowRight size={17} />
                        </Link>
                      ) : (
                        <span className="pb-join pb-unavailable">
                          {room.status === "playing"
                            ? "이미 게임이 시작되었어요"
                            : !joinable
                              ? "빈자리를 기다려 주세요"
                              : currentRoom
                                ? "현재 참여 중인 방을 먼저 나가주세요"
                                : "서버 연결을 기다려 주세요"}
                        </span>
                      )}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
