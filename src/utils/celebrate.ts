import confetti from 'canvas-confetti'

const GOLD = ['#D8B46A', '#F4EFE6', '#7A6740', '#B99755']

const reducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/** Restrained single micro-burst — used when the day is fully closed. */
export const celebrate = (): void => {
  if (reducedMotion()) return
  confetti({
    particleCount: 46,
    spread: 58,
    startVelocity: 30,
    gravity: 0.9,
    ticks: 150,
    scalar: 0.82,
    colors: GOLD,
    origin: { x: 0.5, y: 0.62 },
    disableForReducedMotion: true,
  })
}

/** Slightly wider burst reserved for streak milestones. */
export const celebrateMilestone = (): void => {
  if (reducedMotion()) return
  confetti({
    particleCount: 90,
    spread: 90,
    startVelocity: 38,
    gravity: 1,
    ticks: 190,
    scalar: 0.9,
    colors: GOLD,
    origin: { x: 0.5, y: 0.5 },
    disableForReducedMotion: true,
  })
}
