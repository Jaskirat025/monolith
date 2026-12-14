#!/usr/bin/env node
/**
 * Capture the app screens for the README.
 *
 *   npm run dev            # in another terminal
 *   npm run screenshots
 *
 * Output: docs/screenshots/{onboarding,today,tasks,habits,notes}.png
 * Uses a fresh browser profile: the app opens on the empty first-run screen,
 * then the sample content is loaded from Settings before capturing the tabs.
 */
import puppeteer from 'puppeteer-core'
import { existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const OUT = join(ROOT, 'docs', 'screenshots')
const URL = process.env.APP_URL || 'http://127.0.0.1:5173'

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean).find((p) => existsSync(p))

if (!CHROME) {
  console.error('Chrome not found. Set CHROME_PATH.')
  process.exit(1)
}

mkdirSync(OUT, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--hide-scrollbars', '--force-color-profile=srgb'],
})

try {
  const page = await browser.newPage()
  page.on('dialog', (dialog) => void dialog.accept())
  await page.setViewport({ width: 480, height: 1000, deviceScaleFactor: 2 })
  await page.goto(URL, { waitUntil: 'networkidle0' })
  await page.evaluate(() => document.fonts.ready)

  // First run: onboarding (pick English explicitly for the README screenshots)
  await page.waitForSelector('.onboarding')
  await new Promise((r) => setTimeout(r, 700))
  await page.evaluate(() => {
    document.querySelector('.language-option[lang="en"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  await new Promise((r) => setTimeout(r, 250))
  await page.type('.onboarding-card input', 'Jaskirat')
  await new Promise((r) => setTimeout(r, 250))
  await page.screenshot({ path: join(OUT, 'onboarding.png') })
  console.log('✓ docs/screenshots/onboarding.png')

  await page.click('.onboarding-submit')
  await page.waitForSelector('.nav')
  await new Promise((r) => setTimeout(r, 700))

  // Load the optional sample content from Settings
  await page.click('button[aria-label="Settings"]')
  await page.waitForSelector('.sheet')
  await new Promise((r) => setTimeout(r, 450))
  await page.evaluate(() => {
    const button = Array.from(document.querySelectorAll('.sheet button')).find((b) =>
      b.textContent?.includes('Load sample data'),
    )
    button?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  await new Promise((r) => setTimeout(r, 900))
  await page.click('.sheet-close')
  await new Promise((r) => setTimeout(r, 500))
  await page.waitForFunction(() => !document.querySelector('[data-sonner-toast]'), { timeout: 10000 })

  const tabs = [
    ['Today', 'today'],
    ['Tasks', 'tasks'],
    ['Habits', 'habits'],
    ['Notes', 'notes'],
  ]

  for (const [label, file] of tabs) {
    await page.evaluate((name) => {
      const buttons = Array.from(document.querySelectorAll('.nav-item'))
      const target = buttons.find((b) => b.textContent?.trim().startsWith(name))
      target?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    }, label)
    await new Promise((r) => setTimeout(r, 900))
    const path = join(OUT, `${file}.png`)
    await page.screenshot({ path })
    console.log(`✓ docs/screenshots/${file}.png`)
  }
} finally {
  await browser.close()
}
