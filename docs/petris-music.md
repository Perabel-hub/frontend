# Petris music

Each of the eight places has its own looping song of three and a half to four minutes. They are original: notes, instruments and drums are all in `tools/petris-music`, and no recording, sample or outside track is used, so there is no licence to keep.

| Place | Tempo | Home chord | Played by |
|---|---|---|---|
| Arcade | 115 | Fmaj9 (C major) | electric piano, talking bass, brushed guitar, warm synthesizer |
| Sea | 104 | Dmaj9 | nylon guitar, marimba, a little steel drum, shakers |
| Dojo | 102 | Dm9 | gayageum, low bamboo flute, wood, slow beat |
| Space | 110 | Em9 | wide pads, a turning line, FM keys, steady bass |
| Retro | 116 | F | a chip behind a warm amplifier, triangle bass, drums of today |
| Café | 98 | Fmaj9 | electric piano, jazz guitar, double bass, brushes, vibraphone |
| Deep | 97 | Dmaj9 | drops, tongue drum, round bass, soft beat |
| Lodge | 96 | Gmaj9 | felt piano, guitar, strings, double bass, brushes; no bells |

## Files

- `studio.mjs`: instruments, drums, hall, and the mix. Plucked strings start from the even shape of a string, never from noise, or single notes rasp and come out several times as loud as others. Every song ends at -18 LUFS with its peaks below -1.5 dBTP.
- `compose.mjs`: chords, tunes, bass lines and hands as short texts, and sections of a song.
- `songs/<place>.mjs`: one song each, with the `kit` that the game adds to it.
- `render.mjs`, `encode.ps1`: from the songs to the files of the site.

```
node tools/petris-music/render.mjs <folder> [place…]
powershell -ExecutionPolicy Bypass -File tools/petris-music/encode.ps1 <folder>
```

The first command also writes `features/perabel/solo/blocks/sound/scores.json`: tempo, chords of every bar, where a game may come in, and what the kit plays. Render a place again whenever its song changes, or what joins in will not fit. Encoding needs Windows, whose own MP3 encoder is used. The files carry a quarter of a second of the other end on both sides, so the loop has no gap; the encoder delays songs and kits by the same 27 ms, so they stay together.

## While a game runs

`block-music.ts` loads the song of the place and then its kit (`<place>-kit.mp3`: single drums, a low pulse and seven notes). `sound/band.ts` plays the kit on the clock of the song and in its chords:

- from 3 clears in a row more percussion, from 5 an instrument that answers, from 7 more of it, from 10 a second voice; afterwards they leave one after the other,
- little room left: a quiet low pulse, and a warm chord once the danger is over,
- the last tenth of a race or the last ten seconds: light percussion,
- four rows or an empty board: a short flourish, while the song steps back by 1.6 dB,
- a goal or a new record: the song comes home to its first chord.

Speed and pitch never change, and players come and go with the bars. A new game goes on where the last one stopped, and a first game comes in at a different part each time. The player can switch all of this off under settings, sound.

`prism-drift.mp3` is only played when a song cannot be loaded.
