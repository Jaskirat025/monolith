#!/usr/bin/env node
/**
 * Encode the landscape promo film as an optimized GIF for the README and social previews.
 *
 *   npm run promo:gif
 *
 * Requirements: ffmpeg-static (devDependency) and docs/promo/monolith-promo.mp4.
 * Override size with GIF_WIDTH, GIF_FPS or GIF_COLORS.
 */
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import ffmpegPath from 'ffmpeg-static'

const ROOT = resolve(import.meta.dirname, '..')
const INPUT = join(ROOT, 'docs', 'promo', 'monolith-promo.mp4')
const OUTPUT = join(ROOT, 'docs', 'promo', 'monolith-promo.gif')

const WIDTH = Number(process.env.GIF_WIDTH || 800)
const FPS = Number(process.env.GIF_FPS || 12)
const COLORS = Number(process.env.GIF_COLORS || 128)

if (!existsSync(INPUT)) {
  console.error('Missing docs/promo/monolith-promo.mp4 — run `npm run promo` first.')
  process.exit(1)
}

const filter = [
  `fps=${FPS},scale=${WIDTH}:-1:flags=lanczos,split[s0][s1]`,
  `[s0]palettegen=max_colors=${COLORS}:stats_mode=diff[p]`,
  `[s1][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
].join(';')

const ff = spawn(
  ffmpegPath,
  ['-y', '-loglevel', 'error', '-i', INPUT, '-filter_complex', filter, '-loop', '0', OUTPUT],
  { stdio: ['ignore', 'ignore', 'inherit'] },
)

const [code] = await once(ff, 'close')
if (code !== 0) {
  console.error(`ffmpeg exited with code ${code}`)
  process.exit(1)
}

const mb = (statSync(OUTPUT).size / 1048576).toFixed(2)
console.log(`✓ docs/promo/monolith-promo.gif  ${WIDTH}px wide · ${FPS} fps · ${mb} MB`)
