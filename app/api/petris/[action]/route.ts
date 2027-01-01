import { cookies } from "next/headers";

const headers = { "Cache-Control": "no-store", Vary: "Cookie" };
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers });
/** The record of a long game, packed */
const LONGEST = 90_000;

async function backend(action: string, body: unknown) {
  const base = (process.env.AUTH_API_URL || (process.env.NODE_ENV === "production" ? "https://api.perabel.net" : "http://localhost:3001")).replace(/\/$/, "");
  const response = await fetch(`${base}/petris/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(10_000) });
  return response.ok ? answer(await response.json()) : answer({ message: "랭킹을 처리하지 못했어요." }, response.status);
}
const session = async () => (await cookies()).get("perabel-session")?.value;

/** The ranks of every mode. Anybody may look. */
export async function GET(_: Request, context: RouteContext<"/api/petris/[action]">) {
  if ((await context.params).action !== "ranks") return answer({ message: "지원하지 않는 요청입니다." }, 404);
  const refreshToken = await session();
  try { return await backend("ranks", refreshToken ? { refreshToken } : {}); } catch { return answer({ message: "랭킹 서버에 연결할 수 없습니다." }, 502); }
}

/** Begins a game that counts, and hands in its record. */
export async function POST(request: Request, context: RouteContext<"/api/petris/[action]">) {
  const { action } = await context.params;
  if (action !== "start" && action !== "finish") return answer({ message: "지원하지 않는 요청입니다." }, 404);
  const url = new URL(request.url), host = request.headers.get("host") || url.host, site = request.headers.get("sec-fetch-site");
  const own = /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host) ? new URL(`${url.protocol}//${host}`).origin : new URL(process.env.APP_ORIGIN || request.url).origin;
  if (request.headers.get("origin") !== own || (site && site !== "same-origin")) return answer({ message: "허용되지 않은 요청입니다." }, 403);
  const refreshToken = await session();
  if (!refreshToken) return answer({ message: "로그인이 필요합니다." }, 401);
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return answer({ message: "잘못된 요청입니다." }, 400); }
  const { mode, rules, game, record } = input ?? {};
  if (action === "start" ? typeof mode !== "string" || typeof rules !== "number" : typeof game !== "string" || typeof record !== "string" || record.length > LONGEST) return answer({ message: "잘못된 요청입니다." }, 400);
  try { return await backend(action, action === "start" ? { refreshToken, mode, rules } : { refreshToken, game, record }); } catch { return answer({ message: "랭킹 서버에 연결할 수 없습니다." }, 502); }
}
