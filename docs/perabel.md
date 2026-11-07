# Perabel 7홀덤 서버 연동

최대 7명이 개인 카드 2장과 공용 카드 5장으로 승부하는 홀덤입니다. 게임 식별자는 `poker`, 방 상태의 대기 값은 기존 계약의 `watting`을 사용합니다.

## 화면과 인증

- `/`: 방 찾기와 생성. 방 이름 1~20자, 총 정원 2~16명, 참가자는 최대 7명이고 나머지는 관전합니다.
- `/rooms/[roomCode]`: 홀덤 규칙, 참가자·관전자, 방장 관리, 채팅과 시작 버튼.
- `/rooms/[roomCode]/game`: 개인 카드, 공용 카드, 팟, 베팅과 결과. 서버가 `playing`이면 자동 이동합니다.
- 방 코드는 대문자·숫자 6자리입니다. 이전 `/perabel/...` 경로는 현재 경로로 이동합니다.
- Google 로그인은 인증 backend가 담당합니다. 프런트엔드는 HttpOnly 세션으로 `/api/auth/token`에서 access token을 받고 `auth: { token }`으로 Socket.IO에 연결합니다.
- 로컬 기본 주소는 `http://localhost:3002`, 운영 기본 주소는 `https://game.perabel.xyz`입니다. `NEXT_PUBLIC_PERABEL_SERVER_URL`로 지정하며 변경 후 다시 빌드합니다.

## 규칙

2명 이상이면 방장이 준비 없이 시작할 수 있습니다. 각자 1,000 G로 시작하며 최대 10라운드를 진행합니다. 라운드마다 앤티 10 G를 낸 뒤 개인 카드 2장을 받습니다.

1. 프리플롭: 공용 카드 없이 첫 베팅.
2. 플롭: 공용 카드 3장 공개 후 베팅.
3. 턴: 공용 카드 1장 추가 후 베팅.
4. 리버: 공용 카드 1장 추가 후 최종 베팅.
5. 쇼다운: 개인 2장 + 공용 5장 중 가장 높은 5장으로 승부. 개인 카드를 쓰지 않아도 됩니다.

프리플롭·플롭의 레이즈 단위는 20 G, 턴·리버는 40 G이고 단계당 레이즈는 최대 4회입니다. 블라인드 대신 앤티를 사용하는 고정 한도 규칙입니다. 골드가 부족한 콜은 올인으로 처리하며 사이드 팟과 무승부 분배를 지원합니다. 더 베팅할 상대가 없으면 공용 카드를 자동으로 끝까지 공개합니다. 차례 제한은 30초이고 만료 시 폴드합니다. 한 명만 남으면 즉시 팟을 지급하며, 라운드 정산 후 6초 뒤 다음 라운드를 시작합니다.

## Socket.IO 계약

| 이벤트 | 입력 / 응답 |
| --- | --- |
| `room:create` | `{ name, maxPlayers }` → `{ success: true, room }` |
| `room:list` | 입력 없음 → `GameRoom[]`; 로비 구독자에게 변경 시 방송 |
| `room:join` | `{ roomCode }` → `{ success: true, room }` |
| `room:leave` | 입력 없음 → `{ success: true }` |
| `room:settings` | `{ settings: { name, maxPlayers } }`, 대기방 방장만 |
| `room:role` | `{ role: 'player' \| 'spectator', playerId? }` |
| `room:host`, `room:kick` | `{ playerId }`, 방장만 |
| `room:chat` | `{ text }`, 대기방에서 200자 이내 |
| `game:start` | 방장만 시작 |
| `poker:action` | `{ id, action: 'fold' \| 'call' \| 'raise' }` |
| `game:stop` | 진행 중 방장이 대기방으로 복귀 |
| `game:reset` | 최종 종료 후 방장이 대기방으로 복귀 |
| `room:update` | 각 수신자에 맞춘 `GameRoom` |

게임 상태 변경 ack는 `{ success: true }` 또는 `{ success: false, message }`입니다. 화면 상태는 ack로 추정하지 않고 서버 `room:update`를 따릅니다. 요청은 10초까지 기다리며 중복 조작을 막고 자동 재전송하지 않습니다.

`GameRoom.poker`는 대기방·로비 요약에서는 `null`이며 진행 중에는 다음을 포함합니다.

- `id`: 현재 라운드 ID. 모든 베팅에 첨부합니다.
- `players`, `gold`, `hands`: 참가자, 보유 골드, 개인 카드 2장. 상대 패는 진행 중 `[null, null]`입니다.
- `community`: 공개된 공용 카드만 0/3/4/5장.
- `street`: 프리플롭 0, 플롭 1, 턴 2, 리버 3.
- `phase`: `betting`, `reveal`, `finished`.
- `turnId`, `endsAt`: 차례 소켓 ID와 서버 종료 시각.
- `bets`, `contributed`, `currentBet`, `raises`: 현재 단계 베팅, 누적 기여, 맞춰야 할 금액, 레이즈 횟수.
- `folded`, `winners`, `result`: 폴드한 참가자, 팟별 승자 또는 최종 승자, 결과.

카드는 0~51이며 문양 순서는 클로버·다이아몬드·하트·스페이드, 숫자는 2~A입니다. 쇼다운에서는 폴드하지 않은 참가자의 패만 공개합니다. 덱과 내부 대기 큐는 어떤 수신자에게도 보내지 않습니다. 전체 타입과 검증은 `features/perabel/shared/types.ts`를 참고하세요.

## 연결과 검증

단일 `GameProvider`를 유지해 페이지 이동과 React Strict Mode의 재실행 때 중복 접속을 막습니다. 연결 변경 후 늦은 ack는 무시합니다. 재접속은 새 소켓 ID로 재입장하며, 이미 게임이 진행 중이면 관전합니다. 방·골드·카드는 단일 서버 메모리에 저장되며 재시작 시 초기화됩니다. 마지막 사람이 나가면 방과 타이머를 정리합니다.

프런트엔드와 게임 서버를 함께 배포해야 공용 카드와 두 장의 개인 카드 계약이 맞습니다.

```bash
# frontend
npm test
npm run lint
npm run build
# game-server
npm test
npm run test:e2e
npm run lint
npm run build
```
