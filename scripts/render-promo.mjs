#!/usr/bin/env node
/**
 * Render the MONOLITH promo motion graphics to MP4.
 *
 *   npm run promo                 # 16:9 master + 9:16 cut + posters
 *   PROMO_FRAMES=60 npm run promo # quick preview (first 2 s)
 *
 * Requirements: Google Chrome (or CHROME_PATH), ffmpeg-static (devDependency).
 * The page itself is promo/promo.html; every animation is driven by window.__seek(t),
 * so frames are deterministic and the output is repeatable.
 */
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { once } from 'node:events'
import { extname, join, resolve } from 'node:path'
import puppeteer from 'puppeteer-core'
import ffmpegPath from 'ffmpeg-static'

const ROOT = resolve(import.meta.dirname, '..')
const OUT_DIR = join(ROOT, 'docs', 'promo')
const PORT = 4391
const FPS = 24
const LIMIT = Number(process.env.PROMO_FRAMES || 0)
const STILL = Number(process.env.PROMO_STILL || 0)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
}

const FORMATS = [
  { key: 'landscape', width: 1920, height: 1080, file: 'monolith-promo.mp4', posterAt: 4.6, poster: 'monolith-poster.png' },
  { key: 'vertical', width: 1080, height: 1920, file: 'monolith-promo-vertical.mp4', posterAt: 7.9, poster: 'monolith-poster-vertical.png' },
]

function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean)
  const found = candidates.find((p) => existsSync(p))
  if (!found) throw new Error('Chrome not found. Set CHROME_PATH to the Chrome executable.')
  return found
}

function serve() {
  const server = createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`)
    let file = decodeURIComponent(url.pathname)
    if (file.endsWith('/')) file += 'index.html'
    const full = resolve(ROOT, '.' + file)
    if (!full.startsWith(ROOT) || !existsSync(full) || !statSync(full).isFile()) {
      res.writeHead(404).end('not found')
      return
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(full)] || 'application/octet-stream' })
    createReadStream(full).pipe(res)
  })
  return new Promise((ok) => server.listen(PORT, '127.0.0.1', () => ok(server)))
}

async function render(page, format) {
  await page.setViewport({ width: format.width, height: format.height, deviceScaleFactor: 1 })
  await page.goto(`http://127.0.0.1:${PORT}/promo/promo.html?capture=1`, { waitUntil: 'load' })
  await page.waitForFunction('window.__ready === true', { timeout: 20000 })

  if (STILL) {
    await page.evaluate((time) => window.__seek(time), STILL)
    const still = join(OUT_DIR, `still-${format.key}-${STILL}.png`)
    await page.screenshot({ path: still })
    console.log(`✓ ${format.key} still at ${STILL}s → ${still}`)
    return
  }

  const duration = await page.evaluate(() => window.__duration)
  const total = LIMIT ? Math.min(LIMIT, Math.round(duration * FPS)) : Math.round(duration * FPS)

  const out = join(OUT_DIR, format.file)
  const args = [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17',
    '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS),
    '-movflags', '+faststart', out,
  ]
  const ff = spawn(ffmpegPath, args, { stdio: ['pipe', 'ignore', 'inherit'] })
  const done = once(ff, 'close')

  let seekMs = 0
  let shotMs = 0
  for (let i = 0; i < total; i++) {
    const t = i / FPS
    const a = performance.now()
    await page.evaluate((time) => window.__seek(time), t)
    const b = performance.now()
    const frame = await page.screenshot({
      type: 'jpeg',
      quality: 94,
      optimizeForSpeed: true,
      captureBeyondViewport: false,
      clip: { x: 0, y: 0, width: format.width, height: format.height },
    })
    const c = performance.now()
    seekMs += b - a
    shotMs += c - b
    if (!ff.stdin.write(frame)) await once(ff.stdin, 'drain')
    if (i % 60 === 0) process.stdout.write(`  ${format.key}: frame ${i}/${total} (${t.toFixed(1)}s)\n`)
  }
  console.log(`  timing: seek ${(seekMs / total).toFixed(0)} ms, shot ${(shotMs / total).toFixed(0)} ms per frame`)

  ff.stdin.end()
  const [code] = await done
  if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`)

  if (!LIMIT) {
    await page.evaluate((time) => window.__seek(time), format.posterAt)
    await page.screenshot({ path: join(OUT_DIR, format.poster) })
  }

  const mb = (statSync(out).size / 1048576).toFixed(1)
  console.log(`✓ ${format.file}  ${format.width}×${format.height}  ${total} frames  ${mb} MB`)
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true })
  const server = await serve()
  const browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text'],
  })

  try {
    const page = await browser.newPage()
    const only = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1]
    const formats = only ? FORMATS.filter((f) => f.key === only) : FORMATS
    for (const format of formats) await render(page, format)
  } finally {
    await browser.close()
    server.close()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
