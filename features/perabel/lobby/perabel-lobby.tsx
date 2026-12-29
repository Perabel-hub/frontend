"use client";
import { SiteFooter } from "@/features/legal/site-footer";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { useTranslation } from "@/features/i18n/language-provider";
import { gameDetails } from "@/features/perabel/shared/game-catalog";

import { RoomOptions } from "@/features/perabel/room/room-options";
import Link from "next/link";
import {
  ArrowRight, ChevronDown, DoorOpen, Plus, RefreshCw, Search, SlidersHorizontal, X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { LobbyGameFilterDialog, type LobbyGameFilter } from "@/features/perabel/lobby/lobby-game-filter";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { CreateRoomForm } from "@/features/perabel/lobby/create-room-form";
import { getLobbyRoom, LobbyRoomList } from "@/features/perabel/lobby/lobby-room-list";
import "@/features/perabel/lobby/lobby.css";

export function PerabelLobby() {
  const t = useTranslation();
  const { ready, authenticated } = useAuthSession();
  const {
    rooms,
    room: currentRoom,
    client,
    loading,
    status,
    pending,
    guest,
    maintenanceMode,
  } = useGameClient();
  const router = useRouter();
  useEffect(() => {
    void client.recoverLobbyRoom();
  }, [client]);
  const [filter, setFilter] = useState<LobbyGameFilter>("all");
  const [creating, setCreating] = useState(false);
  const [choosingGame, setChoosingGame] = useState(false);
  const gamePickerButton = useRef<HTMLButtonElement>(null);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [search, setSearch] = useState("");
  const reduced = useReducedMotion();
  const connected = status === "connected";
  // Older servers return the room list without sending a maintenance event.
  const maintenanceLocked = maintenanceMode === 'draining' || maintenanceMode === 'maintenance';
  const canEnter = connected && !pending && !maintenanceLocked;
  const canCreate = ready && !maintenanceLocked && !currentRoom &&
    (!authenticated || (!guest && connected && !pending));
  const lobbyRooms = rooms
    .filter((room) => filter === "all" || (room.gameType ?? "gomoku") === filter)
    .map(getLobbyRoom);
  const query = search.normalize("NFKC").trim().toLocaleLowerCase("ko-KR");
  const visibleRooms = lobbyRooms.filter(
    ({ room, full }) =>
      (!availableOnly || !full) &&
      (room.name.normalize("NFKC").toLocaleLowerCase("ko-KR").includes(query) ||
        room.roomCode.toLowerCase().includes(query)),
  );
  function openCreate() {
    if (!authenticated) router.push('/login?next=%2F');
    else setCreating(true);
  }
  function closeGamePicker() {
    setChoosingGame(false);
    requestAnimationFrame(() => gamePickerButton.current?.focus());
  }

  return (
    <div className="pb-lobby-shell">
      <PerabelHeader />
      <main className="pb-page pb-lobby">
        {choosingGame && <LobbyGameFilterDialog value={filter} onChange={setFilter} onClose={closeGamePicker} />}

        {maintenanceLocked && (
          <div className="pb-lobby-current" role="status">
            <div><strong>{t(maintenanceMode === 'maintenance' ? '서버 점검 중입니다.' : '서버 점검 준비 중입니다.')}</strong><p>{t(maintenanceMode === 'maintenance' ? '점검이 완료되면 게임을 이용하실 수 있습니다.' : '진행 중인 게임은 계속되며 새로운 방과 게임은 시작할 수 없습니다.')}</p></div>
          </div>
        )}
        {creating && authenticated && !maintenanceLocked && (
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
              <p>{t("참여 중인 방")}</p>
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
              >{t("방 나가기")}
              </button>
              <Link
                className="text-button"
                href={`/rooms/${encodeURIComponent(currentRoom.roomCode)}`}
              >{t("돌아가기")} <ArrowRight size={16} aria-hidden="true" />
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
          <div className="pb-lobby-list-heading">
            <div className="pb-lobby-list-title">
              <h2 id="pb-lobby-title">{t("방 목록")}</h2>
              <span className="pb-lobby-count">{visibleRooms.length}</span>
            </div>
            <Button className="primary-button pb-lobby-create" disabled={!canCreate} onClick={openCreate}>
              <Plus size={18} aria-hidden="true" /> {t("방 만들기")}
            </Button>
          </div>
          <div className="pb-lobby-toolbar">
            <div className="pb-lobby-search" role="search">
              <Search size={18} aria-hidden="true" />
              <label className="sr-only" htmlFor="pb-room-search">{t("방 이름 또는 코드 검색")}</label>
              <input
                id="pb-room-search"
                type="search"
                placeholder={t("방 이름 · 코드")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                autoComplete="off"
              />
              {search && (
                <button type="button" aria-label={t("검색어 지우기")} onClick={() => setSearch("")}>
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
              <span>{t("게임 선택")}{filter !== "all" && <small>{t(gameDetails(filter).label)}</small>}</span>
              <ChevronDown size={15} aria-hidden="true" />
            </button>
            <label className="pb-lobby-filter">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(event) => setAvailableOnly(event.target.checked)}
              />{t("입장 가능한 방만 보기")}
            </label>
          </div>
          <div aria-live="polite" aria-busy={loading}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={
                  loading
                    ? "loading"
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
                    <h3>{t("방을 불러오고 있어요")}</h3>
                    <p>{t("함께할 수 있는 방을 확인하고 있어요.")}</p>
                  </div>
                ) : visibleRooms.length === 0 ? (
                  <div className="pb-lobby-message pb-lobby-empty">
                    <span>{query || filter !== "all" || availableOnly ? <Search size={28} aria-hidden="true" /> : <DoorOpen size={28} aria-hidden="true" />}</span>
                    <h3>{query || filter !== "all" || availableOnly ? t("조건에 맞는 방이 없어요") : t("아직 열린 방이 없어요")}</h3>
                    {(query || filter !== "all" || availableOnly) && (
                      <button className="text-button" onClick={() => {
                        setSearch("");
                        setFilter("all");
                        setAvailableOnly(false);
                      }}>{t("검색 조건 초기화")}</button>
                    )}
                  </div>
                ) : (
                    <LobbyRoomList
                      authenticated={!guest}
                    rooms={visibleRooms}
                    canEnter={canEnter}
                    currentRoomCode={currentRoom?.roomCode}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.section>
        <SiteFooter />
      </main>
    </div>
  );
}
