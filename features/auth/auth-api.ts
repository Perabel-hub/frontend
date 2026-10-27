import type { AuthAction, Credentials, Session } from "./types";

export async function authRequest(action: AuthAction, credentials?: Credentials): Promise<Session> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials ?? {}),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "요청을 처리하지 못했습니다.");
  return data;
}
