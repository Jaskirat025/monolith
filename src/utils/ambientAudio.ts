/**
 * Zero-asset procedural ambient soundscapes for Ambient Focus.
 * Everything is synthesized with the Web Audio API: no files, no network.
 */
import { getAudioContext } from './sound'
import type { AmbientSoundId } from './storage'

interface EngineState {
  master: GainNode
  sources: AudioScheduledSourceNode[]
  extraNodes: AudioNode[]
  timers: number[]
}

let state: EngineState | null = null
let currentKind: AmbientSoundId = 'off'
let noiseCache: { brown: AudioBuffer; white: AudioBuffer } | null = null

const MASTER_LEVEL = 0.18

const getNoise = (ctx: AudioContext): { brown: AudioBuffer; white: AudioBuffer } => {
  if (noiseCache) return noiseCache
  const length = ctx.sampleRate * 4
  const brown = ctx.createBuffer(1, length, ctx.sampleRate)
  const white = ctx.createBuffer(1, length, ctx.sampleRate)
  const brownData = brown.getChannelData(0)
  const whiteData = white.getChannelData(0)
  let last = 0
  for (let i = 0; i < length; i += 1) {
    const value = Math.random() * 2 - 1
    whiteData[i] = value * 0.55
    last = (last + 0.02 * value) / 1.02
    brownData[i] = last * 3.2
  }
  noiseCache = { brown, white }
  return noiseCache
}

const loopNoise = (ctx: AudioContext, buffer: AudioBuffer): AudioBufferSourceNode => {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = true
  return source
}

const addLfo = (
  ctx: AudioContext,
  target: AudioParam,
  frequency: number,
  depth: number,
  base: number,
  stateRef: EngineState,
): void => {
  const lfo = ctx.createOscillator()
  const gain = ctx.createGain()
  lfo.frequency.value = frequency
  gain.gain.value = depth
  lfo.connect(gain)
  gain.connect(target)
  target.value = base
  lfo.start()
  stateRef.sources.push(lfo)
}

const build = (ctx: AudioContext, kind: Exclude<AmbientSoundId, 'off'>, next: EngineState): void => {
  const noise = getNoise(ctx)
  const master = next.master
  const now = ctx.currentTime

  if (kind === 'brown') {
    const source = loopNoise(ctx, noise.brown)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 460
    filter.Q.value = 0.4
    const gain = ctx.createGain()
    gain.gain.value = 0.9
    source.connect(filter)
    filter.connect(gain)
    gain.connect(master)
    source.start()
    next.sources.push(source)
    return
  }

  if (kind === 'rain') {
    const hiss = loopNoise(ctx, noise.white)
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1900
    band.Q.value = 0.45
    const hissGain = ctx.createGain()
    hissGain.gain.value = 0.65
    hiss.connect(band)
    band.connect(hissGain)
    hissGain.connect(master)
    addLfo(ctx, hissGain.gain, 0.07, 0.1, 0.65, next)
    hiss.start()
    next.sources.push(hiss)

    const low = loopNoise(ctx, noise.brown)
    const lowFilter = ctx.createBiquadFilter()
    lowFilter.type = 'lowpass'
    lowFilter.frequency.value = 320
    const lowGain = ctx.createGain()
    lowGain.gain.value = 0.75
    low.connect(lowFilter)
    lowFilter.connect(lowGain)
    lowGain.connect(master)
    low.start()
    next.sources.push(low)

    // Distant droplets: tiny filtered noise bursts at irregular intervals.
    const droplets = () => {
      if (!state) return
      const burst = ctx.createBufferSource()
      burst.buffer = noise.white
      const dripFilter = ctx.createBiquadFilter()
      dripFilter.type = 'bandpass'
      dripFilter.frequency.value = 1400 + Math.random() * 2400
      dripFilter.Q.value = 5
      const dripGain = ctx.createGain()
      const start = ctx.currentTime
      const level = 0.08 + Math.random() * 0.12
      dripGain.gain.setValueAtTime(0.0001, start)
      dripGain.gain.exponentialRampToValueAtTime(level, start + 0.01)
      dripGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2)
      burst.connect(dripFilter)
      dripFilter.connect(dripGain)
      dripGain.connect(master)
      burst.start(start, Math.random() * 2, 0.25)
      const id = window.setTimeout(() => {
        try {
          dripGain.disconnect()
          dripFilter.disconnect()
        } catch {
          /* already gone */
        }
        droplets()
      }, 220 + Math.random() * 900)
      state.timers.push(id)
    }
    const firstDrip = window.setTimeout(droplets, 600)
    next.timers.push(firstDrip)
    return
  }

  if (kind === 'fire') {
    const bed = loopNoise(ctx, noise.brown)
    const bedFilter = ctx.createBiquadFilter()
    bedFilter.type = 'lowpass'
    bedFilter.frequency.value = 680
    const bedGain = ctx.createGain()
    bedGain.gain.value = 0.7
    bed.connect(bedFilter)
    bedFilter.connect(bedGain)
    bedGain.connect(master)
    bed.start()
    next.sources.push(bed)

    const crackle = () => {
      if (!state) return
      const burst = ctx.createBufferSource()
      burst.buffer = noise.white
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 900 + Math.random() * 2100
      filter.Q.value = 2.4
      const gain = ctx.createGain()
      const start = ctx.currentTime
      const level = 0.1 + Math.random() * 0.24
      const length = 0.03 + Math.random() * 0.06
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(level, start + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
      burst.connect(filter)
      filter.connect(gain)
      gain.connect(master)
      burst.start(start, Math.random() * 3, length + 0.05)
      const id = window.setTimeout(() => {
        try {
          gain.disconnect()
          filter.disconnect()
        } catch {
          /* already gone */
        }
        crackle()
      }, 70 + Math.random() * 420)
      state.timers.push(id)
    }
    const firstCrackle = window.setTimeout(crackle, 250)
    next.timers.push(firstCrackle)
    return
  }

  // 'drone' — a low architectural pad with a slow breathing filter.
  const tones = [55, 82.5, 110.2]
  tones.forEach((frequency, index) => {
    const osc = ctx.createOscillator()
    osc.type = index === 2 ? 'triangle' : 'sine'
    osc.frequency.value = frequency
    const gain = ctx.createGain()
    gain.gain.value = index === 2 ? 0.12 : 0.32
    osc.connect(gain)
    gain.connect(master)
    osc.start()
    next.sources.push(osc)
  })
  const pad = loopNoise(ctx, noise.brown)
  const padFilter = ctx.createBiquadFilter()
  padFilter.type = 'lowpass'
  padFilter.frequency.value = 300
  padFilter.Q.value = 1.2
  const padGain = ctx.createGain()
  padGain.gain.value = 0.22
  pad.connect(padFilter)
  padFilter.connect(padGain)
  padGain.connect(master)
  pad.start()
  next.sources.push(pad)
  addLfo(ctx, padFilter.frequency, 0.05, 160, 300, next)
  const shimmer = ctx.createOscillator()
  shimmer.type = 'sine'
  shimmer.frequency.value = 220
  const shimmerGain = ctx.createGain()
  shimmerGain.gain.value = 0.035
  shimmer.connect(shimmerGain)
  shimmerGain.connect(master)
  shimmer.start()
  next.sources.push(shimmer)
  void now
}

/** Stops any running soundscape with a short fade, then tears down its graph. */
export const stopAmbientSound = (): void => {
  currentKind = 'off'
  const current = state
  state = null
  if (!current) return
  const ctx = getAudioContext()
  current.timers.forEach((id) => window.clearTimeout(id))
  current.timers = []
  if (!ctx) return
  const now = ctx.currentTime
  try {
    current.master.gain.cancelScheduledValues(now)
    current.master.gain.setValueAtTime(current.master.gain.value, now)
    current.master.gain.linearRampToValueAtTime(0.0001, now + 0.35)
  } catch {
    /* ignore */
  }
  window.setTimeout(() => {
    current.sources.forEach((source) => {
      try {
        source.stop()
      } catch {
        /* not started */
      }
    })
    try {
      current.master.disconnect()
    } catch {
      /* ignore */
    }
  }, 420)
}

/** Starts (or switches to) a procedural soundscape. No-op when kind is 'off'. */
export const startAmbientSound = (kind: AmbientSoundId): void => {
  if (kind === 'off') {
    stopAmbientSound()
    return
  }
  if (kind === currentKind && state) return
  stopAmbientSound()
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  const master = ctx.createGain()
  const now = ctx.currentTime
  master.gain.setValueAtTime(0.0001, now)
  master.gain.linearRampToValueAtTime(MASTER_LEVEL, now + 0.9)
  master.connect(ctx.destination)
  const next: EngineState = { master, sources: [], extraNodes: [], timers: [] }
  state = next
  currentKind = kind
  try {
    build(ctx, kind, next)
  } catch {
    stopAmbientSound()
  }
}

export const currentAmbientSound = (): AmbientSoundId => currentKind
