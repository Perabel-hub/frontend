import { createContext, useContext, type ReactNode } from "react";

const profile = { name: "나", photo: "" };
export const RoomIdentity = createContext({ viewerId: "a", profile, profiles: {} });
export const useRoomProfile = () => ({ profile });
export const compactProfilePhoto = async (photo: string) => photo;
export function RoomProfileMenu() { return <span className="lounge-profile">나</span>; }
export function RoomAvatar({ id }: { id: string; number?: number }) {
  return <span className="lounge-avatar" aria-label={id} style={{ display: "grid", placeItems: "center", borderRadius: "50%", background: "#795a3a", color: "#ffedcf" }}>{id[0]}</span>;
}
export function Button({ children, ...props }: { children: ReactNode } & React.ComponentProps<"button">) {
  return <button {...props}>{children}</button>;
}
export function IdentityProbe() { return <span hidden>{useContext(RoomIdentity).viewerId}</span>; }
