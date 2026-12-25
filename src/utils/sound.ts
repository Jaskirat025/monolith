/**
 * Zero-asset audio: a small Web Audio synthesizer for the focus chime.
 * The AudioContext is created lazily and resumed by the first user gesture.
 */

let context: AudioContext | null = null

export const getAudioContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null
  const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return null
  if (!context) context = new AudioCtor()
  return context
}

/** Call from a tap handler so the first chime is never blocked. */
export const primeAudio = (): void => {
  const ctx = getAudioContext()
  if (ctx && ctx.state === 'suspended') void ctx.resume()
}

const tone = (ctx: AudioContext, frequency: number, start: number, duration: number, gain: number): void => {
  const oscillator = ctx.createOscillator()
  const envelope = ctx.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.value = frequency
  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.exponentialRampToValueAtTime(gain, start + 0.02)
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(envelope)
  envelope.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.05)
}

export type ChimeKind = 'complete' | 'streak' | 'tap'

/** A soft, architectural three-note chime â€” no audio files shipped. */
export const playChime = (kind: ChimeKind = 'complete'): void => {
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return
  }
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  const now = ctx.currentTime + 0.02

  if (kind === 'tap') {
    tone(ctx, 880, now, 0.12, 0.025)
    return
  }

  const notes = kind === 'streak' ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 739.99, 880]
  notes.forEach((frequency, index) => {
    tone(ctx, frequency, now + index * 0.13, 1.4, 0.05)
  })
}
