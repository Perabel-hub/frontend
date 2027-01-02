# 스컬킹의 소리

## `cards.mp3`: 카드 이름을 읽는 음성

The announcer's voice was made for Perabel with [Kokoro-82M](https://github.com/hexgrad/kokoro) (Apache License 2.0).
No recording of a real person is used. Where each line lies in `cards.mp3` stands in
`features/perabel/games/skullking/skull-voice.ts`.

## `foley.mp3`: 카드, 나무, 가죽, 금속, 물

Short pieces of these recordings, cleaned, filtered and brought to one loudness by `tools/skullking-sounds/build.mjs`.
All of them are in the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/): they may be used in
commercial works, changed and passed on, and naming the authors is not required. We do it gladly.

| Recording | Author | Licence | What it became |
| --- | --- | --- | --- |
| [54 Casino sound effects](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | Kenney (kenney.nl) | CC0 1.0 | cards, tokens, chips |
| [50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects) | Kenney (kenney.nl) | CC0 1.0 | wood, leather, cloth, coins, metal, pages |
| [40 CC0 water / splash / slime SFX](https://opengameart.org/content/40-cc0-water-splash-slime-sfx) | rubberduck | CC0 1.0 | drops, bubbles, splashes, running water |
| [Water Waves](https://opengameart.org/content/water-waves) | transitking, submitted by qubodup | CC0 1.0 | waves |

Which piece was cut from which file stands in `tools/skullking-sounds/clips.mjs`.
Everything else that is heard, such as air, soft bells, the calls of the sea and the rooms, is worked out in the browser by
`features/perabel/games/skullking/sound/` and was written for Perabel. Nothing was taken from another game.
