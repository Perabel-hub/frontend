import { useSyncExternalStore } from 'react';
export const Google_Sans = () => ({ className: 'fixture-font' });
export function createGameClient() { throw new Error("The browser fixture supplies its own client."); }
export const usePathname = () => "/rooms/TEST01/game";
const authListeners = new Set<() => void>();
type TestSession = { authenticated: boolean; ready: boolean; userId: string | null; nickname: string | null; isAdmin: boolean; setNickname: (id: string, nickname: string) => boolean; update: (value: Partial<TestSession>) => void };
let session: TestSession = { authenticated: true, ready: true, userId: 'a', nickname: '나', isAdmin: false,
  setNickname(id, nickname) { if (session.userId !== id || !session.authenticated) return false; setTestSession({ nickname }); return true; }, update: value => setTestSession(value) };
export function setTestSession(value: Partial<TestSession>) { session = { ...session, ...value }; authListeners.forEach(listener => listener()); }
export const useAuthSession = () => useSyncExternalStore(listener => { authListeners.add(listener); return () => authListeners.delete(listener); }, () => session, () => session);
function navigate(path: string) { document.body.dataset.route = path; }
export const useRouter = () => ({ replace: navigate, push: navigate });
