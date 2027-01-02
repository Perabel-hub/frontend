# 인게임 구조

방 화면(`room/perabel-room.tsx`)은 현재 게임의 화면만 동적으로 불러온다. 게임별 진입점은 각 폴더의 `<게임명>-game.tsx`다.

| 폴더 | 담당 기능 |
| --- | --- |
| chess | 전용 체스판과 기물, 이동·포획·체크·종료 연출, 소리와 음악, 폰 승격 |
| janggi | 전용 장기판과 기물, 이동·포획·장군·종료 연출, 소리와 음악, 마·상 포진 선택(60초)과 대기 |
| go | 화점, 터치 착수, 패스, 사석 선택과 계가 |
| othello | 리버스 판과 돌 개수 |
| gomoku | 오목판, 제한 시간, 무르기 |

## 공통 코드

- 모든 게임은 오른쪽 위 메뉴 버튼 하나(`shared/match-tools.tsx`, PC와 폰이 같은 아이콘)에 위부터 관전자, 테마(`shared/place-setting.tsx`), 게임 방법과 설정, 무르기·무승부·기권과 대기실 복귀를 담는다. 게임마다 다른 버튼은 `shared/match-menu.tsx`가 배치하고, `data-closes` 안의 버튼을 누르면 메뉴가 닫힌다. 설정 변경은 대기실에서만 제공한다.

- 착수, 카드 내기처럼 차례에 누르는 버튼은 `shared/bottom-bar.tsx`로 감싼다. 화면 맨 아래에 고정되고, 누운 폰에서는 오른쪽 아래에 놓인다.
- 서버나 상대의 연결이 끊기면 모든 게임이 `shared/reconnect-dialog.tsx` 팝업을 띄운다.
- `board/board-match.tsx`는 체스·장기·바둑·리버스의 좌표, 3D 판에 넘길 상태와 결과 화면을 구성한다. 각 게임은 기물 이름과 전용 버튼, 안내, 팝업을 전달한다.
- `board/use-board-match.ts`에서 참가 권한과 연결 상태를 확인하고 현재 대국 ID와 수순으로 요청을 보낸다. 이동할 수 있는 칸은 서버의 `legalMoves`를 사용한다.
- 체스·장기는 `board/use-piece-moves.ts`에서 기물을 선택하고 두 번째 참가자의 시점을 뒤집는다. 바둑·리버스는 `stoneMoves`로 착수할 칸을 선택한다.
- 체스는 `board/scene/` 대신 자기 장면(`chess/scene/`)을 쓴다. SVG 기물(`chess/chess-piece.tsx`)은 게임 방법에만 남아 있다.
- 장기도 자기 장면(`janggi/scene/`)을 쓴다. 상태 비교는 `janggi-state.ts`, 연출 시간은 `janggi-config.ts`, 재생은 `scene/janggi-shows.ts`, 소리는 `janggi/sound/`가 맡는다. 연출은 서버 상태가 바뀐 뒤에만 나오고 다음 수를 막지 않는다.
- 쿼리도도 자기 장면(`quoridor/scene/`)을 쓰며 `table-match.tsx`에 `table`로 넘긴다. 판과 거치대의 자리는 `scene/quoridor-layout.ts`, 상태 비교와 이동·점프·우회 구분은 `quoridor-state.ts`, 모든 연출 시간은 `quoridor-config.ts`, 움직임은 `scene/quoridor-motion.ts`, 재생은 `scene/quoridor-shows.ts`, 소리는 `quoridor/sound/`가 맡는다. 놓은 벽은 놓은 사람의 거치대 칸에서 출발한다. 연출은 서버 상태가 바뀐 뒤에만 나오고, 연결이 끊겼다 돌아오거나 여러 수가 한꺼번에 오면 다시 재생하지 않는다.
- 모든 게임은 3D로만 그린다. 배경, 그래픽 단계와 밝기는 `shared/use-view-3d.ts`의 개인 설정 하나로 모든 게임에 적용된다. 공통 부분은 `table/`, 다섯 보드게임의 판과 기물은 `board/scene/`에 있다.

## 관리자 연출 보기

관리자는 대국 중 메뉴의 `연출 보기 (관리자)`에서 그 게임의 연출을 골라 자기 화면에서만 재생한다. 페트리스는 첫 메뉴에 있다. 재생하는 동안 진짜 대국 화면은 `effects/effects-stage.tsx`가 대신하며, 게임은 서버에 아무것도 보내지 않는 클라이언트를 받는다.

- 연출 하나는 서버가 차례로 보낼 상태의 목록(`effects/effect.ts`의 `Effect`)이다. 애니메이션과 소리는 게임 화면이 평소처럼 스스로 고르므로, 연출을 고쳐도 목록은 그대로 둔다.
- 새 연출은 `<게임명>/<게임명>-effects.ts`의 `effects`에 추가한다. 스컬킹의 등장과 대결은 `trick(...)` 한 줄이면 된다. 페트리스의 목록은 `solo/blocks/block-effects.ts`에 있다.
- 새 게임은 `effects/effects.ts`에 목록을 등록한다.

## 리치 마작의 연출 (`mahjong/effects/`)

연출은 서버 상태가 바뀐 뒤에만 나오고 게임을 기다리게 하지 않는다. 규칙과 점수는 계산하지 않는다.

| 위치 | 담당 기능 |
| --- | --- |
| `table/events.ts` | 이전 상태와 지금 상태를 비교해 무엇이 일어났는지 알려 준다(`changes`). 가깡은 창깡이 끝나 도라가 뒤집힌 뒤에만 알린다. |
| `table/theatre.ts`, `calls.ts`, `riichi.ts`, `wins.ts`, `round.ts` | 테이블 위의 연출. 공용 무대(`table-game/theatre.ts`) 안에서 그린다. |
| `engine/cinema.ts`, `cinema-view.tsx` | 화료 결과를 그리는 큰 화면. 첫 결과 때 만들고, 역만은 부름 연출 동안 미리 준비한다. |
| `engine/`의 나머지 | 입자(`sparks`), 붓글씨(`brush`), 입체 패(`tiles`), 용·봉황 같은 모델(`beasts`), 측정(`meter`) |
| `table/hand-work.ts` | 손이 패를 들고, 나르고, 내려놓는 움직임(`carry`)과 천의 먼지(`lint`) |
| `../timeline.ts` | 모든 연출의 길이(`TIMES`)와 패가 닿는 순간(`BEATS`). 화면과 소리가 함께 쓴다. |
| `../cinematic/scenes/` | 역만별 3D 장면. 새 역만은 `index.ts`의 `FILMS`와 `cinematic/audio/films.ts`에 같은 이름으로 추가한다. 여러 역만은 `composite.ts`가 한 장면으로 묶는다. |
| `../cinematic/blender/` | 모델을 만드는 Blender 스크립트. 결과는 `public/mahjong/*.bin`이다. |
| `../table/` | 테이블 위의 물건. 3D 패와 리치봉(`tile-forge`), 나무 테두리·중앙 장치·주사위·패산(`furniture`), 공개된 남은 장수로만 정하는 패산의 자리(`wall`) |
| `../cinematic/film-bench.tsx` | 관리자의 연출 보기 안에 있는 역만 장면 도구. 시간 이동, 화면 비율, 입자만 보기, 카메라 돌리기, 화질 비교. 게임에서는 불러오지 않는다. |
| `../sound/` | 소리 계산(`tape`, `recipes`), 믹서와 음량 버스(`mixer`), 일반 소리 악보(`score`), 배경음악(`music`) |
| `wins/` | 역별·등급별 연출. 새 역은 `SHOWS`에 추가한다. |

- 공용 무대가 `forge`를 돌려주면 그 게임의 물건만 새로 만든 모양으로 바뀐다. 지금은 마작만 쓴다.
- 주사위와 패산이 갈라진 자리는 국의 번호로 정한 장식이다. 서버의 패 순서와 관계가 없고 아무것도 알려 주지 않는다.
- 내 손패의 텐파이와 후리텐만 보여 준다. 상대의 대기나 위험패를 추측해서 그리지 않는다.
- 소리는 게임 안에서 계산해 만든다. 음원 파일은 없다. 모든 녹음의 크기가 같으므로 악보의 dB가 곧 들리는 크기다.
- 큰 화면에서 손패와 버튼이 시작하는 높이는 `cine.floor`다. 세로 화면의 글자는 그 위에 놓는다.
- 입자는 `cine.much(n)`이나 `kit.much(n)`으로 뿌려야 그래픽 단계에 맞게 줄어든다.

## 체스 (`chess/`)

서버가 확정한 수만 연출한다. 연출은 다음 수를 막거나 시간을 쓰지 않으며, 규칙은 계산하지 않는다.

| 위치 | 담당 기능 |
| --- | --- |
| `chess-config.ts` | 시간, 높이, 입자 수. 두 상태를 비교해 무슨 수였는지 읽고(`readDeed`) 판과 결과 창이 함께 따르는 시간표(`planOf`)를 만든다. |
| `scene/chess-shapes.ts`, `chess-men.ts`, `chess-wood.ts` | 기물 모양과 재질, 체스판. 조각은 `tools/chess-pieces/build.mjs`가 만든다. |
| `scene/chess-scene.ts`, `chess-shows.ts`, `chess-signs.ts`, `chess-fx.ts` | 상태를 받아 그리는 장면, 수마다의 연출, 칸 표시, 입자 |
| `sound/`, `use-chess-show.ts` | 효과음과 음악, 체크 표시·결과 대기·초읽기 |
| `chess-settings.ts`, `chess-settings-panel.tsx` | 체스만의 설정. 기기에 저장된다. |

- 끌어서 옮기기는 `TableScene.carry`로 켠다. 다른 게임은 이것이 없으므로 끌면 화면이 돈다.
- 소리를 고치면 `node tools/chess-sounds/build.mjs <ffmpeg>`로 `pieces.mp3`와 `chess-pieces-map.ts`를 함께 다시 만든다.

## 윷놀이 (`yutnori/`)

- 서버의 `log`(던지기, 이동, 잡기)만이 연출을 시작한다. `yut-state.ts`가 새 사건을 읽고, `yut-queue.ts`가 차례로 보여 준다. 같은 사건은 두 번 보이지 않고, 놓친 사건이 있거나 화면이 숨겨졌다 돌아오면 서버의 현재 상태로 바로 간다.
- 던지기 궤적 54개는 `tools/yut-throws`가 강체 물리로 미리 계산해 `public/yutnori/throws.bin`에 둔다. 서버 결과와 같은 면으로 끝나는 궤적을 고르므로 화면이 결과를 정하지 않으며, 같은 판의 모든 사람이 같은 궤적을 본다.
- 시간은 모두 `yut-config.ts`에 있다. 던지기나 이동의 길이를 바꾸면 backend `src/rooms/bot-driver.ts`의 `yutnoriMs`도 함께 바꾼다.
- 그림은 `scene/`(윷가락, 판, 말, 글자, 용, 입자, 장면별 연출), 소리는 `sound/`가 맡는다. 소리와 음악은 `tools/yutnori-sounds`로 다시 만든다.
- 글자는 Google Fonts의 Yeon Sung(OFL 1.1)으로 쓴다. 이 글꼴에 없는 일본어 글자는 다음 글꼴로 보인다.

## 3D 테이블 (`table/`)

보드·카드·주사위·타일 게임이 함께 쓴다. `table/`은 특정 게임의 코드를 가져오지 않는다(`tests/table-stage.test.mjs`에서 확인).

| 파일 | 담당 기능 |
| --- | --- |
| `table-view.tsx`, `table.css` | 게임판 자리, 배경에 맞춘 화면 색 |
| `table-loading.tsx`, `table-unavailable.tsx` | 첫 그림이 완성될 때까지 덮는 화면, 3D를 띄울 수 없는 기기의 안내 |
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
| `stage/effects/post.ts` | 빛줄기, 필름 곡선과 색 보정 |
| `stage/places/`, `stage/surroundings.ts` | 카페·선술집·한옥·서재와 물건이 없는 테이블 장면, 흐린 배경 |

새 게임을 3D로 만드는 순서는 다음과 같다. `board/`의 같은 이름 파일이 예시다.

1. `build(stage)` 함수에서 물건을 만들고 `TableScene`을 돌려준다. 서버에서 받은 상태는 `update(state)`로 들어오며, 고를 수 있는 자리(칸, 카드, 주사위)에는 게임이 번호를 붙인다. `pick`은 가리킨 번호를, `walk`는 방향키로 옮겨 갈 번호를 돌려준다. 새 재질은 `stage.own`에 넘긴다.
2. `<Table3D build state …>`를 감싼 컴포넌트를 만들고 `next/dynamic`으로 불러온다(`board-3d.tsx`, `lazy-board-3d.tsx`). `build`는 `useCallback`으로 유지한다. three.js는 게임을 열 때만 내려받아야 한다.
3. 게임 화면에 `<TableView across down Table scene>`을 놓는다. `across`와 `down`은 `frame`의 가로·세로와 비율이 같아야 한다.

1 단위는 약 4.5cm이고 놀이 면은 y = 0이다. 배경의 컵과 책을 피하려면 게임을 가운데 가로 12, 세로 11 단위 안에 놓는다. 캔버스가 클릭을 받으려면 게임 화면이 `.gm-game` 안에 있어야 한다. 배경을 추가하려면 `places.ts`, `places.css`, `stage/places/`와 `shared/place-setting.tsx`의 아이콘을 함께 추가한다. 방 화면의 새 색은 고정값 대신 `--surface`, `--text`, `--action` 같은 변수를 써야 배경에 맞게 바뀐다.

### 그래픽 효과

| 단계 | 켜지는 효과 |
| --- | --- |
| 낮음 | 기본 조명과 그림자만 사용한다. 화면이 좁거나 터치로 쓰는 기기의 기본값이다. |
| 보통 | 구운 재질 그림, HDR 하늘, 파티클, 색 보정을 더한다. |
| 높음 | 거리에 따라 번지는 그림자, 평면 반사, 피하 산란, 빛줄기까지 모두 켠다. PC의 기본값이다. |

새 물건의 재질은 `madeOf(material, "wood", { … })`로 종류만 적는다. 단계에 맞는 효과는 `surfaces.ts`가 붙인다. `mirror`는 위를 보는 평평한 면에만, `scatter`는 조개·상아처럼 빛이 스며드는 재질에만 쓴다. `toneMapped: false`인 표시는 색 보정 단계에서도 원래 색에 가깝게 보이며 반사에는 나오지 않는다. 화면이 멈춰 있을 때는 마지막 그림 위에 파티클만 다시 그리고, 움직임이 계속 느리면 해상도를 스스로 낮춘다. 움직임 줄이기를 켠 기기에서는 파티클을 멈춘다. three.js를 올린 뒤에는 `tests/table-stage.test.mjs`로 셰이더를 고치는 자리가 그대로인지 확인한다.

게임 전용 스타일은 각 게임 폴더에 둔다. 여러 게임의 동작을 수정할 때는 `npm test`와 `npm run test:gomoku:browser`로 입력, 재접속, 종료 및 모바일 화면을 확인한다.

### 책상 위의 게임 화면 (`table/desk.ts`)

모든 게임은 방 제목(칠판), 플레이어(안내판), 누구 차례이고 얼마나 남았는지(고리 타이머), 플레이 시간(전자시계)을 책상 위의 물건으로 보여 준다. 같은 내용의 글은 화면 읽기 프로그램에만 들린다. 상태와 남은 시간은 안내판의 이름 칸에 넣지 않는다. 보드게임은 진행 수를 세는 넘김판과 마지막 착수를 적은 수첩을 놓고, 카드·주사위·타일 게임은 넘김판 없이(`counter: null`) 수첩에 라운드 같은 게임 정보를 적는다.

- 플레이어를 게임판에서 직접 보여 주는 게임은 `TableMatch`에 `roster={false}`를 넘긴다. 오른쪽 안내판과 수첩이 없어지고, `info`의 첫 줄(라운드)이 시계 아래 나무 패에 놓인다.
- 야추는 주사위판 옆에 점수표를 둔다. `TableShape.page`가 점수표의 크기이고, 물건에 `page: true`를 주면 점수표의 가운데를 기준으로 그 위에 놓인다. 넓은 화면은 둘을 나란히 보여 주고, 좁은 화면은 점수표를 빼는 대신 서랍(`yacht-sheet.tsx`)으로 연다. 게임은 `desk.wide()`로 지금이 어느 쪽인지 안다. 굴리기와 점수 버튼은 남긴 주사위와 시계 사이에 놓인 물건이고, `bar={false}`로 아래 막대를 없앤다. `free: true`인 물건은 차례가 아니어도, 관전자도 누를 수 있다. `TableShape.stacked`는 좁은 화면에서 방 제목 아래 줄에 라운드와 플레이 시간을 놓는다. 연출은 굴린 결과가 아니라 서버가 확정한 점수 칸을 따른다. `yacht-show.ts`가 기록의 마지막 점수를 보고 시간을 나누고, `effects/`가 그린다. 엔진은 `effects/core`, 족보마다의 연출은 `effects/combinations`, 셰이더는 `effects/shaders`, 색·시간·품질은 `effects/presets`에 있다. three.js를 쓰는 부분은 `TableShape.theatre`로 늦게 불러오므로 `yacht-game.tsx`는 `cue.ts`, `timings.ts`, `colors.ts`만 바로 가져온다. 특수 연출은 점수를 고르는 동안에는 아무것도 빛내지 않는다. 연출이 옮긴 주사위는 `Theatre.lay`로 그 자리에 놓이고, 물건의 `rest: true`가 다음 사람이 던질 때까지 그대로 둔다. 물건에 `about`을 주면 마우스를 1초 올려 두거나 손가락을 대고 있는 동안 `onAbout`으로 알려 준다. `aboutPart`는 마우스가 물을 수 있는 부분을 왼쪽부터의 비율로 정하며, 야추는 족보 이름 칸만 쓴다. 야추는 이것으로 족보 설명(`yacht-hint.tsx`)을 띄운다. 시간을 바꾸면 backend `bot-driver.ts`의 `YACHT_MS`도 맞춘다. 결과는 승패 없이 `yacht-places.tsx`가 점수순으로 보여 준다.
- 게임 화면은 `createDesk()`로 만든 `desk`에 `put`으로 내용을 쓰고 `TableView`의 장면에 넘긴다(`gomoku-desk.tsx`, `go-match-overview.tsx`, `table-players.tsx`). 시계가 매초 바뀌어도 판은 다시 그리지 않는다.
- 대기방에서 게임이 시작되면 `room/room-entrance.tsx`의 문이 닫히고, `GameConnection`이 그 뒤에서 게임 주소로 옮긴다. `TableView`가 준비를 알리면 문이 열리고 카메라가 자리로 온다. 새로고침이나 재접속, 동작 줄이기 설정에서는 연출이 없다.
- 자리는 `stage/desk-places.ts`가 정한다. 넓은 화면은 게임의 오른쪽에 타이머, 안내판, 넘김판과 수첩, 왼쪽에 칠판과 시계를 놓고, 세로 폰은 모두 뒤쪽에 놓는다. 돌통이나 잡은 기물처럼 게임이 판 앞뒤에 놓는 것은 `TableScene.aside`로 알려 자리를 비운다. 물건의 모양은 `desk-objects.ts`, 그림은 `desk-paint.ts`에 있다.
- 시점은 거의 위에서 내려다보며(수직에서 10도, `view.ts`의 `TILT`) 시작한다. 체스는 기물을 알아보도록 `frame.tilt`로 더 눕힌다. 첫 그림이 완성될 때까지 `table-loading.tsx`가 화면을 덮는다.
- 설정 창(`shared/game-settings.tsx`)의 그래픽 품질, 화면 밝기, 효과음 크기는 기기에 저장되고 모든 게임에 적용된다. 효과음을 내는 코드는 `shared/use-effects-volume.ts`의 크기를 따라야 한다.
- 게임 방법(`guide/game-guide.tsx`)은 `guide/games/`의 게임별 설명을 열 때 불러온다. 게임을 추가하면 세 언어의 설명과 그림을 함께 만든다. 그림은 `guide/picture.tsx`의 도형으로 그린다. 규칙을 바꾸면 설명도 함께 고친다.
- `room/side-chat.tsx`는 PC에서 3D 화면 위에 팝업으로 뜨는 채팅창이며, 열어도 게임 화면의 크기는 그대로다. 스페이스바는 입력 중이 아닐 때 화면을 원위치로 돌린다.
- WebGL을 쓸 수 없는 기기에서는 판 대신 안내와 다시 불러오기 버튼이 나온다. 다른 참가자는 그 유저를 기다리지 않고 시작한다.
