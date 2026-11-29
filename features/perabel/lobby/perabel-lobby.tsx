"use client";
import { gameDetails } from "@/features/perabel/shared/game-catalog";

import { RoomOptions } from "@/features/perabel/room/room-options";
import Link from "next/link";
import {
  ArrowRight, ChevronDown, Eye, Grid3X3, Plus, RefreshCw, Search, SlidersHorizontal, WifiOff, X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { LobbyGameFilterDialog, type LobbyGameFilter } from "@/features/perabel/lobby/lobby-game-filter";
import { useRef, useState } from "react";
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
  const [filter, setFilter] = useState<LobbyGameFilter>("all");
  const [creating, setCreating] = useState(false);
  const [choosingGame, setChoosingGame] = useState(false);
  const gamePickerButton = useRef<HTMLButtonElement>(null);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [search, setSearch] = useState("");
  const reduced = useReducedMotion();
  const connected = status === "connected";
  const canCreate = connected && !pending && !currentRoom;
  const lobbyRooms = rooms
    .filter((room) => filter === "all" || (room.gameType ?? "poker") === filter)
    .map(getLobbyRoom);
  const query = search.normalize("NFKC").trim().toLocaleLowerCase("ko-KR");
  const visibleRooms = lobbyRooms.filter(
    ({ room, full }) =>
      (!availableOnly || !full) &&
      room.name.normalize("NFKC").toLocaleLowerCase("ko-KR").includes(query),
  );
  const hasFilters = filter !== "all" || availableOnly || !!query;
  function resetFilters() {
    setFilter("all");
    setAvailableOnly(false);
    setSearch("");
  }
  function closeGamePicker() {
    setChoosingGame(false);
    requestAnimationFrame(() => gamePickerButton.current?.focus());
  }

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
            <div className="pb-lobby-wordmark">
              <svg className="pb-lobby-illustration" viewBox="0 0 88 80" aria-hidden="true">
                <rect x="6" y="10" width="66" height="60" rx="12" fill="#ece5d4" transform="rotate(-8 39 40)" />
                <rect x="13" y="9" width="64" height="60" rx="11" fill="#f7f1e3" stroke="#d7cbb0" />
                <path d="M25 21v36m10-36v36m10-36v36m10-36v36m10-36v36M25 21h40M25 30h40M25 39h40M25 48h40M25 57h40" stroke="#cbbb9a" strokeWidth=".8" />
                <circle cx="45" cy="39" r="6" fill="#35483c" /><circle cx="55" cy="30" r="6" fill="#fffefa" stroke="#d1c8b5" />
                <circle cx="35" cy="48" r="6" fill="#35483c" /><circle cx="75" cy="64" r="8" fill="#fffefa" stroke="#d1c8b5" />
              </svg>
              <div><h1>PERABEL</h1><p>온라인 보드게임</p></div>
            </div>
            <Button
              className="primary-button pb-lobby-create"
              disabled={!canCreate}
              title={
                currentRoom ? "참여 중인 방을 나간 후 새 방을 만들 수 있어요"
                  : !connected ? "서버에 연결되면 방을 만들 수 있어요" : undefined
              }
              onClick={() => setCreating(true)}
            >
              <Plus size={19} aria-hidden="true" /> 방 만들기
              <ArrowRight size={17} aria-hidden="true" />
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
            전체 방 <strong>{rooms.length}</strong>
          </span>
          <span>
            게임 중 <strong>
              {rooms.filter((room) => room.status === "playing").length}
            </strong>
          </span>
        </motion.div>

        {choosingGame && <LobbyGameFilterDialog value={filter} rooms={rooms} onChange={setFilter} onClose={closeGamePicker} />}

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

        <motion.section
          className="pb-lobby-browser"
          aria-labelledby="pb-lobby-title"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: reduced ? 0 : 0.16 }}
        >
          <div className="pb-lobby-toolbar">
            <div className="pb-lobby-search" role="search">
              <Search size={18} aria-hidden="true" />
              <label className="sr-only" htmlFor="pb-room-search">방 이름 검색</label>
              <input
                id="pb-room-search"
                type="search"
                placeholder="방 이름으로 검색"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                autoComplete="off"
              />
              {search && (
                <button type="button" aria-label="검색어 지우기" onClick={() => setSearch("")}>
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="button"
              className="pb-lobby-game-select"
              ref={gamePickerButton}
              aria-haspopup="dialog"
              aria-expanded={choosingGame}
              onClick={() => setChoosingGame(true)}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span>게임 선택{filter !== "all" && <small>{gameDetails(filter).label}</small>}</span>
              <ChevronDown size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="pb-lobby-list-heading">
            <div className="pb-lobby-list-title">
              <h2 id="pb-lobby-title">{query ? "검색 결과" : "방 목록"}</h2>
              <span className="pb-lobby-count">
                {visibleRooms.length}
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
                    <h3>방을 불러오고 있어요</h3>
                    <p>함께할 수 있는 방을 확인하고 있어요.</p>
                  </div>
                ) : error ? (
                  <div className="pb-lobby-message">
                    <span>
                      <WifiOff size={22} aria-hidden="true" />
                    </span>
                    <h3>서버에 연결하지 못했어요</h3>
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
                      {hasFilters ? <Search size={24} aria-hidden="true" /> : <Grid3X3 size={24} aria-hidden="true" />}
                    </span>
                    <h3>
                      {hasFilters ? "조건에 맞는 방이 없어요" : "첫 번째 방을 열어 보세요"}
                    </h3>
                    <p>{hasFilters ? "다른 방 이름을 검색하거나 필터를 바꿔 보세요." : "직접 방을 만들고 함께할 친구를 초대해 보세요."}</p>
                    {hasFilters ? (
                      <button
                        className="text-button"
                        onClick={resetFilters}
                      >
                        검색 · 필터 초기화 <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    ) : (
                      <button className="text-button" disabled={!canCreate} onClick={() => setCreating(true)}>
                        <Plus size={16} aria-hidden="true" /> 방 만들기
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
        <p className="pb-lobby-footnote"><Eye size={14} aria-hidden="true" />진행 중인 게임은 관전으로 함께할 수 있어요.</p>
      </main>
    </div>
  );
}
