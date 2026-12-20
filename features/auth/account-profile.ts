export async function saveAccountNickname(nickname: string, photo?: string, bio?: string) {
  const response = await fetch("/api/auth/profile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nickname, bio, ...(photo !== undefined ? { photo } : {}) }),
    signal: AbortSignal.timeout(15000),
  });
  const data: unknown = await response.json();
  if (!response.ok) {
    const message =
      data &&
      typeof data === "object" &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : "닉네임을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
    throw new Error(message);
  }
  if (
    !data ||
    typeof data !== "object" ||
    !("nickname" in data) ||
    !("userId" in data) ||
    typeof data.nickname !== "string" ||
    typeof data.userId !== "string"
  )
    throw new Error("닉네임 저장 결과를 확인해 주세요.");
  return { userId: data.userId, nickname: data.nickname, ...("bio" in data && typeof data.bio === "string" ? { bio: data.bio } : {}), ...("photo" in data && typeof data.photo === "string" ? { photo: data.photo } : {}) };
}
