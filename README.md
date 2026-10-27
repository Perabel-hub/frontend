# Perabel Frontend

Next.js App Router 기반의 사이트입니다. 기존 주소 `/`, `/snake`, `/login`, `/signup`을 유지하면서 공통 레이아웃과 기능 코드를 분리했습니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다.

`.env.local`의 서버 환경변수로 백엔드를 설정합니다.

```env
AUTH_API_URL=https://api.perabel.xyz
```

## 구조

```text
app/
  layout.tsx                 # 폰트, 공통 스타일, 세션 Provider
  globals.css                # Tailwind 설정과 디자인 토큰
  (main)/                    # Navbar, 계정 메뉴, footer 공유
    layout.tsx
    page.tsx
    snake/page.tsx
  (auth)/                    # 메인 Navbar 없이 인증 화면 표시
    login/page.tsx
    signup/page.tsx
  api/auth/[action]/route.ts # 서버 인증 프록시
components/
  layout/                    # Navbar와 공통 레이아웃 스타일
  ui/                        # 재사용 UI
  brand.tsx
features/
  auth/                      # 폼, 계정 메뉴, API, 세션 동기화
  home/                      # 홈 화면과 게임 목록
  snake/                     # 화면, 조작 훅, 게임판, 게임 규칙
config/
  games.ts                   # 게임 목록: 홈과 메뉴가 함께 사용
  navigation.ts              # 메뉴 구성과 활성 경로 판정
styles/shared.css            # 공통 버튼, 로고, 텍스트, 포커스 스타일
lib/                         # 기능에 종속되지 않는 유틸리티
tests/                       # 인증, 세션, 메뉴, 게임 규칙 검사
```

새 게임·페이지 추가와 의존 방향은 [구조 및 확장 가이드](docs/architecture.md)를 참고하세요.

## 검증과 배포

```bash
npm test
npm run lint
npm run build
npm run start
```

배포 환경에도 `AUTH_API_URL`을 설정하세요. 인증 프록시를 사용하므로 Next.js 서버 실행 환경이 필요합니다.

## Account pages

- `/login`: ID and password.
- `/signup`: ID, password, and password confirmation.
- Both forms POST `{ id, password }` through `/api/auth/login` or `/api/auth/signup` to `https://api.perabel.xyz/auth/login` or `/auth/signup`.
- Set `AUTH_API_URL=https://api.perabel.xyz` in `.env.local` to use the remote backend. Restart the development server after changing this setting; configure the same environment variable on your hosting platform for deployment.
- Browser requests still use the frontend origin (for example, `http://localhost:3000/api/auth/login`). The Next.js route forwards them to `https://api.perabel.xyz/auth/login` on the server and manages HttpOnly session cookies.
- Login expects a nonempty `refreshToken` at the JSON root or under `data`. Confirm this response shape against the backend. Tokens and passwords are never returned to the browser JavaScript or stored in localStorage.
- The refresh token is stored in an HttpOnly, SameSite=Lax session cookie (Secure in production). Refreshing the page restores the logged-in UI via `/api/auth/session`; the main page displays the submitted ID and the shared account menu provides logout. Browser restart persistence is not guaranteed for session cookies.
- Signup rejects mismatched passwords. Successful signup always redirects to `/login` without creating a session, even if the API returns tokens.
- Logout sends `{ refreshToken }` to `/auth/logout` and clears cookies on success or HTTP 401. Other failures retain the session and show a retryable error.
- Login state reflects refresh-token presence, as requested. This is a UI state check, not token validation or authorization. No refresh/validation endpoint or expiry contract was supplied; protected API calls must still be authenticated by the backend.
