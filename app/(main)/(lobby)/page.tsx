import { homeMetadata } from "@/features/i18n/home-metadata";
import { PerabelLobby } from "@/features/perabel/lobby/perabel-lobby";

export const metadata = homeMetadata("ko");

export default function HomePage() {
  return <PerabelLobby />;
}
