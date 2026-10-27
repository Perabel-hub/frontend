import { Gamepad2, House, type LucideIcon } from "lucide-react";
import { games } from "./games";

type NavigationItem = { href: string; label: string; Icon: LucideIcon };

export const navigationItems: readonly NavigationItem[] = [
  { href: "/", label: "홈", Icon: House },
  ...games.map(game => ({ href: game.href, label: game.title, Icon: Gamepad2 })),
];

export function isActiveRoute(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}
