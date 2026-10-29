import { Suspense, type ReactNode } from "react";
import { RoomEntry } from "@/features/perabel/room-provider";
import { notFound, redirect } from "next/navigation";

type Props = {
  children: ReactNode; params: Promise<{ roomCode: string }>;
};

async function ConnectedRoom({ children, params }: Props) {
  const { roomCode } = await params;
  const code = roomCode.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) notFound();
  if (roomCode !== code) redirect(`/perabel/rooms/${encodeURIComponent(code)}`);
  return <RoomEntry key={roomCode} roomCode={roomCode}>{children}</RoomEntry>;
}

export default function RoomLayout(props: Props) {
  return <Suspense fallback={<main className="pb-page"><div className="pb-panel pb-empty" role="status">게임방을 불러오는 중입니다.</div></main>}>
    <ConnectedRoom {...props} />
  </Suspense>;
}
