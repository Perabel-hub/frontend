"use client";

import Link from "next/link";
import { ArrowRight, Gamepad2, Plus, RefreshCw, WifiOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "../shared/room-provider";
import { CreateRoomForm } from "./create-room-form";
import { getLobbyRoom, LobbyRoomList } from "./lobby-room-list";
import "./lobby.css";

export function PerabelLobby() {
  const { rooms, room: currentRoom, client, loading, error, status, pending } =
    useGameClient();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const connected = status === "connected";
  const canCreate = connected && !pending && !currentRoom;
  const lobbyRooms = rooms.map(getLobbyRoom);
  const visibleRooms = availableOnly
    ? lobbyRooms.filter(({ full }) => !full)
    : lobbyRooms;

  return (
    <main className="pb-page pb-lobby">
      <header className="pb-lobby-header">
        <div className="pb-lobby-brand">
          Perabel<span>.</span>
        </div>
        <div className="pb-lobby-intro">
          <div>
            <h1>게임 로비</h1>
            <p>열린 방에 참가하거나 새 방을 만들어 친구와 함께 플레이하세요.</p>
          </div>
          <Button
            className="primary-button"
            disabled={!canCreate}
            onClick={() => setCreating(true)}
          >
            <Plus size={18} aria-hidden="true" /> 방 만들기
          </Button>
        </div>
      </header>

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
        <div className="pb-lobby-current">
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
        </div>
      )}

      <section aria-labelledby="pb-lobby-title">
        <div className="pb-lobby-list-heading">
          <div className="pb-lobby-list-title">
            <h2 id="pb-lobby-title">게임방</h2>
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
              <span><Gamepad2 size={24} aria-hidden="true" /></span>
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
        </div>
      </section>
    </main>
  );
}
