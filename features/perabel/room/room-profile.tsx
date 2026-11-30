"use client";
import {
  createContext,
  useContext,
  useSyncExternalStore,
  useState,
  useMemo,
  useRef,
} from "react";
import { ChevronDown, UserRound } from "lucide-react";
import Link from 'next/link';
import { useAuthSession } from "@/features/auth/use-auth-session";
import { LogoutButton } from "@/features/auth/logout-button";
import { saveAccountNickname } from "@/features/auth/account-profile";
import type { MemberProfile } from "@/features/perabel/shared/types";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
export type RoomProfile = MemberProfile;
export const RoomIdentity = createContext<{
  viewerId: string;
  profile: RoomProfile;
  profiles?: Record<string, MemberProfile>;
}>({ viewerId: "", profile: { name: "나", photo: "" } });
const fallback = { name: "나", photo: "" };
const subscribe = (callback: () => void) => {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
};
export function useRoomProfile() {
  const { userId, nickname, setNickname } = useAuthSession();
  const key = `perabel-profile:${userId}`;
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const profile = useMemo(() => {
    let local = fallback;
    try {
      const data = JSON.parse(raw);
      if (typeof data.name === "string" && typeof data.photo === "string") local = data;
    } catch {}
    return { name: nickname || local.name, photo: local.photo };
  }, [raw, nickname]);
  return {
    profile,
    save: async (value: RoomProfile) => {
      if (!userId) throw new Error("다시 로그인해 주세요.");
      const photo = await compactProfilePhoto(value.photo);
      const saved = await saveAccountNickname(value.name);
      if (!setNickname(saved.userId, saved.nickname)) throw new Error("로그인 계정이 변경되었습니다. 다시 확인해 주세요.");
      localStorage.setItem(key, JSON.stringify({ name: saved.nickname, photo }));
      window.dispatchEvent(new Event("storage"));
    },
  };
}
export async function compactProfilePhoto(photo: string): Promise<string> {
  if (!photo || photo.length <= 80_000) return photo;
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 160 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) return reject(new Error("사진을 처리하지 못했어요."));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/webp", 0.82));
    };
    image.onerror = () => reject(new Error("사진을 읽지 못했어요."));
    image.src = photo;
  });
}
export function RoomAvatar({
  id,
  number = 0,
  person,
}: {
  id: string;
  number?: number;
  person?: RoomProfile;
}) {
  const { viewerId, profile, profiles } = useContext(RoomIdentity);
  const shown = person ?? (id === viewerId ? profile : profiles?.[id]);
  if (shown?.photo)
    return (
      <span
        className="lounge-avatar"
        style={{ backgroundImage: `url("${shown.photo}")` }}
        role="img"
        aria-label={`${shown.name} 프로필 사진`}
      />
    );
  return (
    <span
      className={`lounge-avatar lounge-avatar-${number % 4}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 80 80" fill="none">
        <path
          d="M19 35 17 14 34 25M47 25 64 14 62 36"
          fill="white"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M64 43c0 16-10 25-24 25S16 59 16 43c0-15 10-23 24-23s24 8 24 23Z"
          fill="white"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <ellipse cx="29" cy="43" rx="3" ry="4" fill="currentColor" />
        <ellipse cx="51" cy="43" rx="3" ry="4" fill="currentColor" />
        <path
          d="m37 50 3 3 3-3M40 53v4m-7-2c2 4 5 4 7 2 2 2 5 2 7-2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="23" cy="51" r="4" fill="#ffb5c9" />
        <circle cx="57" cy="51" r="4" fill="#ffb5c9" />
        <path
          d="M26 25c3-12 25-12 28 0M16 37h-4v15h6m46-15h4v15h-6"
          stroke="#8b6cf2"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
export function RoomProfileMenu({
  profile,
  save,
  viewerId,
}: {
  profile: RoomProfile;
  save: (value: RoomProfile) => Promise<void>;
  viewerId: string;
}) {
  const { isAdmin, userId } = useAuthSession();
  const [open, setOpen] = useState(false),
    [photo, setPhoto] = useState(""),
    [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  return (
    <>
      <details className="lounge-profile">
        <summary>
          <RoomAvatar id={viewerId} />
          <strong>{profile.name}</strong>
          <ChevronDown size={18} />
        </summary>
        <div className="lounge-profile-menu">
          <button
            onClick={() => {
              setPhoto(profile.photo);
              setError("");
              setOpen(true);
            }}
          >
            <UserRound size={19} />
            내정보
          </button>
          <LogoutButton />
          {isAdmin && <Link href="/admin" className="lounge-admin-link">관리자 페이지</Link>}
          {userId && <small className="lounge-account-id">회원 ID · {userId}</small>}
        </div>
      </details>
      {open && (
        <GameDialog
          title="내정보"
          onClose={() => { if (!saving) setOpen(false); }}
          className="lounge-dialog"
        >
          <form
            className="lounge-profile-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (submitting.current) return;
              const name = String(new FormData(e.currentTarget).get("name")).trim();
              if (!name || name.length > 16) { setError("닉네임은 1~16자로 입력해 주세요."); return; }
              submitting.current = true;
              setSaving(true);
              setError("");
              try {
                await save({ name, photo });
                setOpen(false);
              } catch (cause) {
                setError(cause instanceof Error ? cause.message : "프로필을 저장하지 못했어요.");
              } finally {
                submitting.current = false;
                setSaving(false);
              }
            }}
          >
            <label>
              닉네임
              <input
                name="name"
                defaultValue={profile.name}
                maxLength={16}
                required
                disabled={saving}
              />
            </label>
            <label>
              프로필 사진
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={saving}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (
                    file.size > 1024 * 1024 ||
                    !["image/png", "image/jpeg", "image/webp"].includes(
                      file.type,
                    )
                  ) {
                    setError("1MB 이하의 PNG, JPG, WebP 사진을 선택해 주세요.");
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => {
                    setPhoto(String(reader.result));
                    setError("");
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
            {photo && (
              <button type="button" disabled={saving} onClick={() => setPhoto("")}>
                기본 사진으로 변경
              </button>
            )}
            <p>
              닉네임은 계정에 저장되며 같은 방의 참가자에게 표시됩니다.
              프로필 사진은 이 브라우저에 저장됩니다.
            </p>
            {error && <p role="alert">{error}</p>}
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? "저장 중…" : "저장"}
            </button>
          </form>
        </GameDialog>
      )}
    </>
  );
}
