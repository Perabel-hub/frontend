# Perabel 게임 서버 연동

게임 서버의 실제 Socket.IO 게이트웨이에 맞춰 연결합니다. 기본 주소는 `http://localhost:4000`입니다.

## 화면 흐름

- `/perabel`: 실시간 방 목록, 검색, 참가 가능 필터, 새로고침, 방 생성.
- 방 생성: 방 이름(공백 제외 1~50자)과 최대 인원(2~16명, 기본 4명)을 입력 → 서버의 성공 ack 확인 → 생성한 방으로 이동.
- `/perabel/rooms/[roomId]`: 참가자 목록·방장·본인 표시, 실시간 입장/퇴장 반영, 방 나가기.
- `/perabel/rooms/[roomId]/game`: 게임 화면의 뼈대. 서버의 상태가 `playing`일 때 이동.
- 브라우저 뒤로가기로 로비에 돌아와도 참여 중인 방은 유지합니다. 로비 배너에서 대기방 복귀 또는 명시적 퇴장이 가능합니다.

현재 서버는 레디·게임 시작 이벤트를 제공하지 않으므로 해당 버튼을 비활성화하고 연동 예정으로 표시합니다. 준비 상태나 닉네임을 임의로 만들어서 표시하지 않습니다.

## 서버 주소

로컬에서는 별도 환경변수 없이 연결됩니다. 서버를 바꿀 때 `.env.local`과 배포 빌드 환경에 아래 값을 지정합니다.

```env
NEXT_PUBLIC_PERABEL_SERVER_URL=http://localhost:4000
```

변경 후 개발 서버 재시작 또는 배포 재빌드가 필요합니다. 과거 제안 규격의 `NEXT_PUBLIC_PERABEL_API_URL`, `NEXT_PUBLIC_PERABEL_WS_URL`은 사용하지 않습니다. REST 및 네이티브 WebSocket JSON 방식 대신 `socket.io-client`를 사용합니다. 공개 접속 주소에 비밀 값을 넣지 마세요. 현재 게임 서버는 `http://localhost:3000` origin을 허용합니다.

## 실제 계약

```ts
interface GameRoom {
  id: string;
  name: string;
  hostId: string;
  maxPlayer: number;
  players: string[];
  status: 'watting' | 'playing';
}
```

서버의 `watting` 철자와 `maxPlayer` 필드를 그대로 처리합니다. 생성 요청에만 복수형 `maxPlayers`를 사용합니다. `players`와 `hostId`는 현재 로그인 ID가 아닌 Socket.IO 소켓 ID입니다.

| 방향 | 이벤트 | 입력 / 응답 |
| --- | --- | --- |
| 클라이언트 → 서버 | `room:create` | `{ name, maxPlayers }` → ack `{ success: true, room }` |
| 클라이언트 → 서버 | `room:list` | 입력 없음 → ack `GameRoom[]` |
| 클라이언트 → 서버 | `room:join` | `{ roomId }` → ack `{ success: true, room }` |
| 클라이언트 → 서버 | `room:leave` | 입력 없음 → ack `{ success: true }` |
| 서버 → 전체 연결 | `room:list` | `GameRoom[]` |
| 서버 → 해당 방 | `room:update` | `GameRoom` |

실패 응답은 `{ success: false, message: string }`입니다. 요청은 10초까지 ack를 기다리고, 생성·입장·퇴장 중 중복 조작을 막습니다. 변경 요청을 자동 재전송하지 않습니다. 응답 지연 시 요청이 서버에서 처리되었을 가능성이 있으므로 목록으로 결과를 먼저 확인해야 합니다.

## 프런트엔드 구성

- `types.ts`: 서버 데이터 타입·런타임 검증·생성 입력 검증.
- `room-socket.ts`: Socket.IO 클라이언트, 목록·참여 상태 저장소, ack 처리, 브로드캐스트, 연결 관리.
- `room-provider.tsx`: React 구독 및 소켓 생명주기, 직접 URL 접근 시 입장.
- `perabel-lobby.tsx`: 로비와 방 카드.
- `create-room-form.tsx`: 키보드 포커스를 관리하는 네이티브 dialog, 생성 폼·오류.
- `perabel-room.tsx`: 참가자·방장·퇴장·향후 게임 화면.

`/perabel/layout.tsx`에서 단일 Provider를 공유합니다. 생성한 방에 서버가 이미 입장시키므로, 생성 후 대기방으로 이동할 때 중복 `room:join`을 보내지 않습니다. 개발 모드의 Strict Mode effect 재실행에서도 소켓을 중복 연결하지 않습니다. 연결 실패는 최대 5회 자동 재연결하고, 직접 입장한 경로는 다시 입장 시도할 수 있습니다.

## 확인된 서버 측 후속 작업

현재 서버 소스는 읽기만 했으며 수정하지 않았습니다.

1. `room:leave` 처리 후 `client.data.roomId`를 비워야 합니다. 현재 프런트엔드는 퇴장 성공 후 연결을 새로 맺어 같은 브라우저에서 다음 방 생성·입장이 가능하도록 처리합니다.
2. `handleDisconnect`가 비어 있어 갑자기 닫힌 연결의 참가자가 남을 수 있습니다. 명시적 방 나가기와 페이지 이탈 시 best-effort 퇴장 이벤트를 전송하지만, 브라우저 강제 종료·새로고침·네트워크 단절에서 전달을 보장하지 못합니다. 서버에서 disconnect 시 방 정리·방장 위임을 수행해야 합니다. 재연결은 새 소켓 ID이므로 기존 참가자를 복원하는 인증 세션/재접속 계약도 별도로 필요합니다.
3. 레디·게임 시작 이벤트와 준비 상태 필드가 추가되어야 초기 목표의 전체 게임 시작 흐름이 동작합니다.
4. 기존 프런트엔드 로그인과 게임 서버 인증은 아직 연결되지 않았습니다.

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

통합 검증은 두 소켓으로 임시 방 생성 → 목록 수신 → 참가 → 인원 갱신 → 퇴장 → 빈방 삭제 → 다시 방 생성을 확인합니다. 테스트에서 만든 방만 퇴장으로 정리합니다. 테스트 실패나 서버 강제 종료로 정리가 실패하면 서버의 disconnect 정리가 없는 상태에서 잔여 참가자가 생길 수 있습니다.

