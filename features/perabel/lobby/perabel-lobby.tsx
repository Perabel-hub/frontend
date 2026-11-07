"use client";

import Link from "next/link";
import { ArrowRight, Plus, RefreshCw, Spade, WifiOff } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "../shared/room-provider";
import { CardFan } from "../shared/card-fan";
import { CreateRoomForm } from "./create-room-form";
import { getLobbyRoom, LobbyRoomList } from "./lobby-room-list";
import "./lobby.css";

export function PerabelLobby() {
  const { rooms, room: currentRoom, client, loading, error, status, pending } =
    useGameClient();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const reduced = useReducedMotion();
  const connected = status === "connected";
  const canCreate = connected && !pending && !currentRoom;
  const lobbyRooms = rooms.map(getLobbyRoom);
  const visibleRooms = availableOnly
    ? lobbyRooms.filter(({ full }) => !full)
    : lobbyRooms;

  return (
    <main className="pb-page pb-lobby">
      <motion.header
        className="pb-lobby-header"
        initial={reduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="pb-lobby-brand">
          <Spade size={23} aria-hidden="true" />
          Perabel<span>7 HOLD’EM</span>
        </div>
        <div className="pb-lobby-hero">
        <div className="pb-lobby-intro">
          <div>
            <p className="pb-lobby-eyebrow">YOUR SEAT AT THE TABLE</p>
            <h1>다음 한 판, 함께.</h1>
            <p>열린 테이블에 앉아 친구들과 홀덤을 즐겨보세요.</p>
          </div>
          <Button
            className="primary-button"
            disabled={!canCreate}
            onClick={() => setCreating(true)}
          >
            <Plus size={18} aria-hidden="true" /> 방 만들기
          </Button>
        </div>
        <CardFan />
        </div>
      </motion.header>

      <motion.div
        className="pb-lobby-overview"
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: reduced ? 0 : 0.1 }}
      >
        <span><i data-connected={connected} />{connected ? "실시간 연결" : "연결 확인 중"}</span>
        <span><strong>{rooms.length}</strong> 열린 테이블</span>
        <span><strong>{rooms.filter((room) => room.status === "playing").length}</strong> 플레이 중</span>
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
        aria-labelledby="pb-lobby-title"
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: reduced ? 0 : 0.16 }}
      >
        <div className="pb-lobby-list-heading">
          <div className="pb-lobby-list-title">
            <h2 id="pb-lobby-title">테이블 둘러보기</h2>
            <span className="pb-lobby-count">
              {availableOnly ? `${visibleRooms.length} / ${rooms.length}` : rooms.length}개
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
              key={loading ? "loading" : error ? "error" : visibleRooms.length ? "rooms" : "empty"}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.15 }}
            >
          {loading ? (
            <div className="pb-lobby-message">
              <span><RefreshCw size={22} aria-hidden="true" /></span>
              <p>게임방을 불러오는 중입니다.</p>
            </div>
          ) : error ? (
            <div className="pb-lobby-message">
              <span><WifiOff size={22} aria-hidden="true" /></span>
              <h3>잠시 연결을 확인해 주세요</h3>
              <p>{error}</p>
              <button
                className="text-button"
                onClick={() => (connected ? void client.refresh() : client.reconnect())}
              >
                다시 시도 <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          ) : visibleRooms.length === 0 ? (
            <div className="pb-lobby-message">
              <span><Spade size={24} aria-hidden="true" /></span>
              <h3>
                {rooms.length
                  ? "지금 입장할 수 있는 방이 없어요"
                  : "아직 열린 게임방이 없어요"}
              </h3>
              <p>
                {rooms.length
                  ? "전체 방을 보거나 새 방을 만들어 보세요."
                  : "새 방을 열고 친구들을 초대해 보세요."}
              </p>
              {rooms.length > 0 && (
                <button className="text-button" onClick={() => setAvailableOnly(false)}>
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
  );
}
