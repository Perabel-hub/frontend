import { PerabelRoom } from "@/features/perabel/perabel-room";

export default async function RoomPage({ params }: { params: Promise<{ roomCode: string }> }) {
  const { roomCode } = await params;
  return <PerabelRoom roomCode={roomCode} />;
}
