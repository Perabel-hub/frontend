# Perabel Frontend

## Path Alias

`@/`는 `frontend/` 루트를 가리킵니다. `tsconfig.json`의 `paths` 설정을 Next.js와 TypeScript가 함께 사용합니다.

프로젝트 내부 import는 같은 폴더의 파일과 CSS를 포함해 `@/`로 통일합니다. 패키지 import와 `public/` 파일의 URL은 기존 방식으로 사용합니다.

```tsx
import { useAuthSession } from "@/features/auth/use-auth-session";
import { GomokuBoard } from "@/features/perabel/games/gomoku/gomoku-board";
import "@/features/perabel/games/gomoku/gomoku.css";
```

VS Code 자동 import도 `.vscode/settings.json`에서 상대 경로 대신 alias를 우선하도록 설정했습니다. 소스의 상대 경로 import는 ESLint로 검사합니다. Node.js 테스트의 `new URL(..., import.meta.url)`은 파일을 읽는 경로이므로 상대 경로를 사용합니다.

Perabel은 오목·바둑·장기·체스·리버스의 2인 대국과 야추·스컬킹·티츄·마작·윷놀이·마이티·쿼리도의 여러 명이 하는 게임, 방 찾기, 대기방, 관전과 방장 관리를 지원합니다. 기본 게임 서버는 `https://game.perabel.net`이며 Socket.IO로 연결합니다. 환경변수와 실제 서버 이벤트 계약은 [Perabel 연동 가이드](docs/perabel.md)를 참고하세요.

Next.js App Router 기반의 사이트입니다. 홈 `/`에서 바로 방을 찾으며, 대기방과 인게임은 화면 전체를 사용합니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다.

`.env.local`의 서버 환경변수로 백엔드를 설정합니다.

```env
AUTH_API_URL=https://api.perabel.net
```

## Docker 실행

Docker Engine 또는 Docker Desktop(Linux 컨테이너 모드)과 Compose v2가 필요합니다. 프로젝트 폴더에서 실행하세요.

```bash
docker compose up --build -d
```

[http://localhost:3000/](http://localhost:3000/)에서 접속합니다. 현재 3000번 포트에 실행 중인 `npm run dev`가 있다면 먼저 종료하세요. 기본 설정은 프런트엔드만 컨테이너로 실행하며, 게임 서버는 별도로 실행합니다.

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
| `NEXT_PUBLIC_PERABEL_SERVER_URL` | `https://game.perabel.net` | 이미지 빌드 시 브라우저 코드에 포함 |
| `AUTH_API_URL` | `https://api.perabel.net` | 컨테이너 실행 시 인증 프록시에 적용 |

게임 서버에는 브라우저가 직접 연결하므로 공개 주소를 사용해야 합니다. 로컬 개발에서는 `http://localhost:3002`처럼 실행 중인 게임 서버 주소를 지정하고, 다른 PC에서 접속하거나 배포할 때는 게임 서버의 실제 공개 주소로 바꾸고 다시 빌드하세요. 게임 서버 CORS에도 실제 프런트엔드 origin을 허용해야 합니다. Next.js 서버에서 호스트의 인증 백엔드로 연결할 경우에는 `AUTH_API_URL=http://host.docker.internal:<포트>`를 사용합니다.

`.env.local` 등 로컬 환경변수 파일은 이미지에 복사하지 않습니다. Compose의 변수 입력 파일은 기본 `.env` 또는 명시한 `--env-file`입니다. 의존성 설치와 기존 Google Fonts 처리를 위해 이미지 빌드 중 인터넷 연결이 필요합니다.

실행 이미지는 Node.js 24와 Next.js standalone 출력물을 사용하며 일반 사용자 `node`로 실행합니다. `Dockerfile`은 의존성 설치·빌드·실행 단계를 나눴습니다. 관련 방식은 [Docker 멀티 스테이지 빌드 문서](https://docs.docker.com/build/building/multi-stage/)를 참고하세요.

## 구조
- 카드를 내는 연출은 물건의 `entry`로 고른다. `slam`은 내려찍기, `doom`은 더 무겁게 내려찍기, `splash`는 물에서 솟아오르기(`scene/entry.ts`), `flag`는 백기 흔들기(`scene/flag.ts`), `kraken`과 `whale`은 바다 괴물(`scene/beasts.ts`)이다. `strike`는 다른 물건을 덮치는 연출(`scene/strike.ts`), `shy`는 지고 쭈그러드는 연출이고 스컬킹에서는 `skull-duels.ts`가 누가 누구를 잡는지 정한다. 낸 카드를 말하는 음성은 `public/audio/skullking/cards.mp3` 하나이고 각 문장의 위치는 `skull-voice.ts`에 있다. 카드 글자는 `skullArt(locale)`처럼 언어마다 따로 그린 `Art`를 넘겨 바꾼다.

```text
app/
  layout.tsx                 # 폰트, 공통 스타일, 세션 Provider
  globals.css                # Tailwind 설정과 디자인 토큰
  (main)/                    # 인증 가드, 게임 Provider, 화면 전환 공유
    layout.tsx
    page.tsx
  (auth)/                    # 인증 화면
    login/page.tsx
  api/auth/[action]/route.ts # 서버 인증 프록시
components/
  layout/                    # 공통 레이아웃 스타일
  ui/                        # 재사용 UI
  brand.tsx
features/
  auth/                      # 로그인 폼, 인증 가드, 세션 동기화
  perabel/                   # 로비, 대기방, 게임, Socket.IO 상태
styles/shared.css            # 공통 버튼, 로고, 텍스트, 포커스 스타일
lib/                         # 기능에 종속되지 않는 유틸리티
tests/                       # 인증, 세션, 방 입장과 게임 이벤트 검사
```

새 게임·페이지 추가와 의존 방향은 [구조 및 확장 가이드](docs/architecture.md)를 참고하세요.

## 검증과 배포

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run start
```

`master`에 push하거나 PR을 만들면 GitHub Actions가 테스트, 린트, 타입 검사와 빌드를 실행합니다. 모두 성공한 `master` 커밋만 배포하며 하나라도 실패하면 운영 서버는 바뀌지 않습니다.

배포 환경에도 `AUTH_API_URL`을 설정하세요. 인증 프록시를 사용하므로 Next.js 서버 실행 환경이 필요합니다.

## Google 로그인과 인증

프론트엔드와 중앙 `backend`, 필요한 독립 게임 서버를 함께 실행합니다. 인증·방·채팅·소켓 연결은 backend가 담당하고 게임 규칙 처리는 NATS를 통해 각 게임 서버로 전달합니다. 기존 아이디·비밀번호 API와 `/signup`은 제거했습니다. 기본 이동 경로는 `/perabel/lobby`입니다.

로컬 `.env.local`:

```dotenv
AUTH_API_URL=http://localhost:3001
NEXT_PUBLIC_PERABEL_SERVER_URL=http://localhost:3001
```

운영에서는 `AUTH_API_URL=https://api.perabel.net`, `NEXT_PUBLIC_PERABEL_SERVER_URL=https://game.perabel.net`처럼 인증 backend와 게임 서버 주소를 각각 설정합니다. `AUTH_API_URL`은 Next.js 서버에서 사용하고 `NEXT_PUBLIC_PERABEL_SERVER_URL`은 브라우저에서 사용하므로 변경 후 다시 빌드합니다.

백엔드 `.env.example`의 Google OAuth 설정을 적용하고, [Google OAuth 웹 서버 가이드](https://developers.google.com/identity/protocols/oauth2/web-server)에 따라 웹 애플리케이션 클라이언트를 만드세요. Google Console의 승인된 리디렉션 URI와 `GOOGLE_REDIRECT_URI`는 다음 주소와 정확히 일치해야 합니다.

- 로컬: `http://localhost:3000/api/auth/callback`
- 운영: `https://<프론트엔드 호스트>/api/auth/callback`

로컬에서 로그인하면 frontend가 `http://localhost:3000/api/auth/callback`을 로그인 시작과 코드 교환 양쪽에 전달하므로 backend의 기본 `GOOGLE_REDIRECT_URI`가 운영 주소여도 로컬로 돌아옵니다. `127.0.0.1:3000` 접속도 같은 방식으로 해당 호스트를 유지합니다. Google Console에 사용하는 로컬 주소를 승인된 리디렉션 URI로 등록해야 합니다. 다른 로컬 포트는 backend의 `GOOGLE_REDIRECT_URIS`에 전체 콜백 주소를 쉼표로 추가하고 Google Console에도 등록합니다. 변경한 frontend와 backend를 함께 재시작하세요. 로컬 컨테이너 접속에서는 운영 `APP_ORIGIN`이 설정되어 있어도 로컬 출처로 토큰·로그아웃을 검증하며 HTTP 로컬 쿠키에는 Secure를 붙이지 않습니다.

개발 모드에서는 백엔드가 `.env`를 읽습니다. 운영 컨테이너에서는 Compose가 환경 변수를 전달합니다. Google client secret은 백엔드에만 설정하며 프론트엔드나 `NEXT_PUBLIC_*` 변수에 넣지 않습니다. 실제 Google 로그인은 유효한 OAuth 자격 증명과 등록된 리디렉션 URI가 필요합니다.

`/api/auth/google` → Google → `/api/auth/callback` 순서로 진행합니다. 백엔드가 로그인 URL 생성, PKCE 코드 교환, Google UserInfo 확인 및 앱 토큰 발급을 담당합니다. 프론트엔드는 10분 유효한 HttpOnly 흐름 쿠키로 state를 확인하고 복귀 경로를 앱 내부 페이지로 제한합니다.

세션은 7일 절대 만료이며 HttpOnly/SameSite=Lax 쿠키에 저장합니다. 운영 HTTPS에서는 Secure를 사용합니다. `/api/auth/session`은 서버 검증 결과만 반환합니다. 인증 서버가 401로 거절할 때만 로그아웃하며, 일시적인 오류에서는 로그인과 대국 화면을 유지하고 다시 연결될 때까지 재시도합니다. 로그인 시도는 방문자 IP별로 1분에 20회까지 허용합니다. `/api/auth/token`은 같은 출처의 POST 요청에만 15분 유효한 access token을 반환하며 브라우저 저장소에 저장하지 않습니다. Socket.IO는 handshake의 `auth.token`으로 인증하고 연결을 유지하면서 10분마다 토큰을 갱신합니다. 서버는 모든 수신 패킷에서 유효성을 확인하며, access 만료 시 연결을 종료합니다. 세션 폐기는 backend에서 즉시 거부하며, 게임 서버는 최대 1초 캐시로 요청을 검증하고 유휴 연결도 5초마다 다시 확인합니다.

추가 REST API는 백엔드의 `@UseGuards(AccessTokenGuard)`를 사용하고 `Authorization: Bearer <accessToken>`을 보내세요. 예시인 `GET /auth/me`는 Google subject에 연결된 MongoDB 회원 ID를 반환합니다. 사용자 ID나 방장 권한을 클라이언트 입력으로 신뢰하지 않습니다. 기존 게임 권한은 검증된 소켓 연결과 서버 방 상태를 기준으로 확인합니다.

access·refresh 토큰의 해시와 만료 시각은 중앙 `backend`의 MongoDB에 저장합니다. 같은 중앙 서버의 Socket.IO가 `AuthService.introspect()`로 참가 자격을 검증합니다. 독립 게임 서버에는 Google·JWT 비밀키나 MongoDB 정보가 없습니다. 현재 중앙 서버는 단일 프로세스로 실행하며 방·대국 스냅샷을 메모리에 보관합니다. 자세한 실행 설정은 [중앙 서버 구조](../backend/MICROSERVICES.md)를 확인하세요.

대기방은 좌우 진영 선택, 참가·관전 및 방 설정으로 구성합니다. 방장은 준비 없이 시작할 수 있으며 참가자 메뉴에서 강퇴·방장 전달이 가능합니다. 두 자리의 교환은 방장이 할 수 있습니다. 프런트엔드와 백엔드를 함께 업데이트해야 합니다.

디자인은 Tailwind CSS + shadcn/ui + Lucide React로 구성하며 Motion으로 화면 전환과 드래그 반응을 처리합니다. 방 목록은 Socket.IO 구독으로 자동 갱신되고 재연결 시 목록을 다시 가져옵니다. 방장은 대기방에서 참가자 카드의 손잡이를 참가·관전 영역으로 드래그하거나 카드 메뉴로 역할을 변경할 수 있습니다.


### Google 로그인 버튼이 `error=unavailable`로 돌아오는 경우

이 오류는 Google 인증 이전에 frontend가 backend의 `POST /auth/google/start`에서 정상적인 로그인 URL을 받지 못한 경우입니다. backend에 접속할 수 있는지, 최신 Google 인증 API가 배포됐는지, Google 환경변수가 실행 중인 컨테이너에 전달됐는지 확인합니다. backend가 502를 반환하면 먼저 backend 컨테이너와 앞단 프록시를 복구해야 합니다.

운영 frontend 환경:

```dotenv
APP_ORIGIN=https://perabel.net
AUTH_API_URL=https://api.perabel.net
```

운영 backend에는 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`과 `GOOGLE_REDIRECT_URI=https://perabel.net/api/auth/callback`을 설정하고 Google Console의 웹 OAuth 클라이언트에도 정확히 같은 승인된 리디렉션 URI를 등록합니다. OAuth 동의 화면이 테스트 상태라면 사용할 계정을 테스트 사용자로 추가합니다. 비밀키는 backend에만 보관합니다.

`APP_ORIGIN`은 프록시 뒤에서 토큰 발급·로그아웃 요청의 실제 출처를 검사하는 공개 frontend 주소입니다. 내부 페이지 이동은 상대 경로로 응답하여 `HOSTNAME=0.0.0.0` 같은 서버 바인드 주소가 브라우저 주소에 노출되지 않도록 합니다. 환경변수 변경은 컨테이너 재생성이 필요합니다.

```bash
# frontend 디렉터리; .env.docker를 사용하는 경우
docker compose --env-file .env.docker up --build -d frontend
# backend 디렉터리
docker compose up --build -d backend
```

### 방 설정과 오목

전체 화면은 흰색 테마를 사용합니다. 방 생성 시 비밀번호를 설정할 수 있으며 오목은 기본 15×15 판을 사용합니다. 참여 중인 대기방은 전체 로비의 `방 설정`에서도 이름·비밀번호를 바꿀 수 있습니다. 게임이 시작된 뒤에는 신규 입장을 막습니다. 오목의 착수 기록과 대기방 복귀는 오른쪽 위 메뉴에 있으며, 차례 배경과 승패 팝업으로 진행 상태를 표시합니다. 게임 중 관전자 버튼에서 목록을 확인하고, 종료 후에는 각자 `대기실로` 버튼을 눌러 돌아갑니다. 다른 사람이 결과를 보는 동안에는 다음 게임 시작을 기다립니다. 오목 대기방에서 1번 자리는 흑, 2번은 백이며 혼자일 때는 1번·2번 빈 자리를 자유롭게 선택할 수 있습니다. 두 자리가 차면 방장만 드래그나 `흑·백 자리 바꾸기` 버튼으로 교환할 수 있습니다. 자리 순서가 게임 시작 시 선공·후공에 반영됩니다. 오목 착수 시간은 기본 한 수당 1분이며 대기실의 `방 설정`에서 방장이 15초~5분으로 바꿀 수 있습니다. 제한 시간을 넘기면 시간 초과 패배로 처리하고 연결 복구 대기 중에는 착수 시간을 멈춥니다. 작은 화면과 모바일 가로·세로에 맞춰 판과 메뉴 크기·배치를 조절합니다.

오목은 위에서 내려다보는 고정 시점을 쓰며 판을 돌릴 수 없습니다. 확대한 상태에서 끌면 판이 옮겨집니다. 화면은 `features/perabel/games/gomoku/scene/`에 모여 있습니다.

| 파일 | 맡은 일 |
| --- | --- |
| `gomoku-wood.ts` | 원목 무늬를 처음 한 번만 그려 두고, 격자선·화점·돌 그림자는 셰이더로 계산 |
| `gomoku-stones.ts` | 흑돌과 백돌 재질, 착수 미리보기, 금빛 테두리, 사라지는 효과 |
| `gomoku-signs.ts` | 마지막 수, 금수 표시, 파문, 오목 연결선, 판 어둡게 하기 |
| `gomoku-fx.ts` | 나무 가루, 금빛 가루, 진주 가루 같은 파티클. 그래픽 설정이 낮으면 수가 줄어듦 |
| `gomoku-shows.ts` | 착수, 승리, 무르기, 무승부, 판 정리의 시간 순서 |

연출 시간은 `gomoku-timing.ts`에, 기기에서 합성하는 소리는 `gomoku-sound.ts`에 있습니다. 착수음은 `gomoku-stone.ts`에서 합성하며, `node scripts/gomoku-stone-wav.mjs`를 실행하면 예전 소리와 세 가지 음색(Soft Click, Premium Stone, Crisp Click)을 비교할 WAV 파일을 만듭니다. 대국에는 Premium Stone을 씁니다. 승리 연출은 서버가 승리를 알린 뒤에만 나옵니다. 열린 3, 열린 4, 방어 강조는 관리자 `연출 보기`에서만 나오고 실제 대국에는 나오지 않습니다. 메뉴의 `움직이는 연출`을 끄거나 기기에서 동작 줄이기를 켜면 마지막 수, 연결된 다섯 돌, 결과만 움직임 없이 표시합니다.

대기방 또는 게임 도중 새로고침·연결 끊김은 같은 로그인 계정으로 60초 이내에 복귀할 수 있습니다. 방 찾기 화면으로 접속해도 서버에서 현재 방을 먼저 복구한 뒤 대기방 또는 게임 화면으로 자동 이동합니다. 종료 후 이미 대기실로 돌아온 사람은 대기방으로 이동하며, 직접 방을 나갔거나 복구 시간이 지난 경우에는 방 찾기 화면에 머뭅니다. 기다리는 동안 대국은 일시 정지됩니다. `방 나가기` 확인 후 직접 퇴장하면 기권패입니다. 이 기능은 frontend와 중앙 backend를 함께 반영해야 하며, 로컬 테스트 시 frontend의 `NEXT_PUBLIC_PERABEL_SERVER_URL=http://localhost:3001`와 중앙 backend 및 독립 오목 서버를 사용하세요.

방 찾기·대기방·인게임은 로고와 프로필 메뉴가 있는 공통 상단바를 사용합니다. 방 안에서는 방 코드와 초대 링크 복사도 표시합니다. 오목판은 화면 크기에 맞춰 자동으로 조절되며 별도의 확대·축소 버튼은 표시하지 않습니다. 기본 입력 장치가 터치인 모바일에서는 교차점을 선택해 미리 본 뒤 `착수` 버튼으로 확정합니다. PC에서는 클릭 즉시 착수하며, 좁은 PC 창에서도 이 동작을 유지합니다. 모바일에서는 방향·취소 버튼 없이 착수 버튼만 제공하며 다른 교차점을 터치해 선택을 바꿀 수 있습니다.

오목의 흑·백 카드에는 프로필과 큰 착수 시계, 남은 시간 막대를 표시하고 10초 이하를 강조합니다. `포기`는 방을 떠나지 않고 패배로 종료합니다. 대기방의 `게임 설정`은 오목의 한 수 제한 시간과 무르기 허용 여부만 변경합니다. 방 제목 옆 수정 버튼은 방 이름·정원·비밀번호를 관리합니다. 비밀번호를 입력하면 잠금 방으로 저장하고 빈칸으로 저장하면 기존 잠금도 해제합니다. 무르기를 허용한 판에서는 상대 동의 후 요청자의 마지막 수와 그 뒤의 응수를 되돌립니다. 요청 대기 중에도 시계는 흐르고 새 착수나 종료 시 요청을 취소합니다. 모바일에서는 판을 누르거나 드래그해 마지막 위치를 선택한 뒤 착수 버튼으로 확정합니다.
