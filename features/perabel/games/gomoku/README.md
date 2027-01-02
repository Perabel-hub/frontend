# 오목 프론트엔드

`GomokuGame`은 서버 상태와 공용 기능을 연결하고 화면을 조립합니다. 승패 판정과 대국 변경은 서버가 담당합니다.

| 파일 | 책임 |
| --- | --- |
| `gomoku-game.tsx` | 화면 조립, 메뉴 상태, 명령 실행 |
| `gomoku-board.tsx` | 보드와 포인터 입력, 착수 후보 |
| `gomoku-player-panel.tsx` | 플레이어, 현재 턴, 착수 제한 시간 |
| `gomoku-summary.tsx` / `gomoku-elapsed.tsx` | 진행 수, 마지막 착수, 누적 플레이 시간 |
| `gomoku-actions.tsx` | PC와 모바일에서 공유하는 메뉴와 수순 토글 |
| `gomoku-dialogs.tsx` / `gomoku-reconnect-dialog.tsx` | 확인·기록·결과·재접속 팝업 |
| `gomoku-permissions.ts` | 참가 역할과 연결 상태에 따른 버튼 활성화 조건 |
| `gomoku-clock.ts` / `use-gomoku-clock.ts` | 순수 시간 계산 / 표시 갱신과 턴 만료 타이머 |
| `use-gomoku-practice.ts` | 봇 대국에서만 쓰는 3·4 연결 표시 설정 (기본 꺼짐) |
| `gomoku-format.ts` | 좌표와 착수 제한 시간 형식 |

## 상태와 시간

- 서버 데이터는 `GameClient`의 외부 저장소에서 받습니다. 명령만 필요하면 `useGameActions`, 일부 상태만 필요하면 `useGameSelector`를 사용합니다.
- selector는 원시 값 또는 기존 snapshot의 참조를 반환해야 합니다. 호출할 때마다 새 객체나 배열을 만들지 않습니다.
- 메뉴 열림, 수순 표시, 착수 후보는 로컬 UI 상태입니다. 착수 후보는 대국 ID와 진행 수가 달라지면 무효화됩니다.
- 주기적인 시간 갱신은 플레이어·플레이 시간·재접속 표시 내부에서만 실행합니다. 화면 전체는 턴 만료 시 한 번 갱신합니다.
- 모바일 대국 현황은 플레이어 두 명과 진행 정보 세 칸을 하나의 배경 패널 안에 배치합니다.
- 플레이 시간은 snapshot의 `serverNow`로 기기 시계 차이를 보정하며, 새 서버 시각을 받으면 표시 기준을 다시 잡습니다.
- `startedAt`, `finishedAt`, `pausedAt`, `pausedDurationMs`는 서버 시각입니다. 플레이 시간은 재접속 정지 시간을 제외하며 무르기로 초기화되지 않습니다.
- 재접속 유예 시간과 착수 시간은 별개입니다. 프론트에서 유예 시간을 빼서 정지 시각을 추정하지 않습니다.
- 판 크기는 9·13·15·19이며 기본값은 15입니다. `gomokuForbidDoubleThree`는 기본 켜짐이고 흑·백 모두에 적용됩니다. 서버가 착수 전 검사하며 금수이면 판과 수순을 변경하지 않습니다.
- 이전 서버가 시간 필드를 보내지 않으면 플레이 시간은 `—`로 표시합니다. 서버와 프론트를 함께 배포해야 새 시간 표시가 동작합니다.

## CSS

`gomoku.css`는 진입점입니다. theme는 팔레트와 공통 내비게이션, layout은 화면 배치를 담당합니다. 나머지 CSS는 같은 이름의 컴포넌트 내부 모양과 반응형 규칙을 담당합니다.

새 디자인을 적용할 때 해당 컴포넌트의 기존 규칙을 수정합니다. 진입점 뒤에 덮어쓰기 전용 파일을 추가하지 않습니다. 공용 채팅의 전송 상태·줄바꿈·스크롤은 `room/`에서 관리합니다.

## 검증

- `npm test`: 입력·권한·채팅·시간 계산 회귀 테스트
- `npx tsc --noEmit` / `npm run lint`: 타입과 정적 검사
- `npm run test:gomoku:browser`: 실제 Chromium에서 320·390·768·1024·1440px 화면, 드로어, 터치 드래그, 전송 상태 변경 전후 채팅 크기, 플레이 시간 확인

브라우저 테스트는 독립된 fixture와 임시 프로필을 사용합니다. 로컬 Chrome/Edge/Chromium이 필요하며 경로는 `PERABEL_TEST_BROWSER`로 지정할 수 있습니다. 실제 서버 인증과 네트워크 복구는 서버 통합 테스트에서 별도로 검증합니다.
