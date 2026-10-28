import { Suspense, type ReactNode } from "react";
import { RoomEntry } from "@/features/perabel/room-provider";

type Props = {
  children: ReactNode; params: Promise<{ roomId: string }>;
};

async function ConnectedRoom({ children, params }: Props) {
  const { roomId } = await params;
  return <RoomEntry key={roomId} roomId={roomId}>{children}</RoomEntry>;
}

export default function RoomLayout(props: Props) {
  return <Suspense fallback={<main className="pb-page"><div className="pb-panel pb-empty" role="status">게임방을 불러오는 중입니다.</div></main>}>
    <ConnectedRoom {...props} />
  </Suspense>;
}
