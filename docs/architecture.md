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
- `/`: 같이하기. 실시간 방 목록과 방 생성·입장.
- `/solo`: 혼자하기 목록. `app/(main)/(lobby)/layout.tsx`의 `LobbyShell`이 같이하기와 혼자하기 화면의 상단 메뉴와 하단 정보를 함께 그립니다.
- `/solo/petris`: 페트리스. 예전 주소 `/solo/blocks`와 `/solo/tetris`는 `next.config.ts`에서 새 주소로 넘깁니다. 게임은 브라우저에서 실행되며, 페트리스 랭킹만 로그인과 backend를 씁니다.
- `/rooms/[roomCode]`: 대기방. layout의 `RoomEntry`가 연결 완료 후 자동 입장을 처리합니다.
- `/rooms/[roomCode]/game`: 게임 화면.
- `/login`: Google 로그인 화면.
- `/perabel`, `/perabel/lobby`, `/perabel/robby`와 이전 방 URL은 현재 경로로 리디렉션합니다. 기존 초대 링크와 복귀 경로를 위해 유지합니다.

괄호 폴더는 URL에 포함되지 않습니다. 각 화면은 자신의 `<main>`을 제공합니다.

## Perabel 구성과 확장

- `features/perabel/shared/`: 서버 타입·검증, Socket.IO 클라이언트, React 구독, 연결 생명주기와 화면 전환 모션.
- `features/perabel/lobby/`: 방 목록, 검색·필터, 생성·코드 입장.
- `features/perabel/room/`: 대기방, 참가·관전 전환, 방장 관리, 채팅과 옵션.
- `features/perabel/games/`: 게임별 대국 UI 및 공통 보드 구성.
- `features/perabel/solo/`: 혼자 하는 게임. 규칙은 `*-engine.ts`에 화면과 분리해 두고, 목록은 `lobby/play-list.tsx`의 `MENUS`에 추가합니다. 페트리스의 3D 화면은 `solo/blocks/arcade/`에 있으며 장소(`hall.ts` 오락실, `sea.ts` 바다와 `ocean.ts` 물결과 하늘, `dojo.ts` 도장)와 옆으로 돌려 볼 때 보이는 좌우 장식(`coast.ts` 바다, `abyss.ts` 바닷속, `cabin.ts` 산장, `armory.ts` 도장, `bedroom.ts` 레트로, `frontier.ts` 우주), 장소별 빛과 색 보정(`skins.ts`), 게임판의 틀(`cabinet.ts` 게임기, `stand.ts` 대나무, `rack.ts` 옻칠 나무, 유리판은 `panes.ts`), 게임판 안의 3D 메뉴(`menu.ts`, 판의 배치와 항목의 모양은 `menu-page.ts`), 구름과 연기(`puffs.ts`), 장소마다 다른 PERABEL 간판(`sign.ts`), 창밖 풍경과 하늘의 HDR 사진(`panorama.ts`), 아이 방의 물건(`playroom.ts`), 산장의 가구(`living-room.ts`), 바다속 생물과 유적(`reef.ts`), 해변의 소품과 게, 거북, 열기구(`shore.ts`), 네 줄이나 퍼펙트 클리어 때 멀리서 뛰어오르는 고래(`whale.ts`), 우주의 기지와 소행성 띠와 관문(`outpost.ts`), 지나가는 우주선과 외계인(`traffic.ts`), 첫 화면의 PETRIS 글자(`logo.ts`), 우주에서 깨지는 소행성과 행성(`ruin.ts`, 한 줄에서 세 줄은 소행성, 네 줄과 퍼펙트 클리어는 행성), 시작 전 숫자 세기(`cover.ts`), 조각과 효과(`tiles.ts`, 조각 그리기는 `bricks.ts`), 화면 방향별 창 배치(`layout.ts`), 카메라와 그리기(`arcade-scene.ts`), 장소를 한 렌더러로 만들고 바꾸는 일(`arcades.ts`)로 나뉩니다. 소품의 모양은 `models.ts`의 함수(단면을 잇는 `body`와 `stem`, 지느러미 `fin`, 눌러 다듬는 `dent`, 색을 입히는 `dye`)와 `props.ts`(화분, 나뭇가지, 털)로 만들고 돌고래는 `dolphin.ts`에 있습니다. 배경음악은 `block-music.ts`가 재생하고, 콤보와 위험과 목표에 따라 더해지는 연주는 `sound/band.ts`가 곡의 박자와 화음(`sound/scores.json`, 도구가 만드는 파일)에 맞춰 냅니다. 곡을 만드는 방법은 `docs/petris-music.md`에 있습니다. 장소에서 저절로 일어나는 일의 소리는 `heard.ts`의 이름으로 화면 밖에 알리고 `block-sound.ts`의 `happen`이 냅니다. 바다에서는 조각이 젤리라서 출렁임(`wobble.ts`, 스프링)과 물(`fluid.ts` 입자 물리, `water.ts` 부딪히는 곳, `film.ts` 그리기)을 따로 계산하며, 두 물리 파일은 화면과 분리해 테스트합니다. 도장에서는 줄이 차면 사무라이(`samurai.ts`)가 `kata.ts`의 동작대로 칼을 휘두르고 `halves.ts`가 조각을 두 쪽으로 가릅니다. 질감, 부드러운 그림자, 거울 반사, 빛줄기, 색 보정과 입자는 게임 테이블의 `games/table/stage/effects/`를 함께 쓰며 그래픽 단계(`graphics.ts`)에 따라 켜집니다. 재질은 `stuff.ts`로 만듭니다. 바람에 움직이는 깃발은 `banner.ts`입니다.
  3D 효과는 `graphics.ts`의 단계로 켭니다. 보통 이상(`depth`)에서는 GTAO와 접촉 그림자(`shading.ts`), 빛 번짐(`lens.ts`), 장소에 들어갈 때 한 번만 굽는 간접광·라이트 프로브·반사 프로브(`gather.ts`), 램프 앞의 무늬(`cookies.ts`, 물결은 `ripples.ts`), 흠집과 먼지(`surfaces.ts`)를 씁니다. 높음(`lens`)에서는 피사계 심도(`lens.ts`), SMAA(`post.ts`), 시차 매핑과 새김(`surfaces.ts`), 유리 굴절, 유리잔 옆 물빛(`caustics.ts`)을 더합니다. 천은 `stage/cloth.ts`가 계산합니다. 새 유리는 `madeOf(..., { clear: true })`로, 새긴 글자는 `engraved`로 표시합니다. 느린 기기에서는 렌즈 효과, 해상도, 그늘 순서로 스스로 줄입니다. 표면의 노멀맵, 거칠기, 얼룩은 그림 파일 없이 `surfaces.ts`가 GPU에서 한 번 구워 만들며, 페트리스는 `rich`로 1024px 맵과 모래, 나무껍질, 바위, 잎, 털 같은 재질을 더 씁니다.
  페트리스는 3D로만 합니다. 고른 테마가 준비될 때까지 `block-loading.tsx`의 로딩 화면을 보여 주고, 다른 테마는 고를 때 같은 화면 뒤에서 만듭니다. 한 번 만든 테마는 남겨 두어 바로 바뀌지만, 메모리가 적은 기기(`deviceMemory` 2 이하)나 그림을 한 번 잃은 기기에서는 하나만 둡니다. 그래도 그릴 수 없으면 안내 화면을 보여 줍니다. 게임판은 20줄이고 그 위로 열린 두 줄(`OPEN`)과 보이지 않는 줄(`HIDDEN`)이 있습니다. 블록은 20줄 위로도 쌓을 수 있고, 새 블록이 나올 자리가 다른 블록과 겹칠 때만 끝납니다(블록 아웃). 모드는 마라톤(끝없음, 줄과 시간에 따라 빨라짐), 스프린트(20·40·100줄), 디그(장애물 일곱 줄, 100줄), 블리츠(1·2·5분)이며 `block-engine.ts`의 `modes` 표에 있습니다. 모드 선택과 모든 설정은 게임판 안의 3D 메뉴에서 하며, 게임 중에는 게임판 옆의 3D 메뉴 키나 Esc로 엽니다. 첫 화면은 게임 시작, 랭킹, 테마, 설정, 나가기(사이트 첫 화면으로)이고 게임 중에는 계속하기, 다시 하기, 나가기만 있으며 나가기는 페트리스 첫 화면으로 돌아갑니다. 결과 화면에는 점수나 시간과 다시 하기, 나가기만 있습니다. 소프트 드롭은 가장 오른쪽(`INSTANT`)에서 바닥으로 바로 옮기되 굳기 전까지 돌릴 수 있습니다. 메뉴의 내용은 `block-menu.tsx`의 `useBlockMenu`가 만들고, 같은 파일의 `BlockMenu`는 키보드와 화면 낭독기용으로 한 번 더 적습니다. 모드별 최고 기록은 `block-best.ts`가 맡습니다. 모드별 랭킹은 `block-ranks.ts`가 `app/api/petris`를 거쳐 backend의 `petris` 모듈(MongoDB)에서 가져옵니다. 로그인한 사람의 게임은 서버가 준 씨앗으로 시작하고, `block-record.ts`가 적은 모든 움직임을 서버가 같은 규칙으로 다시 해 본 뒤에만 기록됩니다. 그래서 `block-engine.ts`의 규칙을 바꾸면 backend의 `src/petris/block-engine.ts`에도 똑같이 옮기고 두 저장소의 `RULES`를 함께 올려야 합니다. 먼저 backend를 배포합니다. 고른 테마는 `block-theme.ts`, 회전 기술, 콤보, 퍼펙트 클리어의 이름은 `block-calls.ts`가 맡습니다. 밝기와 그래픽 설정은 다른 게임과 같은 `useView3D`를 씁니다.
  페트리스 테마를 더할 때는 `block-theme.ts`에 이름, `arcade/skins.ts`에 색과 블록 재질, `arcade/frame.ts`의 `styles`에 틀, `arcade/<장소>.ts`에 배경, `arcade-scene.ts`의 표에 장소와 조명, `block-themes.css`에 버튼과 창의 색, `arcade/sign.ts`에 간판, `public/petris/themes/`에 메뉴에 보일 그림을 넣습니다.
  카페(`bistro.ts`)와 도장(`dojo.ts`)의 바깥은 사진이 아니라 3D입니다. 둘이 함께 쓰는 `arcade/outdoors/`는 하나의 바람(`wind.ts`), 햇빛·그림자·안개 재질(`light.ts`의 `paint`, 멈춰 있는 것의 그림자는 `bakeSun`이 한 번만 굽습니다), 나무와 잎(`trees.ts`, `foliage.ts`), 구름 낀 하늘(`sky.ts`), 같은 재질을 한 번에 그리는 묶음(`batch.ts`), 멀어서 안 보이는 점을 덜어 내는 `thin.ts`입니다. `arcade/garden/`은 도장의 정원·연못·산맥·낙엽, `arcade/street/`는 카페 앞 거리, `arcade/cafe/`는 카페 안입니다. 줄을 지우면 `Around.cleared`가 바람, 물결, 수증기, 빛을 잠깐 바꿉니다.
  `public/petris/views/`의 사진: `lake`, `dusk`, `city`, `clouds`는 Poly Haven의 HDRI(winter_lake_01, the_sky_is_on_fire, modern_buildings_night, kloofendal_48d_partly_cloudy_puresky, CC0)이고, `earth`, `earth-night`, `earth-height`는 NASA의 지구 사진(퍼블릭 도메인), `earth-clouds`는 Tom Patterson의 구름 지도입니다. HDR 사진은 밝기를 `(x / (1 + x)) ^ (1 / 2.2)`로 눌러 WebP에 담고 `panorama.ts`가 되돌립니다.
- `features/perabel/shared/effects/`: 게임이 함께 쓸 수 있는 효과 모듈. 게임 규칙은 모르고, 화면 하나에 하나씩 만들어 `step`으로 움직이고 `clear`나 `dispose`로 치웁니다.
  - 파티클(ParticleSystem): 모양과 움직이는 식은 `sparks.ts`, 3D는 `spark-system.ts`(GPU, 그리기 두 번, 자리를 돌려 씀).
  - 화면 전체 효과(ScreenEffects): `screen.ts`가 충격파, 색 갈라짐, 테두리 빛, 카메라 밀림을 맡고, 셰이더(ShaderManager)는 후처리 `games/table/stage/effects/post.ts`의 `SCREEN`과 재질 `surfaces.ts`에 모여 있습니다.
  - 움직임(AnimationManager): `spring.ts`의 스프링. 소리(AudioManager): `synth.ts`가 음과 바람 소리를 즉석에서 만들고 좌우 위치, 울림, 압축을 겁니다. 품질(QualityManager): `quality.ts`가 느린 기기에서 비싼 효과, 파티클 수, 해상도 순서로 줄입니다.
  - 연출 순서(EffectsEngine): 페트리스에서는 `solo/blocks/block-shows.ts`에 테마별 착지, 줄 제거, 콤보, 네 줄, 시작 연출이 표로 있고 `arcade/tiles.ts`가 그대로 보여 줍니다. 줄을 훑는 빛과 낙하 궤적은 `arcade/light-runs.ts`, 튀어나오는 글자는 `arcade/shout.ts`, 테마별 소리는 `block-sound.ts`입니다. 페트리스의 소리는 모두 `solo/blocks/sound/`에서 미리 계산한 짧은 녹음입니다. 블록 재질과 음은 `touch.ts`, 줄 제거는 `recipes.ts`, 장소의 환경음은 `places.ts`, 먼 곳의 일은 `far.ts`에 있고, `bank.ts`가 변형까지 만들어 두며, `desk.ts`가 조작, 보상, 메뉴, 환경 버스와 우선순위를 맡습니다. 줄 제거와 콤보의 음은 그 순간 음악의 화음에서 고릅니다. 새 테마는 이 세 곳의 표에도 더합니다.
- `features/perabel/games/skullking/sound/`: 스컬킹만의 사운드. 다른 게임의 `table-sound.ts`, `score.ts`와 나뉘어 있어 여기를 고쳐도 다른 게임의 소리는 바뀌지 않습니다.
  - `scores.ts`가 모든 소리의 재료, 시각, 크기, 우선순위, 변형 수를 표로 갖고 있습니다. 새 소리는 이 표와 `levels.ts`(측정한 보정값), `skullking-effects.ts`의 이름에 한 줄씩 더합니다.
  - `studio.ts`가 표를 녹음 조각(`foley.ts`)과 합성음으로 미리 계산해 두고, `../skull-sound.ts`가 동시 재생 수와 겹침을 정하고, `mixer.ts`가 버스별 음량, 덕킹, 컴프레서와 리미터를 맡습니다. 카드 이름은 `../skull-voice.ts`, 저장되는 설정은 `settings.ts`입니다.
  - 녹음 파일은 `tools/skullking-sounds/`로 다시 만들고 출처는 `public/audio/skullking/CREDITS.md`에 적습니다.
  - 관리자 연출 보기의 사운드 비교(`sound-bench.tsx`)에서 소리마다, 그리고 `scenarios.ts`의 상황마다 이전 소리(`before.ts`)와 비교해 듣고 크기를 볼 수 있습니다.
- `features/perabel/styles/`: 게임 공통 스타일과 테마.

현재 지원 게임은 오목, 바둑, 장기, 체스, 리버스와 야추, 스컬킹, 티츄, 마작, 윷놀이, 마이티, 쿼리도입니다. 뒤의 일곱 게임은 `games/table-game/`의 공통 틀을 씁니다. 게임은 판 위에 놓인 것의 목록(`Thing[]`)과 그림(`Art`)만 만들고, 3D 판(`scene/`)이 그 목록을 그립니다. 플레이어, 시계, 버튼, 규칙 안내, 라운드 결과와 최종 결과는 `table-match.tsx`가 맡습니다.

이 틀을 쓰는 게임을 추가하는 순서는 다음과 같습니다.

1. `shared/types.ts`의 `PLAYER_COUNTS`에 참가 인원을 적습니다.
2. `shared/game-catalog.ts`에 이름, 설명과 분류를, `shared/game-options.ts`에 방 설정 항목을 적습니다. 설정 화면과 대기실 요약은 이 목록에서 만들어집니다. 키와 값은 backend의 `src/games/game-options.ts`와 같아야 합니다.
3. `games/<게임명>/<게임명>-game.tsx`에서 `useTableGame`과 `TableMatch`로 화면을 만들고 `room/perabel-room.tsx`에 연결합니다.
4. `public/textures/game-previews/<게임명>.webp`(240×240)와 `features/i18n/game-messages.ts`의 번역을 추가합니다.

다른 방식의 새 게임을 추가한다면 `games/<게임명>/`에 구현하고 `shared/types.ts`의 타입·검증, `room-socket.ts`의 이벤트, 대기방 게임 선택과 `perabel-room.tsx`의 화면 전환을 함께 연결합니다. 서버 계약과 권한 검사도 게임 서버에 구현해야 합니다. 자세한 연동 방식은 [Perabel 연동 가이드](perabel.md)를 참고하세요.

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
