# MONOLITH — promo

Motion graphics for the project, generated from code. No screen recording, no stock footage,
no editing app: the film is a timeline rendered frame by frame at 24 fps, and the GIF is encoded
from the landscape master.

## Rendered assets

All in [`../docs/promo`](../docs/promo):

| File | Format | Use |
| --- | --- | --- |
| `monolith-promo.mp4` | 1920×1080 · 16 s · H.264 | README, site hero, presentations |
| `monolith-promo-vertical.mp4` | 1080×1920 · 16 s · H.264 | Reels, Shorts, TikTok, Stories |
| `monolith-promo.gif` | 800px wide · 12 fps · 128 colours | GitHub README, social previews |
| `monolith-poster.png` | 1920×1080 | Landscape thumbnail |
| `monolith-poster-vertical.png` | 1080×1920 | Vertical thumbnail |

## Storyboard

| Time | Scene |
| --- | --- |
| 0.0 – 2.9 s | The Art Deco emblem draws itself, the wordmark letters settle, the tagline appears. |
| 2.9 – 6.2 s | Phone enters. Today surface: habit rings fill, the completion rail runs 33 → 67%, a task is checked. |
| 6.2 – 9.5 s | Habits: the unified heatmap fills cell by cell, the streak counts to 26 days. |
| 9.5 – 12.4 s | Notes: pinned checklist, a checked item, Promote to Task. |
| 12.4 – 16.2 s | End card: emblem, wordmark, promise, repository URL, release line. |

## How it works

- `promo.html` is self-contained. Every animation is a pure function of time inside
  `seek(t)`, so the same second always produces the same frame.
- `scripts/render-promo.mjs` serves the folder, launches headless Chrome, calls
  `window.__seek(t)` for each frame, pipes the JPEG frames into `ffmpeg-static`, and writes the MP4s.
- `scripts/render-gif.mjs` encodes the landscape MP4 into a palette-optimised GIF.
- The page adapts to a portrait viewport: the copy stacks above a larger phone.

## Render

```bash
npm run promo                    # both formats, posters and the GIF
npm run promo:gif                # only rebuild docs/promo/monolith-promo.gif
PROMO_FRAMES=60 npm run promo    # quick 2 s preview
PROMO_STILL=7.9 npm run promo    # one PNG still at 7.9 s
node scripts/render-promo.mjs --only=vertical
GIF_WIDTH=960 GIF_FPS=15 npm run promo:gif
```

Needs Google Chrome. If it is not in a standard location, set `CHROME_PATH`.

## Edit

- Copy, colours and timings: `promo.html` (`seek()` at the bottom, CSS tokens at the top).
- Resolution, duration and fps: `FORMATS` and `FPS` in `scripts/render-promo.mjs`.
- GIF size, frame rate and palette: `WIDTH`, `FPS` and `COLORS` in `scripts/render-gif.mjs`.
- Fonts are copies of the `@fontsource` files used by the app, in `promo/fonts`.
