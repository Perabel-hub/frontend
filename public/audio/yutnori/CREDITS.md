# 윷놀이 소리의 출처와 이용 조건

| 파일 | 내용 | 만든 방법 |
| --- | --- | --- |
| `sounds.mp3` | 효과음 46종, 변형 155개 | `tools/yutnori-sounds/build.mjs`가 계산한 윷가락과 판의 울림, 장구, 징, 가야금, 대금, 해금 소리에 녹음된 나무 소리를 섞어 만든다. |
| `music-calm.mp3`, `music-play.mp3`, `music-late.mp3` | 배경음악 64초, 같은 곡의 세 층(잔잔한 가락, 평소 진행, 후반 장구), 이음매 없이 반복 | `tools/yutnori-sounds/music.mjs`가 처음부터 계산한 창작곡이다. 녹음이나 기존 선율을 쓰지 않았다. |
| `air.mp3` | 한옥 안에서 들리는 바람, 창호지, 먼 새소리, 풍경 48초 | 위와 같은 스크립트가 계산한다. 녹음을 쓰지 않았다. |

녹음된 나무 소리는 모두 `public/audio/skullking/foley.mp3`에서 가져왔다. 원본은 CC0 1.0(상업적 이용 가능, 출처 표시 의무 없음)이며, 원본 목록은 `public/audio/skullking/CREDITS.md`에 있다.

붓글씨 글꼴은 Google Fonts의 Yeon Sung(SIL Open Font License 1.1)이다. `features/perabel/games/yutnori/yut-font.ts`가 빌드할 때 받아 와 이 사이트에서 직접 제공한다.
