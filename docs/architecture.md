# 구조와 확장 가이드

## 책임과 의존 방향

| 위치 | 책임 | 허용하는 의존 |
| --- | --- | --- |
| `app/` | URL, 메타데이터, 레이아웃, 서버 API 진입점 | 기능, 공통 컴포넌트, 설정 |
| `features/<기능>/` | 해당 기능의 UI·상태·규칙·API | 공통 컴포넌트, 설정, 유틸리티 |
| `components/` | 여러 기능에서 재사용하는 UI·레이아웃 | 공통 컴포넌트, 설정, 유틸리티 |
| `config/` | 사이트 메뉴와 공개 게임 정보 | 다른 설정, 아이콘 등 공통 의존성 |
| `lib/` | 기능과 무관한 유틸리티 | 유틸리티와 라이브러리 |

페이지는 기능을 조합하고, 기능이 페이지를 import하지 않습니다. 공통 모듈에서 기능을 import하는 것도 린트로 차단합니다. 기능별 비즈니스 로직을 `lib/`나 `components/ui/`에 넣지 않습니다. 기능 사이에 공유할 규칙이 생기면 명확한 공통 모듈로 추출하고, 화면 조합은 페이지에서 수행합니다.

현재 규모에 맞춰 기능 내부 폴더는 평평하게 유지합니다. 기능이 커지면 그 기능 안에서 `components/`, `hooks/`, `api/` 등을 나누되 빈 폴더를 미리 만들지 않습니다.

## 레이아웃과 URL

- `app/layout.tsx`: 폰트와 전역 스타일, 단일 `SessionProvider`.
- `app/(main)/layout.tsx`: `Navbar`, `AccountMenu`, 공통 footer. 홈·게임이 공유합니다.
- `app/(auth)/`: 로그인·회원가입은 메인 메뉴 없이 기존 인증 디자인을 사용합니다.
- 괄호 폴더는 URL에 포함되지 않습니다. `/login`은 Google 로그인 화면이며 `/signup`은 `/login`으로 리디렉션합니다.
- 각 페이지는 자신의 `<main>`을 제공합니다. 기능 안에서 Navbar나 전체 사이트 footer를 다시 만들지 않습니다.

## 새 게임 추가

1. `features/<게임명>/`에 게임 화면과 규칙을 만듭니다.
2. `app/(main)/<게임명>/page.tsx`에서 해당 화면을 렌더링하고 메타데이터를 설정합니다.
3. `config/games.ts`의 `games` 목록에 고유한 `id`, 실제 `href`, `title`, `description`을 등록합니다.
4. 홈의 `GameCatalog`와 `config/navigation.ts`가 이 목록을 사용하므로 메뉴·홈 화면을 별도로 수정할 필요가 없습니다.
5. 게임 규칙 테스트를 추가하고 `npm test`, `npm run lint`, `npm run build`를 실행합니다.

등록된 게임에 실제 경로 파일이 있는지, 게임 ID·주소가 중복되는지 테스트에서 확인합니다. 현재 게임 경로는 메인 그룹 바로 아래에 두는 규칙을 사용합니다. 경로 그룹을 더 추가하거나 동적 게임 경로를 도입한다면 해당 검사도 새 규칙에 맞춰 변경해야 합니다.

게임이 아닌 페이지는 `app/(main)/`에 만들고 `config/navigation.ts`에 메뉴를 등록합니다. 게임 수가 많아지면 같은 등록 정보를 사용해 카테고리·검색·별도의 게임 목록 페이지를 추가할 수 있습니다.

## Perabel 구성

Perabel의 로비·방 생성·대기방·게임 전환 구조와 서버 계약은 [Perabel 연동 가이드](perabel.md)에 정리했습니다. `/perabel` 공통 layout의 Provider가 로비·대기방·게임 화면 사이에서 동일한 Socket.IO 연결을 유지합니다. 방을 만든 소켓 ID가 방장 ID이므로 생성 후 페이지 이동에서 연결을 새로 만들지 않습니다.

## 스네이크 구성

- `snake-engine.ts`: React·브라우저에 의존하지 않는 상태 전이와 충돌·먹이 규칙.
- `use-snake-game.ts`: 타이머, 키보드·버튼 입력, 포커스 관리.
- `snake-board.tsx`: 전달받은 상태를 SVG로 표시.
- `snake-game.tsx`: 점수·게임판·설명·컨트롤 조합.
- `snake-settings.tsx`: 보드 크기·이동 간격·음식 개수 설정과 JSON 내보내기.
- `snake-game.css`: 스네이크 전용 스타일.

다른 게임이 스네이크 엔진을 상속할 필요는 없습니다. 실제로 공통되는 코드가 생겼을 때만 추출합니다. 현재 최고 점수는 게임 인스턴스에 보관하며 새로고침 시 초기화됩니다. 서버 랭킹이나 점수 저장은 아직 구현하지 않았습니다.

## 인증과 세션

- `types.ts`: 클라이언트 인증 데이터 타입.
- `auth-api.ts`: 브라우저에서 같은 출처의 `/api/auth/*`를 호출.
- `app/api/auth/[action]/route.ts`: 백엔드 호출과 HttpOnly 쿠키 처리. 비밀 값은 클라이언트 설정 파일에 넣지 않습니다.
- `auth-session.ts`: Provider별 Zustand store와 세션 동기화. 동시에 들어오는 조회는 합치고, 이전 응답이 새 로그인·로그아웃 결과를 덮어쓰지 않게 합니다.
- `session-provider.tsx`: 최초 조회와 창 포커스 이벤트를 최상위에서 한 번 관리. 해제 시 요청과 이벤트를 정리합니다.
- `session-context.ts`: Provider와 구독 훅이 공유하는 Context. Provider의 Fast Refresh와 Context 생성을 분리합니다.
- `use-auth-session.ts`: 조회 요청을 만들지 않고 공통 상태를 구독하는 `useAuthSession()` 훅.
- `AccountMenu`: 모든 메인 페이지의 로그인·로그아웃 UI와 오류 처리.

회원가입 성공 후에는 로그인 화면으로 이동합니다. 로그인 성공 시 홈으로 이동합니다. 계정 상태는 페이지를 이동해도 같은 Provider에서 유지됩니다.

현재 세션 API는 쿠키 존재 여부를 읽는 UI 상태 확인입니다. 권한 판정이나 토큰 유효성 검증을 대신하지 않습니다. 향후 보호된 기능을 추가할 때는 백엔드 인증을 적용하고, 만료·갱신 계약은 서버 API에서 처리해야 합니다.

## 스타일과 렌더링

- `app/globals.css`: Tailwind 설정, 기본 스타일, 디자인 토큰.
- `styles/shared.css`: 사이트 전체에서 재사용하는 버튼·브랜드·포커스 스타일.
- 각 기능의 CSS: 해당 기능 스타일만 관리. `snake-`, `account-menu-`처럼 구별 가능한 이름을 사용합니다.
- 현재 CSS 로더 설정에 맞춰 일반 CSS를 사용합니다. CSS Modules로 전환할 때는 Turbopack의 CSS 변환 규칙도 함께 확인해야 합니다.
- 페이지·레이아웃·게임 목록은 Server Component를 기본으로 사용합니다. 상태·이벤트가 필요한 폼과 게임·계정 UI만 Client Component로 둡니다.
- `HomeContent`에는 서버에서 만든 `GameCatalog`를 children으로 전달합니다. 게임 엔진을 메뉴나 홈 목록에서 import하지 않습니다.

## 검증

- 인증 프록시: 요청 전달, 토큰 비노출, 쿠키, 가입·로그아웃 처리.
- 세션: 중복 조회 합치기, 늦은 응답, 요청 취소, store 격리, 실패 후 재시도.
- 메뉴: 경로 경계 판정, 게임 등록과 실제 경로 연결.
- 게임: 이동, 성장, 반대 방향 차단, 충돌, 재시작, 승리, 설정, 다중 음식, 시간, JSON 스냅샷.
- ESLint: 기능과 공통 코드의 역방향 의존 방지.
- 프로덕션 빌드: 타입, 라우트, 프리렌더링 확인.


## 스네이크 상태 수집

`/snake`가 열린 브라우저에서 다음 API로 현재 렌더링된 엔진 상태를 조회합니다. 서버 API가 아니라 해당 탭의 게임 인스턴스입니다. 페이지를 벗어나면 API를 해제합니다.

```js
const json = window.snakeEngine.getStateJSON(); // JSON 문자열
const state = window.snakeEngine.getState(); // 독립된 객체 복사본
```

`schemaVersion: 1`과 엔진의 모든 필드를 포함합니다: `settings` (`boardSize`, `tickMs`, `foodCount`), `snake`, `foods`, `direction`, `queuedDirection`, `status`, `score`, `best`, `elapsedMs`, `ticks`.
좌표는 왼쪽 위가 `(0, 0)`이고 x는 오른쪽, y는 아래로 증가합니다. `snake[0]`은 머리입니다. 상태는 `ready`, `running`, `over`, `won`입니다. `elapsedMs`는 마지막 이동 시점까지 실제 경과한 밀리초이며 게임 종료 시 고정됩니다. 백그라운드에서는 브라우저 타이머 제한으로 이동 빈도가 낮아질 수 있습니다. `ticks`는 충돌한 마지막 이동까지 포함합니다.

UI의 고급설정에서는 현재 상태 JSON이 게임 상태 변경마다 실시간 갱신됩니다. JSON 저장 버튼은 누른 순간의 상태를 파일로 저장합니다.

엔진을 직접 실행하는 학습 코드에서는 `createGame`, `gameReducer`, `serializeGameState`를 사용합니다. `start`, `configure`, `tick`의 `random` 값을 시드로 사용해 음식 생성을 재현할 수 있습니다. 각 음식마다 시드 기반 생성기에서 새 난수를 뽑아 남은 빈 칸 중 하나를 선택합니다. 실제 플레이에서는 시작·재시작·설정 적용마다 새로운 난수를 전달합니다. `createGame`의 세 번째 인자도 난수이며 기본값은 초기 렌더링 일치를 위해 고정되어 있습니다. `elapsedMs`를 생략하면 매 tick마다 설정된 이동 간격만큼 시간이 증가합니다. `turn`은 한 tick당 한 번만 허용하며 역방향 입력을 무시합니다.

보드는 8–40칸, 이동 간격은 50–500ms, 음식은 1–20개입니다. 설정 적용 시 준비 상태로 돌아가며 점수와 시간을 초기화하고 방문 최고 점수는 유지합니다. 빈 칸이 음식 개수보다 적으면 가능한 만큼만 배치하고 뱀이 모든 칸을 채우면 승리합니다. 레벨이나 점수에 따른 자동 가속은 없습니다. 방향키 또는 WASD로 이동하고 R 키 또는 재시작 버튼으로 재시작합니다.
