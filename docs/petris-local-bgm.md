# Petris local BGM preview

The Suno Free tracks are private non-commercial evaluation assets, not deployable production assets.
Keep all MP3s out of Git and Docker. Download each authorized song from Suno and put it in `public/audio/petris/local-preview/`.
Use only your own local machine. Run `npm run dev -- --hostname 127.0.0.1` after adding `NEXT_PUBLIC_PETRIS_PREVIEW_BGM=1` to `.env.local`. Do not expose this dev server.

| Theme | Filename |
|---|---|
| Arcade | arcade-pulse.mp3 |
| Sea | coastal-circuit.mp3 |
| Dojo | bamboo-rhythm.mp3 |
| Space | orbital-shift.mp3 |
| Retro | pixel-relay.mp3 |
| Cafe | cafe-combo.mp3 |
| Deep | abyssal-flow.mp3 |
| Lodge | snowbound-rhythm.mp3 |

Absent or unreadable files fall back to the song of the place (see `petris-music.md`). The preview is disabled in production and on non-loopback hosts. The browser repeats the file; exact gapless looping requires trimming and listening to each source before release. Never distribute free-plan tracks on a monetized site.
