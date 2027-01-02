# Petris music

Each of the eight places has its own looping song. They are original: notes, instruments and drums are all in `tools/petris-music`, and no recording, sample or outside track is used, so there is no licence to keep.

| Place | File | Tempo | Key | Played by |
|---|---|---|---|---|
| Arcade | arcade.mp3 | 126 | A minor | synthesizers, driving drums |
| Sea | sea.mp3 | 112 | D major | steel drum, ukulele, hand drums |
| Dojo | dojo.mp3 | 108 | A minor (Japanese scale) | koto, shakuhachi, taiko |
| Space | space.mp3 | 98 | B minor | glass, pads, slow beat |
| Retro | retro.mp3 | 150 | C major | two pulses, a triangle, noise |
| Café | cafe.mp3 | 88 | C major | vibraphone, piano, walking bass, brushes |
| Deep | deep.mp3 | 90 | G major | harp, kalimba, flute, voices |
| Lodge | lodge.mp3 | 116 | C major | celesta, guitar, accordion, sleigh bells |

To change a song, edit `songs.mjs`, then:

```
node tools/petris-music/render.mjs <folder> [place…]
powershell -ExecutionPolicy Bypass -File tools/petris-music/encode.ps1 <folder>
```

The first command prints how long a song is; that number belongs in `songs` in `features/perabel/solo/blocks/block-music.ts`. Encoding needs Windows, whose own MP3 encoder is used. The files carry a quarter of a second of the other end on both sides, so the loop has no gap.

`prism-drift.mp3` is only played when a song cannot be loaded.
