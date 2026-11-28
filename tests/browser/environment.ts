export function createGameClient() { throw new Error("The browser fixture supplies its own client."); }
export const usePathname = () => "/rooms/TEST01/game";
function navigate(path: string) { document.body.dataset.route = path; }
export const useRouter = () => ({ replace: navigate, push: navigate });
