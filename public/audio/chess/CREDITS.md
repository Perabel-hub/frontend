# 체스의 소리와 그림

이 폴더의 소리와 음악, `public/models/chess`의 조각 기물, `public/textures/chess`의 승격 그림은 모두 Perabel을 위해 직접 만들었다. 녹음이나 다른 게임, 음원 사이트의 자료는 쓰지 않았다.

| 파일 | 내용 | 만드는 코드 |
| --- | --- | --- |
| `pieces.mp3` | 기물 착지·포획과 특수 효과음 116개. 접촉, 나무 울림, 판 울림, 방 울림을 계산한 소리 | `tools/chess-sounds/build.mjs`, `wood.mjs`, `sounds.mjs` |
| `club.mp3`, `library.mp3`, `midnight.mp3`, `silent.mp3` | 배경음악 4곡. 기본은 꺼져 있다 | `tools/chess-sounds/music.mjs` |
| `fire.mp3`, `rain.mp3` | 벽난로와 빗소리 | `tools/chess-sounds/music.mjs` |
| `models/chess/carvings.bin` | 나이트, 비숍 머리, 룩의 성벽, 퀸과 킹의 왕관 | `tools/chess-pieces/build.mjs` |
| `textures/chess/*.webp` | 게임 안의 3D 기물을 그대로 그린 승격 창 그림 | `games/chess/scene/chess-men.ts`의 기물을 캡처 |

기물의 비율은 1849년부터 쓰인 스탠튼 방식을 따르되 모양은 새로 그렸다.
