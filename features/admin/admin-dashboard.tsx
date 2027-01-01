"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  DoorOpen,
  Eye,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { gameDetails } from "@/features/perabel/shared/game-catalog";
import type { GameType } from "@/features/perabel/shared/types";
import "@/features/admin/admin-dashboard.css";
import { WarningDialog } from "@/features/perabel/shared/game-dialog";

type Overview = {
  generatedAt: number;
  maintenance?: { mode: 'normal' | 'draining' | 'maintenance'; updatedAt: number };
  metrics: {
    connections: number;
    authenticatedUsers: number;
    guestConnections: number;
    registeredUsers: number;
    rooms: number;
    playingRooms: number;
    players: number;
    spectators: number;
    disconnected: number;
  };
  release?: { live: string; draining?: string[]; mirrors: Record<string, { ok: boolean; at: number }> };
  games: { gameType: GameType; rooms: number; players: number;
    worker?: { status: string; requests?: number; errors?: number; lastMs?: number } }[];
  rooms: {
    roomCode: string;
    name: string;
    gameType: GameType;
    status: string;
    phase: string | null;
    startedAt?: number | null;
    players: number;
    spectators: number;
    capacity: number;
    locked: boolean;
    disconnected: number;
  }[];
  users: {
    userId: string;
    nickname: string;
    roomCode: string | null;
    connectedAt: number;
  }[];
  system: {
    uptimeSeconds: number;
    natsConnected: boolean;
    memoryMb: number;
    heapUsedMb: number;
  };
};

export function AdminDashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [auto, setAuto] = useState(true);
  const [maintenancePending, setMaintenancePending] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const inFlight = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    const request = new AbortController();
    controller.current = request;
    try {
      const response = await fetch("/api/admin/overview", {
        cache: "no-store",
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(20000)]),
      });
      if (response.status === 401)
        window.dispatchEvent(new Event("perabel:unauthorized"));
      if (response.status === 403) {
        setForbidden(true);
        setData(null);
        throw new Error("관리자 권한이 있는 계정만 접근할 수 있어요.");
      }
      if (!response.ok)
        throw new Error("운영 현황을 불러오지 못했어요. 다시 시도해 주세요.");
      const result: Overview = await response.json();
      if (request.signal.aborted) return;
      setData(result);
      setError("");
      setForbidden(false);
    } catch (cause) {
      if (!request.signal.aborted)
        setError(
          cause instanceof Error ? cause.message : "연결을 확인해 주세요.",
        );
    } finally {
      if (!request.signal.aborted) setLoading(false);
      inFlight.current = false;
    }
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => void refresh(), 0);
    return () => {
      clearTimeout(timer);
      controller.current?.abort();
      inFlight.current = false;
    };
  }, [refresh]);
  useEffect(() => {
    if (!auto || forbidden) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 10000);
    return () => clearInterval(timer);
  }, [auto, forbidden, refresh]);
  async function toggleMaintenance() {
    if (!data?.maintenance || maintenancePending) return;
    const locked = data.maintenance.mode === 'normal';
    if (!window.confirm(locked ? '새 방 생성과 게임 시작을 차단할까요? 진행 중인 게임은 계속됩니다.' : '점검을 종료하고 새 게임을 허용할까요?')) return;
    setMaintenancePending(true);
    try {
      const response = await fetch('/api/admin/maintenance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ locked }), signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error('서버 잠금 상태를 변경하지 못했습니다. 다시 확인해 주세요.');
      const maintenance = await response.json();
      setData(previous => previous ? { ...previous, maintenance } : previous);
      void refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : '서버 상태 변경 실패'); }
    finally { setMaintenancePending(false); }
  }
  const activeRooms = data?.rooms.filter(room => room.status === 'playing' && room.phase !== 'finished') ?? [];
  const rooms =
    data?.rooms.filter(
      (room) =>
        (filter === "all" || room.gameType === filter) &&
        `${room.name} ${room.roomCode}`
          .toLocaleLowerCase("ko-KR")
          .includes(search.trim().toLocaleLowerCase("ko-KR")),
    ) ?? [];
  const metrics = data && [
    {
      title: "현재 접속",
      value: data.metrics.connections,
      detail: `로그인 ${data.metrics.authenticatedUsers} · 비로그인 ${data.metrics.guestConnections}`,
      icon: Users,
    },
    {
      title: "전체 방",
      value: data.metrics.rooms,
      detail: `진행 중 ${data.metrics.playingRooms}개`,
      icon: DoorOpen,
    },
    {
      title: "게임 참가",
      value: data.metrics.players,
      detail: `재접속 대기 ${data.metrics.disconnected}명`,
      icon: Activity,
    },
    {
      title: "관전 중",
      value: data.metrics.spectators,
      detail: `전체 가입자 ${data.metrics.registeredUsers}명`,
      icon: Eye,
    },
  ];
  return (
    <div className="admin-shell">
      <PerabelHeader />
      <main className="admin-dashboard">
        <header className="admin-heading">
          <div>
            <span className="admin-eyebrow">
              <ShieldCheck size={14} /> PERABEL ADMIN
            </span>
            <h1>운영 대시보드</h1>
            <p>접속 현황과 게임방 상태를 한눈에 확인하세요.</p>
          </div>
          <Link href="/" className="secondary-button">
            <ArrowLeft size={15} /> 방 선택으로
          </Link>
        </header>
        {forbidden ? (
          <section className="admin-panel admin-denied" role="alert">
            <ShieldCheck size={36} />
            <h2>접근 권한이 없어요</h2>
            <p>{error}</p>
          </section>
        ) : (
          <>
            <div className="admin-refresh">
              <span role="status">
                {data
                  ? `${new Date(data.generatedAt).toLocaleTimeString("ko-KR")} 기준`
                  : "운영 현황을 확인하고 있어요."}
              </span>
              <label>
                <input
                  type="checkbox"
                  checked={auto}
                  onChange={(event) => setAuto(event.target.checked)}
                />
                10초마다 갱신
              </label>
              <button
                className="secondary-button"
                disabled={loading}
                onClick={() => void refresh()}
              >
                <RefreshCw size={14} />
                {loading ? "불러오는 중" : "새로고침"}
              </button>
            </div>
            {error && <WarningDialog key={error} message={error} onClose={() => setError("")} />}
            {data && (
              <>
                <section className="admin-panel admin-maintenance">
                  <div className="admin-section-heading">
                    <div><h2>서버 잠금 관리</h2><p className="admin-note">신규 게임을 차단하고 진행 중인 게임이 모두 종료되면 자동으로 점검을 시작합니다.</p></div>
                    <button className="secondary-button" type="button" disabled={!data.maintenance || maintenancePending} onClick={() => void toggleMaintenance()}>
                      {maintenancePending ? '처리 중' : !data.maintenance ? '상태 확인 중' : data.maintenance.mode === 'normal' ? '서버 잠금' : '서버 잠금 해제'}
                    </button>
                  </div>
                  <p role="status"><strong>{!data.maintenance ? '상태 확인 중' : data.maintenance.mode === 'normal' ? '정상 운영' : data.maintenance.mode === 'draining' ? '서버 잠금 · 게임 종료 대기' : '서버 점검 중'}</strong> · 진행 중인 게임 {data.metrics.playingRooms}개</p>
                  <div className="admin-table-scroll"><table>
                    <thead><tr><th>진행 중인 방</th><th>게임</th><th>상태</th><th>시작 시간</th></tr></thead>
                    <tbody>{activeRooms.map(room => <tr key={room.roomCode}><td><strong>{room.name}</strong><small>{room.roomCode}</small></td><td>{gameDetails(room.gameType).label}</td><td>{room.phase === 'setup' ? '준비' : room.phase === 'scoring' ? '계가' : '진행 중'}</td><td>{room.startedAt ? new Date(room.startedAt).toLocaleTimeString('ko-KR') : '—'}</td></tr>)}</tbody>
                  </table>{!activeRooms.length && <p className="admin-empty">진행 중인 게임이 없습니다.</p>}</div>
                </section>
                <div className="admin-metrics">
                  {metrics &&
                    metrics.map((item) => (
                      <section
                        className="admin-panel admin-metric"
                        key={item.title}
                      >
                        <item.icon size={20} />
                        <span>{item.title}</span>
                        <strong>{item.value.toLocaleString("ko-KR")}</strong>
                        <small>{item.detail}</small>
                      </section>
                    ))}
                </div>
                <p className="admin-note">
                  로그인 접속은 계정 기준, 비로그인 접속은 연결된 브라우저 탭
                  기준입니다.
                </p>
                <section className="admin-panel">
                  <h2>게임별 현황</h2>
                  <div className="admin-games">
                    {data.games.map((game) => {
                      const detail = gameDetails(game.gameType);
                      return (
                        <div key={game.gameType}>
                          <detail.icon size={22} />
                          <strong>{detail.label}</strong>
                          <span>
                            방 {game.rooms}개 · 참가 {game.players}명
                            {game.worker && <small style={{ display: "block", marginTop: 4 }}>
                              {game.worker.status === "ready" ? "서버 응답" : game.worker.status === "unknown" ? "응답 미확인" : "연결 확인 필요"}
                              {!!game.worker.requests && <> · 최근 {game.worker.lastMs}ms · 실패 {game.worker.errors}/{game.worker.requests}</>}
                            </small>}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
                <section className="admin-panel">
                  <div className="admin-section-heading">
                    <h2>
                      전체 방 <small>{rooms.length}</small>
                    </h2>
                    <div className="admin-filters">
                      <label>
                        <Search size={15} />
                        <input
                          aria-label="방 이름 또는 코드 검색"
                          placeholder="방 이름 · 코드 검색"
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                        />
                      </label>
                      <select
                        aria-label="게임 필터"
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                      >
                        <option value="all">모든 게임</option>
                        {data.games.map((game) => (
                          <option key={game.gameType} value={game.gameType}>
                            {gameDetails(game.gameType).label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="admin-table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>방</th>
                          <th>게임</th>
                          <th>상태</th>
                          <th>참가 / 정원</th>
                          <th>관전</th>
                          <th>연결</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rooms.map((room) => (
                          <tr key={room.roomCode}>
                            <td>
                              <strong>
                                {room.locked ? "🔒 " : ""}
                                {room.name}
                              </strong>
                              <small>{room.roomCode}</small>
                            </td>
                            <td>{gameDetails(room.gameType).label}</td>
                            <td>
                              <span
                                className="admin-status"
                                data-active={room.status === "playing"}
                              >
                                {room.status !== "playing"
                                  ? "대기 중"
                                  : room.phase === "finished"
                                    ? "결과 확인"
                                    : room.phase === "scoring"
                                      ? "계가 중"
                                      : "진행 중"}
                              </span>
                            </td>
                            <td>
                              {room.players} / {room.capacity}
                            </td>
                            <td>{room.spectators}</td>
                            <td>
                              {room.disconnected
                                ? `${room.disconnected}명 복구 대기`
                                : "정상"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!rooms.length && (
                      <p className="admin-empty">조건에 맞는 방이 없어요.</p>
                    )}
                  </div>
                </section>
                <div className="admin-bottom-grid">
                  <section className="admin-panel">
                    <h2>
                      로그인 접속자{" "}
                      <small>{data.metrics.authenticatedUsers}</small>
                    </h2>
                    <ul className="admin-user-list">
                      {data.users.map((user) => (
                        <li key={user.userId}>
                          <span>
                            <strong>{user.nickname}</strong>
                            <small>{user.userId}</small>
                          </span>
                          <span>
                            {user.roomCode ?? "방 선택 중"}
                            <small>
                              {new Date(user.connectedAt).toLocaleTimeString(
                                "ko-KR",
                              )}{" "}
                              접속
                            </small>
                          </span>
                        </li>
                      ))}
                    </ul>
                    {!data.users.length && (
                      <p className="admin-empty">로그인 접속자가 없어요.</p>
                    )}
                    {data.metrics.authenticatedUsers > 200 && (
                      <p className="admin-note">
                        접속자 목록은 최대 200명까지 표시합니다.
                      </p>
                    )}
                  </section>
                  <section className="admin-panel">
                    <h2>서버 상태</h2>
                    <dl className="admin-system">
                      {data.release && <>
                        <div><dt>신규 방 서버</dt><dd>{data.release.live.toUpperCase()}</dd></div>
                        <div><dt>기존 방 유지</dt><dd>{data.release.draining?.join(", ").toUpperCase() || "없음"}</dd></div>
                        {["state-a", "state-b"].map(name => {
                          const mirror = data.release?.mirrors[name];
                          const recent = mirror && data.generatedAt - mirror.at < 60000;
                          return <div key={name}><dt>Redis {name}</dt>
                            <dd data-ok={recent ? mirror.ok : undefined}>
                              {!recent ? "최근 저장 없음" : mirror.ok ? "저장 성공" : "저장 실패"}
                            </dd></div>;
                        })}
                      </>}
                      <div>
                        <dt>중앙 서버</dt>
                        <dd>정상 응답</dd>
                      </div>
                      <div>
                        <dt>NATS 연결</dt>
                        <dd data-ok={data.system.natsConnected}>
                          {data.system.natsConnected
                            ? "연결됨"
                            : "연결 확인 필요"}
                        </dd>
                      </div>
                      <div>
                        <dt>가동 시간</dt>
                        <dd>
                          {Math.floor(data.system.uptimeSeconds / 3600)}시간{" "}
                          {Math.floor((data.system.uptimeSeconds % 3600) / 60)}
                          분
                        </dd>
                      </div>
                      <div>
                        <dt>메모리 RSS</dt>
                        <dd>{data.system.memoryMb} MB</dd>
                      </div>
                      <div>
                        <dt>힙 사용량</dt>
                        <dd>{data.system.heapUsedMb} MB</dd>
                      </div>
                    </dl>
                    <p className="admin-note">
                      중앙 서버 프로세스 기준입니다. NATS 연결 여부는 개별 게임
                      서버의 정상 동작을 보장하지 않습니다.
                    </p>
                  </section>
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
