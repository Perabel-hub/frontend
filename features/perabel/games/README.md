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

- 모든 게임은 오른쪽 위 메뉴 버튼 하나(`shared/match-tools.tsx`, PC와 폰이 같은 아이콘)에 관전자, 무르기·무승부·기권과 대기실 복귀를 담는다. 내용은 `shared/match-menu.tsx`가 배치하고, `data-closes` 안의 버튼을 누르면 메뉴가 닫힌다. 설정 변경은 대기실에서만 제공한다.

- 착수, 카드 내기처럼 차례에 누르는 버튼은 `shared/bottom-bar.tsx`로 감싼다. 2D와 3D 모두 화면 맨 아래에 고정되고, 누운 폰에서는 오른쪽 아래에 놓인다.
- 서버나 상대의 연결이 끊기면 모든 게임이 `shared/reconnect-dialog.tsx` 팝업을 띄운다.
- `board/board-match.tsx`는 체스·장기·바둑·오셀로의 좌표, 입력 칸, 마지막 착수와 결과 화면을 구성한다. 각 게임은 판에 그릴 요소와 전용 버튼, 안내, 팝업을 전달한다.
- `board/use-board-match.ts`에서 참가 권한과 연결 상태를 확인하고 현재 대국 ID와 수순으로 요청을 보낸다. 이동할 수 있는 칸은 서버의 `legalMoves`를 사용한다.
- 체스·장기는 `board/use-piece-moves.ts`에서 기물을 선택하고 두 번째 참가자의 시점을 뒤집는다. 바둑·오셀로는 `stoneMoves`로 착수할 칸을 선택한다.
- `board/piece-scene.tsx`는 장기·오셀로 기물을 그린다. 체스는 판과 승격 창에서 동일한 SVG 기물을 사용한다.
- 3D 보기는 `shared/use-view-3d.ts`의 개인 설정 하나로 모든 3D 게임에 적용된다. 공통 부분은 `table/`, 다섯 보드게임의 판과 기물은 `board/scene/`에 있다.

## 3D 테이블 (`table/`)

보드·카드·주사위·타일 게임이 함께 쓴다. `table/`은 특정 게임의 코드를 가져오지 않는다(`tests/table-stage.test.mjs`에서 확인).

| 파일 | 담당 기능 |
| --- | --- |
| `table-view.tsx`, `table.css` | 게임판 자리, 2D와 3D 전환, 배경에 맞춘 화면 색 |
| `table-3d.tsx` | 캔버스, 소리, 화면 읽기 프로그램 안내 |
| `places.ts`, `places.css` | 배경 목록과 배경별 화면 색 |
| `stage/stage.ts` | 조명, 배경, 그리기 반복. 게임이 지킬 `TableScene`과 게임에 주는 `Stage` |
| `stage/view.ts`, `stage/input.ts` | 카메라와 화면 맞춤, 터치·마우스·키보드 입력 |
| `stage/motion.ts` | 이동, 포물선, 뒤집기, 구르기 |
| `stage/models.ts`, `stage/marks.ts` | 같은 물건 여러 개, 반투명 복사본, 테이블 위 표시 |
| `stage/shapes.ts`, `stage/textures.ts` | 기본 모양과 재질, 캔버스로 그리는 그림 |
| `graphics.ts` | 그래픽 설정(낮음·보통·높음)과 단계별로 켜는 효과 |
| `stage/effects/noise.ts`, `materials.ts`, `surfaces.ts` | 절차적 노이즈로 구운 재질 그림(노멀·거칠기·색), 부드러운 그림자, 피하 산란 |
| `stage/effects/sky.ts`, `mirrors.ts`, `particles.ts` | HDR 하늘, 평면 반사, 먼지·꽃잎·불티·김 |
| `stage/effects/post.ts`, `movers.ts` | 빛줄기, 모션 블러, 필름 곡선과 색 보정 |
| `stage/places/`, `stage/surroundings.ts` | 카페·선술집·한옥·서재와 물건이 없는 테이블 장면, 흐린 배경 |

새 게임을 3D로 만드는 순서는 다음과 같다. `board/`의 같은 이름 파일이 예시다.

1. `build(stage)` 함수에서 물건을 만들고 `TableScene`을 돌려준다. 서버에서 받은 상태는 `update(state)`로 들어오며, 고를 수 있는 자리(칸, 카드, 주사위)에는 게임이 번호를 붙인다. `pick`은 가리킨 번호를, `walk`는 방향키로 옮겨 갈 번호를 돌려준다. 새 재질은 `stage.own`에 넘긴다.
2. `<Table3D build state …>`를 감싼 컴포넌트를 만들고 `next/dynamic`으로 불러온다(`board-3d.tsx`, `lazy-board-3d.tsx`). `build`는 `useCallback`으로 유지한다. three.js는 3D를 켤 때만 내려받아야 한다.
3. 2D 화면을 `<TableView across down Table scene>`으로 감싼다. `across`와 `down`은 `frame`의 가로·세로와 비율이 같아야 한다. 3D는 바로 위에서 2D와 겹쳐 본 모습에서 시작해 기울어진다.

1 단위는 약 4.5cm이고 놀이 면은 y = 0이다. 배경의 컵과 책을 피하려면 게임을 가운데 가로 12, 세로 11 단위 안에 놓는다. 3D에서 캔버스가 클릭을 받으려면 게임 화면이 `.gm-game` 안에 있어야 한다. 배경을 추가하려면 `places.ts`, `places.css`, `stage/places/`와 `view-3d-menu.tsx`의 아이콘을 함께 추가한다. 방 화면의 새 색은 고정값 대신 `--surface`, `--text`, `--action` 같은 변수를 써야 배경에 맞게 바뀐다.

### 그래픽 효과

| 단계 | 켜지는 효과 |
| --- | --- |
| 낮음 | 기본 조명과 그림자만 사용한다. 화면이 좁거나 터치로 쓰는 기기의 기본값이다. |
| 보통 | 구운 재질 그림, HDR 하늘, 파티클, 색 보정을 더한다. |
| 높음 | 거리에 따라 번지는 그림자, 평면 반사, 피하 산란, 빛줄기, 모션 블러까지 모두 켠다. PC의 기본값이다. |

새 물건의 재질은 `madeOf(material, "wood", { … })`로 종류만 적는다. 단계에 맞는 효과는 `surfaces.ts`가 붙인다. `mirror`는 위를 보는 평평한 면에만, `scatter`는 조개·상아처럼 빛이 스며드는 재질에만 쓴다. `toneMapped: false`인 표시는 색 보정 단계에서도 원래 색에 가깝게 보이며 반사에는 나오지 않는다. 화면이 멈춰 있을 때는 마지막 그림 위에 파티클만 다시 그리고, 움직임이 계속 느리면 해상도를 스스로 낮춘다. 움직임 줄이기를 켠 기기에서는 모션 블러를 끄고 파티클을 멈춘다. three.js를 올린 뒤에는 `tests/table-stage.test.mjs`로 셰이더를 고치는 자리가 그대로인지 확인한다.

게임 전용 스타일은 각 게임 폴더에 둔다. 여러 게임의 동작을 수정할 때는 `npm test`와 `npm run test:gomoku:browser`로 입력, 재접속, 종료 및 모바일 화면을 확인한다.

### 책상 위의 게임 화면 (`table/desk.ts`)

모든 게임은 3D에서 방 제목(칠판), 플레이어(안내판), 누구 차례이고 얼마나 남았는지(고리 타이머), 플레이 시간(전자시계)을 HTML 패널 대신 책상 위의 물건으로 보여 준다. 상태와 남은 시간은 안내판의 이름 칸에 넣지 않는다. 보드게임은 진행 수를 세는 넘김판과 마지막 착수를 적은 수첩을 놓고, 카드·주사위·타일 게임은 넘김판 없이(`counter: null`) 수첩에 라운드 같은 게임 정보를 적는다.

- 게임 화면은 `createDesk()`로 만든 `desk`에 `put`으로 내용을 쓰고 `TableView`의 3D 장면에 넘긴다(`gomoku-desk.tsx`, `go-match-overview.tsx`, `table-players.tsx`). 시계가 매초 바뀌어도 판은 다시 그리지 않는다.
- 대기방에서 게임이 시작되면 `room/room-entrance.tsx`의 문이 닫히고, `GameConnection`이 그 뒤에서 게임 주소로 옮긴다. `TableView`가 준비를 알리면 문이 열리고 카메라가 자리로 온다. 새로고침이나 재접속, 동작 줄이기 설정에서는 연출이 없다.
- 자리는 `stage/desk-places.ts`가 정한다. 넓은 화면은 게임의 오른쪽에 타이머, 안내판, 넘김판과 수첩, 왼쪽에 칠판과 시계를 놓고, 세로 폰은 모두 뒤쪽에 놓는다. 돌통이나 잡은 기물처럼 게임이 판 앞뒤에 놓는 것은 `TableScene.aside`로 알려 자리를 비운다. 물건의 모양은 `desk-objects.ts`, 그림은 `desk-paint.ts`에 있다.
- 시점은 거의 위에서 내려다보며(수직에서 10도, `view.ts`의 `TILT`) 시작한다. 체스는 기물을 알아보도록 `frame.tilt`로 더 눕힌다. 처음부터 3D로 열리면 첫 그림이 완성될 때까지 `table-loading.tsx`가 화면을 덮는다.
- 3D에서 원래 패널은 자리를 지킨 채 흐려진다. 키보드로 들어가면 다시 보인다.
- `shared/view-3d-menu.tsx`는 둥근 3D 버튼과 설정 팝업이다. `room/side-chat.tsx`는 오른쪽에 붙는 반투명 채팅창이며 2D에서도 같다. 스페이스바는 입력 중이 아닐 때 화면을 원위치로 돌린다.
- 플레이어가 아직 고르지 않았으면 모든 게임이 3D로 시작한다(`shared/use-view-3d.ts`).
