"use client";
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Check, LoaderCircle } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { RoomAvatar, RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { holdFront } from "@/features/perabel/shared/front-layer";
import { gameDetails } from "@/features/perabel/shared/game-catalog";
import { memberName, type GameRoom } from "@/features/perabel/shared/types";
import "@/features/perabel/room/room-entrance.css";

/** Which part of the room is on the page. */
export type RoomScene = "none" | "lounge" | "game";
/** The doors close over the waiting room, the game gets ready behind them, and they open again. */
export type EntrancePhase = "closing" | "closed" | "opening";

const CLOSE_MS = 620, OPEN_MS = 950;
/** The doors stay closed at least this long, so that everyone can see who plays. */
const SHOW_MS = 1500;
/** The loading screen of the table needs a moment to fade once the table is there. */
const SETTLE_MS = 480;
/** Once everyone is there, the last check mark is seen for a moment. */
const ALL_MS = 550;
/** A slow connection gets to see the loading screen, which offers to load the page again. */
const PATIENCE_MS = 6000;

/** How long a phase lasts, `passed` being the time that the doors have been closed already. */
export function entranceWait(phase: EntrancePhase, ready: boolean, passed: number) {
  if (phase === "closing") return CLOSE_MS;
  if (phase === "opening") return OPEN_MS;
  return ready ? Math.max(SETTLE_MS, SHOW_MS - passed) : Math.max(0, PATIENCE_MS - passed);
}

/**
 * Plays the entrance when a game starts while the viewer is in the waiting room, and never after a reload.
 * The doors stay closed while the match waits for others; `loaded` tells that nobody has to wait for this viewer.
 */
export function useRoomEntrance(scene: RoomScene, still: boolean, waiting = false) {
  const [before, setBefore] = useState(scene);
  const [phase, setPhase] = useState<EntrancePhase | null>(null), [ready, setReady] = useState(false), [seen, setSeen] = useState(false);
  const closedAt = useRef(0), waited = useRef(false);
  if (scene !== before) {
    setBefore(scene);
    setPhase(before === "lounge" && scene === "game" && !still ? "closing" : null);
    setReady(false);
    setSeen(false);
  }
  useEffect(() => {
    if (phase !== "closed") return;
    closedAt.current = performance.now();
  }, [phase]);
  useEffect(() => {
    if (phase !== "closed") waited.current = false;
    if (!phase) return;
    if (phase === "closed" && seen && waiting) { waited.current = true; return; }
    const passed = phase === "closed" ? performance.now() - closedAt.current : 0;
    const timer = setTimeout(() => {
      if (phase === "closed" && ready && !seen) setSeen(true);
      else setPhase(phase === "closing" ? "closed" : phase === "closed" ? "opening" : null);
    }, seen && phase === "closed" ? waited.current ? ALL_MS : 0 : entranceWait(phase, ready, passed));
    return () => clearTimeout(timer);
  }, [phase, ready, seen, waiting]);
  return { phase, onReady: setReady, loaded: ready && (seen || !phase || phase === "opening") };
}

/** Lets the table of a game say that it can be seen, and hear when the doors open. */
export const EntranceContext = createContext<{ phase: EntrancePhase | null; onReady: (ready: boolean) => void }>({ phase: null, onReady: () => {} });
export const useEntrance = () => useContext(EntranceContext);

/** Two wooden doors with the game and its players on them. */
export function RoomEntrance({ room, viewerId, phase }: { room: GameRoom; viewerId: string; phase: EntrancePhase }) {
  const t = useTranslation(), { profile } = useRoomProfile(), doors = useRef<HTMLDivElement>(null);
  // A dialog of the game that opens meanwhile is seen once the doors are open.
  useEffect(() => doors.current ? holdFront(doors.current) : undefined, []);
  const type = room.gameType ?? "gomoku";
  const players = room.gomoku?.players ?? room.boardGame?.players ?? room.tableGame?.players ?? room.players;
  const duel = players.length === 2, late = room.loading?.playerIds ?? [], there = players.filter((id) => !late.includes(id)).length;
  return (
    <RoomIdentity value={{ viewerId, profile, profiles: room.memberProfiles }}>
      <div ref={doors} popover="manual" className="room-entrance" data-phase={phase} role="status">
        <div className="room-entrance-door" aria-hidden="true" />
        <div className="room-entrance-door" aria-hidden="true" />
        <div className="room-entrance-stage">
          <Image className="room-entrance-game" src={`/textures/game-previews/${type}.webp`} alt="" width={240} height={240} unoptimized loading="eager" decoding="sync" />
          <strong className="room-entrance-title">{t(gameDetails(type).label)}</strong>
          <ul className="room-entrance-players" data-duel={duel}>
            {players.map((id, i) => (
              <li key={id} data-ready={!late.includes(id)} style={{ "--turn": i } as CSSProperties}>
                <span className="room-entrance-seat">
                  <span className="room-entrance-face"><RoomAvatar id={id} number={i + 1} /></span>
                  <span className="room-entrance-mark" aria-hidden="true">{late.includes(id) ? <LoaderCircle /> : <Check strokeWidth={3.5} />}</span>
                </span>
                <span className="room-entrance-name">{memberName(room, id, viewerId, profile.name)}</span>
                <span className="room-entrance-state">{t(late.includes(id) ? "불러오는 중" : "준비 완료")}</span>
              </li>
            ))}
            {duel && <li className="room-entrance-versus" aria-hidden="true">VS</li>}
          </ul>
          <p className="room-entrance-count">{t("준비 완료")} {there} / {players.length}</p>
        </div>
      </div>
    </RoomIdentity>
  );
}
