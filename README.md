# Perabel Frontend

Perabel 온라인 보드게임의 `/` 방 찾기, `/rooms/[roomCode]` 대기방, 관전, 방장 관리, 그림 맞히기와 오목를 제공합니다. 기본 게임 서버는 `https://game.perabel.xyz`이며 Socket.IO로 연결합니다. 환경변수와 실제 서버 이벤트 계약은 [Perabel 연동 가이드](docs/perabel.md)를 참고하세요.

Next.js App Router 기반의 사이트입니다. 홈 `/`에서 바로 방을 찾으며, 대기방과 인게임은 화면 전체를 사용합니다.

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

## Docker 실행

Docker Engine 또는 Docker Desktop(Linux 컨테이너 모드)과 Compose v2가 필요합니다. 프로젝트 폴더에서 실행하세요.

```bash
docker compose up --build -d
```

[http://localhost:3000/](http://localhost:3000/)에서 접속합니다. 현재 3000번 포트에 실행 중인 `npm run dev`가 있다면 먼저 종료하세요. 기본 설정은 프런트엔드만 컨테이너로 실행하며, 게임 서버는 기존처럼 호스트에서 4000번 포트로 실행합니다.

```bash
docker compose logs -f frontend
docker compose down
```

주소나 포트를 변경하려면 `.env.docker.example`을 `.env.docker`로 복사하고 값을 수정한 뒤 실행하세요.

```bash
docker compose --env-file .env.docker up --build -d
```

이 경우 로그·종료 명령에도 같은 `--env-file .env.docker` 옵션을 사용하세요.

| 변수 | 기본값 | 적용 시점 |
| --- | --- | --- |
| `FRONTEND_PORT` | `3000` | 호스트에 공개하는 포트 |
| `NEXT_PUBLIC_PERABEL_SERVER_URL` | `http://localhost:4000` | 이미지 빌드 시 브라우저 코드에 포함 |
| `AUTH_API_URL` | `https://api.perabel.xyz` | 컨테이너 실행 시 인증 프록시에 적용 |

게임 서버에는 브라우저가 직접 연결하므로 공개 주소를 사용해야 합니다. 로컬 브라우저는 `localhost:4000`으로 접속하며, 다른 PC에서 접속하거나 배포할 때는 게임 서버의 실제 공개 주소로 바꾸고 다시 빌드하세요. 게임 서버 CORS에도 실제 프런트엔드 origin을 허용해야 합니다. Next.js 서버에서 호스트의 인증 백엔드로 연결할 경우에는 `AUTH_API_URL=http://host.docker.internal:<포트>`를 사용합니다.

`.env.local` 등 로컬 환경변수 파일은 이미지에 복사하지 않습니다. Compose의 변수 입력 파일은 기본 `.env` 또는 명시한 `--env-file`입니다. 의존성 설치와 기존 Google Fonts 처리를 위해 이미지 빌드 중 인터넷 연결이 필요합니다.

실행 이미지는 Node.js 24와 Next.js standalone 출력물을 사용하며 일반 사용자 `node`로 실행합니다. `Dockerfile`은 의존성 설치·빌드·실행 단계를 나눴습니다. 관련 방식은 [Docker 멀티 스테이지 빌드 문서](https://docs.docker.com/build/building/multi-stage/)를 참고하세요.

## 구조

```text
app/
  layout.tsx                 # 폰트, 공통 스타일, 세션 Provider
  globals.css                # Tailwind 설정과 디자인 토큰
  (main)/                    # Navbar, 계정 메뉴, footer 공유
    layout.tsx
    page.tsx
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

대기방은 게임 선택 / 참가·관전 / 현재 설정으로 구성합니다. 방장은 준비 없이 시작할 수 있으며 참가자 메뉴에서 강퇴·방장 전달이 가능합니다. 오목은 참가자 2명, 초과 인원은 관전으로 전환됩니다. 역할 변경은 대기방에서 가능하며 진행 중 입장은 관전입니다. 프런트엔드와 게임 서버를 함께 업데이트해야 합니다.

디자인은 Tailwind CSS + shadcn/ui(Button) + Lucide React로 구성하며 Motion으로 화면·카드·드래그 반응을 처리합니다. React Konva는 그림 표시 레이어를 담당하고 기존 래스터 연산은 채우기·지우개와 서버 동기화에 유지합니다. 방 목록은 Socket.IO 구독으로 자동 갱신되고 재연결 시 목록을 다시 가져옵니다. 방장은 대기방에서 참가자 카드의 손잡이를 참가·관전 영역으로 드래그하거나 카드 메뉴로 역할을 변경할 수 있습니다.
