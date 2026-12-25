/**
 * Canvas renderer for share cards: Week, Wrapped, Focus Pledge and Offline Receipt.
 * Everything is drawn locally with the 2D canvas — no images, no network.
 */
import { translate, type Locale, type MessageKey, type TranslateVars } from '../i18n'
import { formatHours, longDate, todayKey, weekdayInitials } from './date'
import { formatBytes, weekNumber, type WrappedStats } from './stats'
import { isNativeAndroid, nativeShareFile } from './native'

export type ShareMode = 'week' | 'year' | 'pledge' | 'receipt'

export interface ShareCardInput {
  mode: ShareMode
  locale: Locale
  profileName: string
  stats?: WrappedStats
  totals: { tasks: number; habits: number; notes: number; sessions: number }
  storageBytes: number
  pledgeMinutes: number
  pledgeTitle: string
}

const GOLD = '#D8B46A'
const GOLD_BRIGHT = '#EBD198'
const CREAM = '#F4EFE6'
const MUTED = '#89A19C'
const DIM = '#7C948F'

const font = (
  ctx: CanvasRenderingContext2D,
  weight: number,
  size: number,
  family: 'sans' | 'mono' = 'sans',
): void => {
  ctx.font = `${weight} ${size}px ${family === 'mono' ? '"JetBrains Mono", ui-monospace, monospace' : '"Plus Jakarta Sans", sans-serif'}`
}

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void => {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

const spacedWidth = (ctx: CanvasRenderingContext2D, text: string, spacing: number): number => {
  let width = 0
  for (const char of text) width += ctx.measureText(char).width + spacing
  return Math.max(0, width - spacing)
}

const spacedText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: 'left' | 'center' | 'right' = 'left',
): number => {
  const width = spacedWidth(ctx, text, spacing)
  let cursor = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x
  const previous = ctx.textAlign
  ctx.textAlign = 'left'
  for (const char of text) {
    ctx.fillText(char, cursor, y)
    cursor += ctx.measureText(char).width + spacing
  }
  ctx.textAlign = previous
  return width
}

const wrapLines = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  words.forEach((word) => {
    const candidate = line ? `${line} ${word}` : word
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  })
  if (line) lines.push(line)
  return lines
}

/** The Art Deco M emblem from the app logo, drawn as vector strokes. */
const drawLogoMark = (ctx: CanvasRenderingContext2D, x: number, y: number, height: number): void => {
  const scale = height / 56
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.lineJoin = 'miter'
  ctx.lineCap = 'butt'
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 8.5
  ctx.beginPath()
  ctx.moveTo(9.5, 45)
  ctx.lineTo(9.5, 13.5)
  ctx.lineTo(24, 32.5)
  ctx.lineTo(38.5, 13.5)
  ctx.lineTo(38.5, 45)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(244,239,230,0.42)'
  ctx.lineWidth = 1.1
  ctx.beginPath()
  ctx.moveTo(9.5, 17)
  ctx.lineTo(9.5, 42)
  ctx.moveTo(38.5, 17)
  ctx.lineTo(38.5, 42)
  ctx.stroke()
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(4, 48.5)
  ctx.lineTo(15, 48.5)
  ctx.moveTo(33, 48.5)
  ctx.lineTo(44, 48.5)
  ctx.stroke()
  ctx.lineWidth = 1.6
  ctx.globalAlpha = 0.7
  ctx.beginPath()
  ctx.moveTo(6.5, 52)
  ctx.lineTo(15, 52)
  ctx.moveTo(33, 52)
  ctx.lineTo(41.5, 52)
  ctx.stroke()
  ctx.restore()
}

const paintBackdrop = (ctx: CanvasRenderingContext2D, w: number, h: number): void => {
  const base = ctx.createLinearGradient(0, 0, w, h)
  base.addColorStop(0, '#10251F')
  base.addColorStop(0.5, '#0B1917')
  base.addColorStop(1, '#06100E')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)

  const glow = ctx.createRadialGradient(w * 0.86, h * 0.06, 0, w * 0.86, h * 0.06, w * 0.9)
  glow.addColorStop(0, 'rgba(216,180,106,0.17)')
  glow.addColorStop(0.55, 'rgba(216,180,106,0.035)')
  glow.addColorStop(1, 'rgba(216,180,106,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = 'rgba(216,180,106,0.045)'
  ctx.lineWidth = 1
  for (let x = 90; x < w; x += 90) {
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, h)
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(216,180,106,0.55)'
  ctx.lineWidth = 2
  roundRect(ctx, 34, 34, w - 68, h - 68, 26)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(216,180,106,0.16)'
  ctx.lineWidth = 1
  roundRect(ctx, 48, 48, w - 96, h - 96, 18)
  ctx.stroke()
}

const drawBrandRow = (ctx: CanvasRenderingContext2D, w: number, rightLabel: string): void => {
  drawLogoMark(ctx, 96, 92, 46)
  ctx.fillStyle = CREAM
  font(ctx, 700, 24)
  spacedText(ctx, 'MONOLITH', 148, 126, 7.5)
  ctx.fillStyle = MUTED
  font(ctx, 500, 15, 'mono')
  spacedText(ctx, rightLabel, w - 96, 124, 2, 'right')
}

const drawFooter = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  locale: Locale,
  profileName: string,
  t: (key: MessageKey, vars?: TranslateVars) => string,
): void => {
  ctx.strokeStyle = 'rgba(216,180,106,0.22)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(96, h - 150)
  ctx.lineTo(w - 96, h - 150)
  ctx.stroke()

  ctx.fillStyle = MUTED
  font(ctx, 500, 17)
  ctx.textAlign = 'left'
  ctx.fillText(t('share.footer'), 96, h - 104)

  ctx.fillStyle = DIM
  font(ctx, 500, 14, 'mono')
  ctx.textAlign = 'left'
  const offline = t('share.offline').toUpperCase()
  spacedText(ctx, offline, 96, h - 78, 1.6)

  if (profileName) {
    ctx.fillStyle = GOLD
    font(ctx, 500, 16)
    ctx.textAlign = 'right'
    ctx.fillText(t('share.forName', { name: profileName }), w - 96, h - 104)
  }
  ctx.fillStyle = DIM
  font(ctx, 500, 13, 'mono')
  ctx.textAlign = 'right'
  spacedText(ctx, longDate(todayKey(), locale).toUpperCase(), w - 96, h - 78, 1.2, 'right')
  ctx.textAlign = 'left'
}

const heatColor = (level: 0 | 1 | 2, rest: boolean): string => {
  if (level === 2) return GOLD
  if (level === 1) return rest ? 'rgba(216,180,106,0.42)' : 'rgba(216,180,106,0.46)'
  return rest ? 'rgba(137,161,156,0.22)' : 'rgba(137,161,156,0.12)'
}

const drawPeriodCard = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  input: ShareCardInput,
  stats: WrappedStats,
  t: (key: MessageKey, vars?: TranslateVars) => string,
): void => {
  const { locale, profileName, mode } = input
  paintBackdrop(ctx, w, h)
  const tag =
    mode === 'week'
      ? t('share.weekLabel', { week: weekNumber(new Date()), year: stats.year })
      : t('share.wrappedLabel', { year: stats.year })
  drawBrandRow(ctx, w, tag)

  // Eyebrow
  ctx.fillStyle = GOLD
  font(ctx, 600, 16, 'mono')
  spacedText(ctx, t(mode === 'week' ? 'share.eyebrowWeek' : 'share.eyebrowYear'), 96, 244, 3.6)

  // Hero: deep work hours
  ctx.fillStyle = CREAM
  font(ctx, 700, 160)
  ctx.textAlign = 'left'
  const heroValue = `${formatHours(stats.focusMinutes)}h`
  ctx.fillText(heroValue, 92, 398)
  const heroWidth = ctx.measureText(heroValue).width

  ctx.fillStyle = MUTED
  font(ctx, 600, 22)
  ctx.fillText(t('share.heroDeepWork'), 96, 442)
  ctx.fillStyle = DIM
  font(ctx, 500, 16, 'mono')
  ctx.fillText(
    t('share.heroSessions', { sessions: t('share.sessionsCount', { count: stats.focusSessions }) }),
    96,
    470,
  )

  // Best streak seal on the right
  const ringCx = w - 204
  const ringCy = 342
  const ringR = 86
  ctx.strokeStyle = 'rgba(216,180,106,0.75)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(216,180,106,0.25)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(ringCx, ringCy, ringR - 9, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = MUTED
  font(ctx, 600, 11.5, 'mono')
  ctx.textAlign = 'center'
  spacedText(ctx, t('share.bestStreak').toUpperCase(), ringCx, ringCy - 24, 1.6, 'center')
  ctx.fillStyle = CREAM
  font(ctx, 500, 48, 'mono')
  ctx.fillText(`${stats.bestStreak}d`, ringCx, ringCy + 26)
  ctx.fillStyle = DIM
  font(ctx, 500, 10, 'mono')
  spacedText(ctx, t('share.dayUnit').toUpperCase(), ringCx, ringCy + 48, 2, 'center')
  ctx.textAlign = 'left'
  void heroWidth

  // Heatmap
  if (mode === 'year') {
    const cell = 14
    const gap = 3
    const gridW = 53 * cell + 52 * gap
    const x0 = 96 + Math.floor((w - 192 - gridW) / 2)
    const y0 = 548
    stats.yearGrid.forEach((entry, index) => {
      const col = Math.floor(index / 7)
      const row = index % 7
      const x = x0 + col * (cell + gap)
      const y = y0 + row * (cell + gap)
      ctx.fillStyle = entry.future ? 'rgba(137,161,156,0.05)' : heatColor(entry.level, entry.rest)
      roundRect(ctx, x, y, cell, cell, 3)
      ctx.fill()
    })
    ctx.fillStyle = DIM
    font(ctx, 500, 12, 'mono')
    ctx.textAlign = 'left'
    spacedText(ctx, t('share.heatmapLegend').toUpperCase(), 96, y0 + 7 * (cell + gap) + 34, 2)
    ctx.textAlign = 'right'
    const range = `${stats.startKey} → ${stats.endKey}`
    ctx.fillText(range, w - 96, y0 + 7 * (cell + gap) + 34)
    ctx.textAlign = 'left'
  } else {
    const initials = weekdayInitials(locale)
    const size = 92
    const gap = 24
    const total = 7 * size + 6 * gap
    const x0 = 96 + Math.floor((w - 192 - total) / 2)
    const y0 = 540
    stats.weekCells.forEach((entry, index) => {
      const x = x0 + index * (size + gap)
      ctx.fillStyle = entry.future ? 'rgba(137,161,156,0.06)' : heatColor(entry.level, entry.rest)
      roundRect(ctx, x, y0, size, size, 14)
      ctx.fill()
      if (entry.level === 2 && !entry.future) {
        ctx.fillStyle = 'rgba(11,25,23,0.78)'
        font(ctx, 700, 30)
        ctx.textAlign = 'center'
        ctx.fillText('✓', x + size / 2, y0 + size / 2 + 11)
      } else if (entry.level === 1 && !entry.future) {
        ctx.fillStyle = 'rgba(11,25,23,0.6)'
        ctx.beginPath()
        ctx.arc(x + size / 2, y0 + size / 2, 8, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = entry.date === todayKey() ? GOLD : DIM
      font(ctx, 600, 13, 'mono')
      ctx.textAlign = 'center'
      spacedText(ctx, initials[index], x + size / 2, y0 + size + 30, 1.2, 'center')
    })
    ctx.textAlign = 'left'
  }

  // Divider
  const dividerY = mode === 'year' ? 748 : 736
  ctx.strokeStyle = 'rgba(216,180,106,0.22)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(96, dividerY)
  ctx.lineTo(w - 96, dividerY)
  ctx.stroke()

  // Stats row
  const statItems: Array<{ value: string; label: string }> = [
    { value: String(stats.tasksClosed), label: t('share.tasksClosed') },
    { value: String(stats.habitCompletions), label: t('share.habitsDone') },
    { value: String(stats.activeDays), label: t('share.activeDays') },
    { value: `${Math.round(stats.consistency * 100)}%`, label: t('share.consistency') },
  ]
  const colW = (w - 192) / 4
  const statY = dividerY + 86
  statItems.forEach((item, index) => {
    const x = 96 + index * colW
    ctx.fillStyle = index === 0 ? GOLD_BRIGHT : CREAM
    font(ctx, 500, 54, 'mono')
    ctx.textAlign = 'left'
    ctx.fillText(item.value, x, statY)
    ctx.fillStyle = MUTED
    font(ctx, 600, 12.5)
    const lines = wrapLines(ctx, item.label.toUpperCase(), colW - 22)
    lines.slice(0, 2).forEach((line, lineIndex) => {
      spacedText(ctx, line, x, statY + 32 + lineIndex * 19, 0.9)
    })
  })

  // Secondary facts
  const facts: string[] = []
  if (stats.topHabit) facts.push(t('share.topHabit', { name: stats.topHabit }))
  if (stats.moodAvg !== null) facts.push(t('share.moodAvg', { value: stats.moodAvg.toFixed(1) }))
  if (facts.length > 0) {
    ctx.fillStyle = MUTED
    font(ctx, 500, 20)
    const lines = wrapLines(ctx, facts.join('   ·   '), w - 192)
    lines.slice(0, 2).forEach((line, index) => {
      ctx.fillText(line, 96, statY + 124 + index * 30)
    })
  }

  drawFooter(ctx, w, h, locale, profileName, t)
}

const drawPledgeCard = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  input: ShareCardInput,
  t: (key: MessageKey, vars?: TranslateVars) => string,
): void => {
  const { locale, profileName } = input
  paintBackdrop(ctx, w, h)
  drawBrandRow(ctx, w, t('share.pledgeTag'))

  // Seal
  const cx = w / 2
  const cy = 330
  ctx.strokeStyle = 'rgba(216,180,106,0.8)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(cx, cy, 126, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(216,180,106,0.28)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(cx, cy, 112, 0, Math.PI * 2)
  ctx.stroke()
  // tiny tick marks around the seal
  ctx.strokeStyle = 'rgba(216,180,106,0.55)'
  for (let i = 0; i < 36; i += 1) {
    const angle = (i / 36) * Math.PI * 2
    const inner = i % 3 === 0 ? 99 : 103
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner)
    ctx.lineTo(cx + Math.cos(angle) * 108, cy + Math.sin(angle) * 108)
    ctx.stroke()
  }
  drawLogoMark(ctx, cx - 38, cy - 49, 98)

  // Eyebrow
  ctx.fillStyle = GOLD
  font(ctx, 600, 16, 'mono')
  spacedText(ctx, t('share.pledgeEyebrow'), cx, 540, 4, 'center')

  // Pledge sentence
  ctx.fillStyle = CREAM
  font(ctx, 600, 62)
  const line = t('share.pledgeLine', {
    minutes: input.pledgeMinutes,
    title: input.pledgeTitle || t('common.deepWork'),
  })
  const lines = wrapLines(ctx, line, 820)
  const lineHeight = 82
  const startY = 664 - Math.max(0, lines.length - 3) * 20
  ctx.textAlign = 'center'
  lines.forEach((text, index) => {
    ctx.fillText(text, cx, startY + index * lineHeight)
  })

  // Badge
  const badgeY = startY + lines.length * lineHeight + 36
  ctx.fillStyle = GOLD
  ctx.fillRect(cx - 34, badgeY, 68, 2)
  ctx.fillStyle = GOLD_BRIGHT
  font(ctx, 600, 17, 'mono')
  spacedText(ctx, t('share.pledgeBadge', { minutes: input.pledgeMinutes }), cx, badgeY + 52, 3, 'center')
  ctx.fillStyle = MUTED
  font(ctx, 500, 16)
  ctx.fillText(longDate(todayKey(), locale), cx, badgeY + 90)
  ctx.textAlign = 'left'

  drawFooter(ctx, w, h, locale, profileName, t)
}

const drawReceiptCard = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  input: ShareCardInput,
  t: (key: MessageKey, vars?: TranslateVars) => string,
  now: Date,
): void => {
  const paper = '#F3EEE3'
  const ink = '#14221F'
  const softInk = '#5B6661'
  const accent = '#8F6F33'

  ctx.fillStyle = '#071210'
  ctx.fillRect(0, 0, w, h)

  const top = 26
  const bottom = h - 26
  ctx.fillStyle = paper
  ctx.fillRect(28, top, w - 56, bottom - top)
  // Scalloped perforation
  ctx.fillStyle = '#071210'
  for (let x = 28; x <= w - 28; x += 30) {
    ctx.beginPath()
    ctx.arc(x, top, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(x, bottom, 9, 0, Math.PI * 2)
    ctx.fill()
  }

  const left = 84
  const right = w - 84
  const cx = w / 2

  ctx.fillStyle = ink
  font(ctx, 700, 28)
  spacedText(ctx, 'MONOLITH', cx, 120, 8, 'center')
  ctx.fillStyle = softInk
  font(ctx, 500, 15, 'mono')
  ctx.fillText(t('receipt.subtitle'), cx, 150)

  const dash = (y: number, width = 2, gap = 8): void => {
    ctx.strokeStyle = ink
    ctx.lineWidth = width
    ctx.setLineDash([gap, gap])
    ctx.beginPath()
    ctx.moveTo(left, y)
    ctx.lineTo(right, y)
    ctx.stroke()
    ctx.setLineDash([])
  }
  dash(184)

  ctx.fillStyle = ink
  font(ctx, 700, 30)
  spacedText(ctx, t('receipt.title'), cx, 246, 4.5, 'center')
  ctx.fillStyle = softInk
  font(ctx, 500, 14, 'mono')
  const stamp = `${todayKey()} · ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  spacedText(ctx, stamp, cx, 276, 1.4, 'center')
  dash(304)

  const rows: Array<[string, string, boolean?]> = [
    [t('receipt.network'), '0', true],
    [t('receipt.trackers'), '0', true],
    [t('receipt.accounts'), '0', true],
    [t('receipt.cloud'), '0', true],
    [t('receipt.ai'), '0', true],
    [t('receipt.tasks'), String(input.totals.tasks)],
    [t('receipt.habits'), String(input.totals.habits)],
    [t('receipt.notes'), String(input.totals.notes)],
    [t('receipt.sessions'), String(input.totals.sessions)],
    [t('receipt.storage'), formatBytes(input.storageBytes)],
  ]
  let y = 360
  rows.forEach(([label, value, zero], index) => {
    if (index === 5) {
      dash(y - 34, 1, 5)
      y += 18
    }
    ctx.fillStyle = ink
    font(ctx, 500, 18)
    ctx.textAlign = 'left'
    ctx.fillText(label, left, y)
    ctx.textAlign = 'right'
    font(ctx, zero ? 700 : 500, 20, 'mono')
    ctx.fillStyle = zero ? accent : ink
    ctx.fillText(value, right, y)
    ctx.textAlign = 'left'
    // dotted leader
    ctx.strokeStyle = 'rgba(20,34,31,0.25)'
    ctx.lineWidth = 1
    ctx.setLineDash([2, 6])
    const labelWidth = ctx.measureText(label).width
    void labelWidth
    y += 48
  })

  dash(y - 8, 2, 7)
  y += 40
  ctx.fillStyle = ink
  font(ctx, 700, 22)
  ctx.textAlign = 'left'
  ctx.fillText(t('receipt.total'), left, y)
  ctx.fillStyle = accent
  font(ctx, 700, 26, 'mono')
  ctx.textAlign = 'right'
  ctx.fillText(t('receipt.totalValue'), right, y)
  ctx.textAlign = 'left'

  y += 44
  ctx.fillStyle = softInk
  font(ctx, 500, 16)
  ctx.textAlign = 'center'
  ctx.fillText(t('receipt.thanks'), cx, y)
  ctx.textAlign = 'left'

  // Deterministic barcode
  y += 34
  const seed = `${todayKey()}-${input.totals.tasks}-${input.totals.habits}-${input.totals.notes}-${input.totals.sessions}`
  let hash = 7
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  let barX = left
  ctx.fillStyle = ink
  while (barX < right) {
    hash = (hash * 1664525 + 1013904223) >>> 0
    const barW = 2 + (hash % 4)
    const space = 2 + ((hash >>> 3) % 4)
    if (barX + barW > right) break
    ctx.fillRect(barX, y, barW, 72)
    barX += barW + space
  }
  ctx.fillStyle = ink
  font(ctx, 500, 13, 'mono')
  spacedText(ctx, `MONOLITH · ${todayKey().replace(/-/g, '')} · 0 NET`, cx, y + 100, 1.6, 'center')

  ctx.fillStyle = softInk
  font(ctx, 500, 13, 'mono')
  spacedText(ctx, t('receipt.footer'), cx, bottom - 34, 1.2, 'center')
}

const waitFonts = async (): Promise<void> => {
  try {
    await document.fonts.ready
    await Promise.all([
      document.fonts.load('700 160px "Plus Jakarta Sans"'),
      document.fonts.load('600 62px "Plus Jakarta Sans"'),
      document.fonts.load('500 18px "JetBrains Mono"'),
      document.fonts.load('700 28px "JetBrains Mono"'),
    ])
  } catch {
    /* fonts unavailable — system fallback still renders cleanly */
  }
}

export async function renderShareImage(input: ShareCardInput): Promise<{ dataUrl: string; filename: string }> {
  await waitFonts()
  const receipt = input.mode === 'receipt'
  const width = receipt ? 900 : 1080
  const height = receipt ? 1460 : 1350
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  const t = (key: MessageKey, vars?: TranslateVars): string => translate(input.locale, key, vars)
  const now = new Date()

  if (input.mode === 'receipt') {
    drawReceiptCard(ctx, width, height, input, t, now)
  } else if (input.mode === 'pledge') {
    drawPledgeCard(ctx, width, height, input, t)
  } else if (input.stats) {
    drawPeriodCard(ctx, width, height, input, input.stats, t)
  }

  const week = weekNumber(now)
  let filename = 'monolith-share.png'
  if (input.mode === 'week') filename = `monolith-week-${input.stats?.year ?? now.getFullYear()}-w${week}.png`
  else if (input.mode === 'year') filename = `monolith-wrapped-${input.stats?.year ?? now.getFullYear()}.png`
  else if (input.mode === 'pledge') filename = `monolith-pledge-${input.pledgeMinutes}m.png`
  else if (input.mode === 'receipt') filename = `monolith-offline-receipt-${todayKey()}.png`

  return { dataUrl: canvas.toDataURL('image/png'), filename }
}

export type ShareExportResult = 'shared' | 'downloaded' | 'cancelled' | 'failed'

/** Native Android share sheet → Web Share API → file download fallback. */
export async function exportShareImage(
  dataUrl: string,
  filename: string,
  text: string,
): Promise<ShareExportResult> {
  if (isNativeAndroid()) {
    const comma = dataUrl.indexOf(',')
    const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
    const shared = await nativeShareFile(base64, filename, 'image/png', text)
    if (shared) return 'shared'
  }
  try {
    const response = await fetch(dataUrl)
    const blob = await response.blob()
    const file = new File([blob], filename, { type: 'image/png' })
    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text, title: 'MONOLITH' })
        return 'shared'
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      }
    }
  } catch {
    /* fall back to download */
  }
  try {
    const anchor = document.createElement('a')
    anchor.href = dataUrl
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    return 'downloaded'
  } catch {
    return 'failed'
  }
}
