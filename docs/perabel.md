# Perabel 게임 서버 연동

게임 서버의 실제 Socket.IO 게이트웨이에 맞춰 연결합니다. 기본 주소는 `https://game.perabel.xyz`입니다. 로컬 개발에서는 `NEXT_PUBLIC_PERABEL_SERVER_URL=http://localhost:3002`를 지정하세요.

## 화면 흐름

- `/perabel/lobby`: 실시간 방 목록, 검색, 참가 가능 필터, 새로고침, 방 생성, 코드 입력 입장.
- `/perabel`, `/perabel/robby`: `/perabel/lobby`로 이동.
- `/perabel/ABC123`: `/perabel/rooms/ABC123`으로 이동 후 서버 연결 시 자동 입장. 코드 입력과 URL 모두 앞뒤 공백을 제거하고 대문자로 정규화하며 영문·숫자 6자리만 허용합니다.
- 방 생성: 방 이름(공백 제외 1~20자)과 최대 인원(2~16명, 기본 4명)을 입력 → 서버의 성공 ack 확인 → 생성한 방으로 이동.
- `/perabel/rooms/[roomCode]`: 참가자 목록·방장·본인 표시, 실시간 입장/퇴장 반영, 방 나가기.
- `/perabel/rooms/[roomCode]/game`: 실시간 그림판·정답 입력·턴·점수 화면. 서버 상태가 `playing`이면 자동 이동.
- 브라우저 뒤로가기로 로비에 돌아와도 참여 중인 방은 유지합니다. 로비 배너에서 대기방 복귀 또는 명시적 퇴장이 가능합니다.

2명 이상이 입장하고 방장을 포함한 전원이 준비 완료를 누르면 방장이 시작합니다. 입장 순서대로 한 번씩 60초 동안 그리며, 나머지 참가자는 정답을 제출합니다. 전원이 맞히거나 시간이 끝나면 정답을 5초간 공개한 뒤 다음 차례로 넘어갑니다. 정답자는 100점, 출제자는 정답자 한 명당 50점을 받습니다. 게임 종료 후 방장이 대기방으로 돌아가면 준비 상태를 초기화하고 다시 시작할 수 있습니다.

## 서버 주소

환경변수가 없으면 `https://game.perabel.xyz`에 연결됩니다. 서버를 바꿀 때 `.env.local`과 배포 빌드 환경에 아래 값을 지정합니다.

```env
NEXT_PUBLIC_PERABEL_SERVER_URL=http://localhost:3002
```

변경 후 개발 서버 재시작 또는 배포 재빌드가 필요합니다. 과거 제안 규격의 `NEXT_PUBLIC_PERABEL_API_URL`, `NEXT_PUBLIC_PERABEL_WS_URL`은 사용하지 않습니다. REST 및 네이티브 WebSocket JSON 방식 대신 `socket.io-client`를 사용합니다. 공개 접속 주소에 비밀 값을 넣지 마세요. 현재 게임 서버는 `http://localhost:3000` origin을 허용합니다.

## 실제 계약

```ts
interface GameRoom {
  id: string;
  roomCode: string; // 영문 대문자·숫자 6자리
  name: string;
  hostId: string;
  maxPlayer: number;
  players: string[];
  status: 'watting' | 'playing';
  readyPlayerIds: string[];
  game: DrawingGame | null; // 전체 타입은 features/perabel/types.ts 참고
}
```

방 입장·라우팅·재접속·실시간 갱신은 `roomCode`를 기준으로 처리합니다. `id`는 서버 응답에 남아 있는 내부 식별자입니다.

서버의 `watting` 철자와 `maxPlayer` 필드를 그대로 처리합니다. 생성 요청에만 복수형 `maxPlayers`를 사용합니다. `players`와 `hostId`는 현재 로그인 ID가 아닌 Socket.IO 소켓 ID입니다.

| 방향 | 이벤트 | 입력 / 응답 |
| --- | --- | --- |
| 클라이언트 → 서버 | `room:create` | `{ name, maxPlayers }` → ack `{ success: true, room }` |
| 클라이언트 → 서버 | `room:list` | 입력 없음 → ack `GameRoom[]` |
| 클라이언트 → 서버 | `room:join` | `{ roomCode }` → ack `{ success: true, room }` |
| 클라이언트 → 서버 | `room:leave` | 입력 없음 → ack `{ success: true }` |
| 서버 → 전체 연결 | `room:list` | `GameRoom[]` |
| 서버 → 각 참가자 | `room:update` | 개인별 `GameRoom` (진행 중 제시어는 출제자에게만 공개) |
| 클라이언트 → 서버 | `room:ready` | `{ ready: boolean }` → ack `{ success: true }` |
| 클라이언트 → 서버 | `game:start` | 입력 없음, 방장만 → ack `{ success: true }` |
| 클라이언트 → 서버 | `game:draw` | `{ turnId, canvasVersion, stroke: { x1, y1, x2, y2, color, width } }` → ack `{ success: true }` |
| 서버 → 해당 방 | `game:stroke` | `{ roomCode, turnId, canvasVersion, stroke }` |
| 클라이언트 → 서버 | `game:clear` | `{ turnId }`, 출제자만 → ack `{ success: true }` |
| 클라이언트 → 서버 | `game:guess` | `{ turnId, text }` → ack `{ success: true }` |
| 클라이언트 → 서버 | `game:reset` | 입력 없음, 종료 후 방장만 → ack `{ success: true }` |

실패 응답은 `{ success: false, message: string }`입니다. 요청은 10초까지 ack를 기다리고, 생성·입장·퇴장 중 중복 조작을 막습니다. 변경 요청을 자동 재전송하지 않습니다. 응답 지연 시 요청이 서버에서 처리되었을 가능성이 있으므로 목록으로 결과를 먼저 확인해야 합니다.

## 프런트엔드 구성

- `types.ts`: 서버 데이터 타입·런타임 검증·생성 입력 검증.
- `room-socket.ts`: Socket.IO 클라이언트, 목록·참여 상태 저장소, ack 처리, 브로드캐스트, 연결 관리.
- `room-provider.tsx`: React 구독 및 소켓 생명주기, 직접 URL 접근 시 입장.
- `perabel-lobby.tsx`: 로비와 방 카드.
- `create-room-form.tsx`: 키보드 포커스를 관리하는 네이티브 dialog, 생성 폼·오류.
- `perabel-room.tsx`: 참가자·방장·퇴장·준비·게임 시작.
- `drawing-board.tsx`: 서버 그림을 증분 렌더링하고, 전송 대기 중인 선은 별도 레이어에 즉시 표시합니다. 서버 거절 시 미리보기를 제거합니다.
- `drawing-game.tsx`: 마우스/터치 Canvas 그림판, 색상·굵기·지우개, 정답 기록, 타이머·점수.

그림 좌표는 1000×650 기준으로 정규화합니다. 서버가 출제자 권한·턴 ID·캔버스 버전·좌표 범위를 검사하며, 전체 지우기나 턴 변경 후 도착한 이전 그림 데이터는 무시합니다. 방 목록에는 그림과 제시어를 보내지 않습니다. 정답을 맞힌 메시지는 정답 문구로 대체하여 다른 참가자에게 답을 노출하지 않습니다.

`/perabel/layout.tsx`에서 단일 Provider를 공유합니다. 생성한 방에 서버가 이미 입장시키므로, 생성 후 대기방으로 이동할 때 중복 `room:join`을 보내지 않습니다. 개발 모드의 Strict Mode effect 재실행에서도 소켓을 중복 연결하지 않습니다. 연결 실패는 최대 5회 자동 재연결하고, 직접 입장한 경로는 다시 입장 시도할 수 있습니다.

## 연결 종료와 제한

출제자가 나가면 정답 공개 후 남아 있는 다음 참가자의 차례로 넘어갑니다. 두 명 미만이 되면 게임을 종료하며, 방장이 나가면 남은 첫 참가자가 방장을 맡습니다. 마지막 참가자가 나가면 방과 타이머를 정리합니다.

로그인 계정과 게임 서버 인증은 아직 연결되지 않았습니다. 참가자 식별자는 소켓 ID이며, 새로고침·재연결은 새 참가자로 처리됩니다. 대기방은 재입장을 시도하지만 진행 중인 게임에는 재입장할 수 없습니다. 방·점수·그림은 서버 메모리에만 저장되며 재시작하면 초기화됩니다. 현재 제시어는 서버의 기본 단어 목록을 사용합니다.

## 검증

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

실행 중인 개발용 게임 서버에 대한 통합 검증:

```bash
npm run test:perabel:live
```

통합 검증은 두 소켓으로 임시 방 생성 → 목록 수신 → 참가 → 인원 갱신 → 퇴장 → 빈방 삭제 → 다시 방 생성을 확인합니다. 테스트에서 만든 방만 퇴장으로 정리합니다.
