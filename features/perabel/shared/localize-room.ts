import { isBot, memberName, roomMembers, type GameRoom } from "@/features/perabel/shared/types";

type Translate = (text: string) => string;
const known = new WeakMap<GameRoom, { t: Translate; room: GameRoom }>();

/**
 * The server names the bots in Korean, and a member without a name only gets a number. Both are shown in the viewer's
 * language, while the names that people chose stay as they are. The same room always gives the same object.
 */
export function localizeRoom(room: GameRoom, t: Translate): GameRoom {
  const last = known.get(room);
  if (last?.t === t) return last.room;
  const members = new Set([...roomMembers(room), ...(room.tableGame?.players ?? [])]);
  const named = [...members].filter((id) => isBot(id) || !room.memberProfiles?.[id]?.name)
    .map((id) => { const name = memberName(room, id); return [id, name, t(name)] as const; })
    .filter(([, name, shown]) => name !== shown);
  const shown = !named.length ? room : {
    ...room,
    memberProfiles: { ...room.memberProfiles, ...Object.fromEntries(named.map(([id, , name]) => [id, { photo: "", ...room.memberProfiles?.[id], name }])) },
  };
  known.set(room, { t, room: shown });
  return shown;
}
