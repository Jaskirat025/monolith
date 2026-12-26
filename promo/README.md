# MONOLITH — promo

Motion graphics for the project, generated from code. No screen recording, no stock footage,
no editing app: the film is a timeline rendered frame by frame at 24 fps, and the GIF is encoded
from the landscape master.

## Rendered assets

All in [`../docs/promo`](../docs/promo):

| File | Format | Use |
| --- | --- | --- |
| `monolith-promo.mp4` | 1920×1080 · 25 s · H.264 | README, site hero, presentations |
| `monolith-promo-vertical.mp4` | 1080×1920 · 25 s · H.264 | Reels, Shorts, TikTok, Stories |
| `monolith-promo-square.mp4` | 1080×1080 · 25 s · H.264 | Instagram feed, LinkedIn, X |
| `monolith-promo.gif` | 720px wide · 10 fps · 96 colours | GitHub README, social previews |
| `monolith-poster.png` | 1920×1080 | Landscape thumbnail |
| `monolith-poster-vertical.png` | 1080×1920 | Vertical thumbnail |
| `monolith-poster-square.png` | 1080×1080 | Square thumbnail |

## Storyboard

| Time | Scene |
| --- | --- |
| 0.0 – 2.9 s | The Art Deco emblem draws itself, the wordmark letters settle, the tagline appears. |
| 2.9 – 6.9 s | Phone enters. Today surface: habit rings fill, the completion rail runs 33 → 67%, a task is checked. |
| 6.9 – 11.9 s | Deep Focus: Monolith Mode ring counts down from 40:00, ambient sound bars move, the 4-second hold fills to unlock. |
| 11.9 – 16.7 s | Share cards: the Wrapped card counts up its stats and week bars, then Share and Download actions. |
| 16.7 – 20.9 s | Interop: Markdown/CSV, ICS, import and a printable QR/NFC focus card that starts Monolith Mode. |
| 20.9 – 25.0 s | End card: emblem, wordmark, promise, repository URL, v1.1.0 release line. |

## How it works

- `promo.html` is self-contained. Every animation is a pure function of time inside
  `seek(t)`, so the same second always produces the same frame.
- `scripts/render-promo.mjs` serves the folder, launches headless Chrome, calls
  `window.__seek(t)` for each frame, pipes the JPEG frames into `ffmpeg-static`, and writes the MP4s.
- `scripts/render-gif.mjs` encodes the landscape MP4 into a palette-optimised GIF.
- The page adapts to the viewport: portrait stacks the copy above a larger phone; square uses a compact two-column layout.

## Render

```bash
npm run promo                    # all three formats, posters and the GIF
npm run promo:gif                # only rebuild docs/promo/monolith-promo.gif
PROMO_FRAMES=60 npm run promo    # quick 2 s preview
PROMO_STILL=13.6 npm run promo   # one PNG still at 13.6 s
node scripts/render-promo.mjs --only=vertical
node scripts/render-promo.mjs --only=square
GIF_WIDTH=960 GIF_FPS=15 npm run promo:gif
```

Formats can also render in parallel on separate ports with `PROMO_PORT`.

Needs Google Chrome. If it is not in a standard location, set `CHROME_PATH`.

## Edit

- Copy, colours and timings: `promo.html` (`seek()` at the bottom, CSS tokens at the top).
- Resolution, duration and fps: `FORMATS` and `FPS` in `scripts/render-promo.mjs`.
- GIF size, frame rate and palette: `WIDTH`, `FPS` and `COLORS` in `scripts/render-gif.mjs`.
- Fonts are copies of the `@fontsource` files used by the app, in `promo/fonts`.
