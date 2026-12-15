let ac: AudioContext | null = null
let noise: AudioBuffer | null = null
let lastScratch = 0

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ac) {
    const w = window as unknown as { webkitAudioContext?: typeof AudioContext }
    const Ctor = window.AudioContext ?? w.webkitAudioContext
    if (!Ctor) return null
    ac = new Ctor()
  }
  if (ac.state === 'suspended') void ac.resume()
  return ac
}

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noise) return noise
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return noise
}

function noiseBurst(ctx: AudioContext, opts: { freq: number, q: number, dur: number, gain: number, type?: BiquadFilterType }) {
  const t = ctx.currentTime
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  const f = ctx.createBiquadFilter()
  f.type = opts.type ?? 'bandpass'
  f.frequency.value = opts.freq
  f.Q.value = opts.q
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(opts.gain, t + Math.min(0.02, opts.dur / 3))
  g.gain.exponentialRampToValueAtTime(0.0001, t + opts.dur)
  src.connect(f).connect(g).connect(ctx.destination)
  src.start(t, Math.random() * 0.5)
  src.stop(t + opts.dur + 0.02)
}

function bell(ctx: AudioContext, base: number, at: number, gain: number) {
  for (const [ratio, amp, decay] of [[1, 1, 2.6], [2.76, 0.45, 1.6], [5.4, 0.25, 0.9], [8.93, 0.12, 0.5]] as const) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = base * ratio
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(gain * amp, at + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay)
    o.connect(g).connect(ctx.destination)
    o.start(at)
    o.stop(at + decay + 0.05)
  }
}

export function useSound() {
  const { state } = useGame()
  const on = () => state.value.soundOn

  return {
    scratch() {
      if (!on()) return
      const now = performance.now()
      if (now - lastScratch < 70) return
      lastScratch = now
      const ctx = audio()
      if (ctx) noiseBurst(ctx, { freq: 1800 + Math.random() * 1600, q: 0.9, dur: 0.08, gain: 0.09 })
    },
    powder() {
      if (!on()) return
      const ctx = audio()
      if (ctx) noiseBurst(ctx, { freq: 900, q: 0.4, dur: 0.6, gain: 0.12, type: 'lowpass' })
    },
    reveal() {
      if (!on()) return
      const ctx = audio()
      if (!ctx) return
      bell(ctx, 392, ctx.currentTime, 0.16)
      bell(ctx, 523.25, ctx.currentTime + 0.35, 0.12)
    },
    tap() {
      if (!on()) return
      const ctx = audio()
      if (ctx) noiseBurst(ctx, { freq: 400, q: 2, dur: 0.07, gain: 0.08 })
    },
    unlock() { audio() },
  }
}
