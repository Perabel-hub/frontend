import type { Metadata } from "next";
import { Translated } from "@/features/i18n/translated";
import { Suspense, type ReactNode } from "react";
import { RoomEntry } from "@/features/perabel/shared/room-provider";
import { notFound, redirect } from "next/navigation";

type Props = {
  children: ReactNode;
  params: Promise<{ roomCode: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = (await params).roomCode.trim().toUpperCase();
  return {
    title: /^(?:[1-9]\d{0,18}|[A-Z0-9]{6})$/.test(code)
      ? `Perabel | ${code}`
      : "Perabel | 방목록",
  };
}

async function ConnectedRoom({ children, params }: Props) {
  const { roomCode } = await params;
  const code = roomCode.trim().toUpperCase();
  if (!/^(?:[1-9]\d{0,18}|[A-Z0-9]{6})$/.test(code)) notFound();
  if (roomCode !== code) redirect(`/rooms/${encodeURIComponent(code)}`);
  return (
    <RoomEntry key={roomCode} roomCode={roomCode}>
      {children}
    </RoomEntry>
  );
}

export default function RoomLayout(props: Props) {
  return (
    <Suspense
      fallback={
        <main className="pb-page">
          <div className="pb-panel pb-empty" role="status">
            <Translated text="게임방을 불러오는 중입니다." />
          </div>
        </main>
      }
    >
      <ConnectedRoom {...props} />
    </Suspense>
  );
}
