# 인게임 구조

방 화면(`room/perabel-room.tsx`)은 현재 게임의 화면만 동적으로 불러온다. 게임별 진입점은 각 폴더의 `<게임명>-game.tsx`다.

| 폴더 | 담당 기능 |
| --- | --- |
| chess | 체스 기물, 폰 승격 |
| janggi | 장기 기물, 궁성, 마·상 포진 선택(60초)과 대기 |
| go | 화점, 터치 착수, 패스, 사석 선택과 계가 |
| othello | 오셀로 판과 돌 개수 |
| gomoku | 오목판, 제한 시간, 무르기 |

## 공통 코드

- 다섯 게임은 `shared/match-menu.tsx`에서 관전자, 대국 조작과 대기실 복귀를 배치한다. 설정 변경은 대기실에서만 제공한다.

- `board/board-match.tsx`는 체스·장기·바둑·오셀로의 좌표, 입력 칸, 마지막 착수와 결과 화면을 구성한다. 각 게임은 판에 그릴 요소와 전용 버튼, 안내, 팝업을 전달한다.
- `board/use-board-match.ts`에서 참가 권한과 연결 상태를 확인하고 현재 대국 ID와 수순으로 요청을 보낸다. 이동할 수 있는 칸은 서버의 `legalMoves`를 사용한다.
- 체스·장기는 `board/use-piece-moves.ts`에서 기물을 선택하고 두 번째 참가자의 시점을 뒤집는다. 바둑·오셀로는 `stoneMoves`로 착수할 칸을 선택한다.
- `board/piece-scene.tsx`는 장기·오셀로 기물을 그린다. 체스는 판과 승격 창에서 동일한 SVG 기물을 사용한다.
- 3D 보기는 `shared/use-view-3d.ts`의 개인 설정 하나로 다섯 게임에 적용된다. `board/board-3d.tsx`는 2D 판과 같은 자리(`.board-slot`)를 차지하고, `board/scene/`이 그 자리에 판을 맞춘 테이블을 화면 전체에 그린다. three.js는 3D를 켤 때만 내려받는다.

게임 전용 스타일은 각 게임 폴더에 둔다. 여러 게임의 동작을 수정할 때는 `npm test`와 `npm run test:gomoku:browser`로 입력, 재접속, 종료 및 모바일 화면을 확인한다.
