# 구조와 확장 가이드

## 책임과 의존 방향

| 위치 | 책임 | 허용하는 의존 |
| --- | --- | --- |
| `app/` | URL, 메타데이터, 레이아웃, 서버 API 진입점 | 기능, 공통 컴포넌트, 유틸리티 |
| `features/<기능>/` | 해당 기능의 UI·상태·타입·API | 공통 컴포넌트, 유틸리티 |
| `components/` | 재사용 UI와 브랜드, 공통 레이아웃 스타일 | 공통 컴포넌트, 유틸리티 |
| `lib/` | 기능과 무관한 유틸리티 | 유틸리티와 라이브러리 |

페이지는 기능을 조합하고, 기능이 페이지를 import하지 않습니다. 공통 모듈에서 기능을 import하는 것도 린트로 차단합니다. 기능별 비즈니스 로직은 해당 기능 안에 둡니다. 실제로 공유할 코드가 생겼을 때만 공통 모듈로 추출합니다.

## 레이아웃과 URL

- `app/layout.tsx`: 폰트, 전역 스타일, 단일 `SessionProvider`.
- `app/(main)/layout.tsx`: `AuthGuard`, `GameProvider`, 화면 전환 모션과 게임 스타일. 로비와 방 사이에서 같은 소켓 연결을 유지합니다.
- `/`: 실시간 방 목록과 방 생성·입장.
- `/rooms/[roomCode]`: 대기방. layout의 `RoomEntry`가 연결 완료 후 자동 입장을 처리합니다.
- `/rooms/[roomCode]/game`: 7홀덤 화면.
- `/login`: Google 로그인 화면. `/signup`은 `/login`으로 이동합니다.
- `/perabel`, `/perabel/lobby`, `/perabel/robby`와 이전 방 URL은 현재 경로로 리디렉션합니다. 기존 초대 링크와 복귀 경로를 위해 유지합니다.

괄호 폴더는 URL에 포함되지 않습니다. 각 화면은 자신의 `<main>`을 제공합니다.

## Perabel 구성과 확장

- `features/perabel/shared/`: 서버 타입·검증, Socket.IO 클라이언트, React 구독, 연결 생명주기와 화면 전환 모션.
- `features/perabel/lobby/`: 방 목록, 검색·필터, 생성·코드 입장.
- `features/perabel/room/`: 대기방, 참가·관전 전환, 방장 관리, 채팅과 옵션.
- `features/perabel/games/`: 7홀덤 UI와 카드·공용 보드·베팅 연출.
- `features/perabel/styles/`: 게임 공통 스타일과 테마.

현재 게임은 7홀덤 하나이며 내부 식별자는 `poker`입니다. 새 게임을 추가한다면 `games/<게임명>/`에 구현하고 `shared/types.ts`의 타입·검증, `room-socket.ts`의 이벤트, 대기방 게임 선택과 `perabel-room.tsx`의 화면 전환을 함께 연결합니다. 서버 계약과 권한 검사도 게임 서버에 구현해야 합니다. 자세한 연동 방식은 [Perabel 연동 가이드](perabel.md)를 참고하세요.

## 인증과 세션

- `types.ts`: 클라이언트 세션 타입.
- `app/api/auth/[action]/route.ts`: Google OAuth, 백엔드 세션 검증, HttpOnly 쿠키와 토큰·로그아웃 처리. 비밀 값은 클라이언트에 넣지 않습니다.
- `auth-session.ts`: Provider별 Zustand store와 세션 동기화. 중복 조회를 합치고 오래된 응답이 새 상태를 덮어쓰지 않게 합니다.
- `session-provider.tsx`: 최초 조회와 창 포커스 이벤트 관리.
- `session-context.ts`, `use-auth-session.ts`: 공통 세션 Context와 구독 훅.
- `auth-guard.tsx`: 로그인 상태 확인 후 메인 화면 표시, 미인증 시 원래 경로를 포함해 로그인 화면으로 이동.
- `auth-form.tsx`, `redirect.ts`: Google 로그인 UI와 앱 내부 복귀 경로 검증.

세션은 페이지 이동 중에도 유지됩니다. 권한 판정은 백엔드와 게임 서버에서 수행합니다. 인증 설정과 토큰 계약은 [README](../README.md)의 인증 설명을 참고하세요.

## 스타일과 검증

`app/globals.css`는 Tailwind 설정과 디자인 토큰, `styles/shared.css`는 공통 버튼·브랜드·포커스를 관리합니다. 기능별 CSS는 해당 기능 안에 두고 클래스 이름에 기능 접두어를 사용합니다. 상태와 이벤트가 필요한 UI는 Client Component로 둡니다.

변경 후 `npm test`, `npm run lint`, `npm run build`를 실행합니다. 테스트는 인증 프록시·세션·소켓 인증, 직접 방 입장·재접속, 서버 데이터 검증과 게임 이벤트를 확인합니다. `npm run test:perabel:live`는 별도 실행 중인 게임 서버와 인증 토큰이 필요한 연동 검사입니다.
