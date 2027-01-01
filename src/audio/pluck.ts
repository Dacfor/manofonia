import { frequency } from '../instruments/theremin'
import type { Stroke } from '../instruments/strikes'

// Karplus–Strong: excite a short delay line with noise, low-pass each return.
// One trip round the loop must last exactly one period of the note: a whole
// number of samples, half a sample from the averaging low-pass and the rest
// from a first-order all-pass, which delays without changing the loudness.
// Without that fraction the top strings were up to a tenth of a semitone off.
export function stringWave(rate: number, midi: number) {
  const hz = frequency(midi)
  const loop = rate / hz - 0.5
  const period = Math.max(2, Math.floor(loop - 0.1))
  const delay = loop - period
  const half = (Math.PI * hz) / rate
  const c = Math.sin((1 - delay) * half) / Math.sin((1 + delay) * half)
  const data = new Float32Array(Math.floor(rate * 1.65))
  for (let i = 0; i < period; i++) data[i] = Math.random() * 2 - 1
  let damped = 0
  for (let i = period; i < data.length; i++) {
    const k = i - period
    const input = 0.994 * (data[k] + (k ? data[k - 1] : 0)) * 0.5
    data[i] = c * (input - data[i - 1]) + damped
    damped = input
  }
  // The all-pass may overshoot the ±1 excitation for a few samples.
  const peak = data.reduce((top, s) => Math.max(top, Math.abs(s)), 0)
  return data.map((s) => s / peak)
}

export class Strings {
  private cache = new Map<number, AudioBuffer>()
  private bus?: GainNode
  constructor(
    private ctx: AudioContext,
    private output: GainNode,
  ) {}
  stop() {
    if (!this.bus) return
    const bus = this.bus
    this.bus = undefined
    bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.018)
    setTimeout(() => bus.disconnect(), 140)
  }
  strike(notes: number[], stroke: Stroke, level: number) {
    this.stop()
    const ctx = this.ctx
    const bus = (this.bus = ctx.createGain())
    bus.gain.value = level * stroke.velocity * 0.55
    bus.connect(this.output)
    const order = stroke.direction === 1 ? notes : [...notes].reverse()
    const buffers = order.map((midi) => {
      if (!this.cache.has(midi)) {
        const wave = stringWave(ctx.sampleRate, midi)
        const buffer = ctx.createBuffer(1, wave.length, ctx.sampleRate)
        buffer.getChannelData(0).set(wave)
        this.cache.set(midi, buffer)
      }
      return this.cache.get(midi)!
    })
    const start = ctx.currentTime
    buffers.forEach((buffer, i) => {
      const source = ctx.createBufferSource(),
        amp = ctx.createGain()
      source.buffer = buffer
      const t = start + i * (0.017 - 0.011 * stroke.velocity)
      amp.gain.setValueAtTime(0, t)
      amp.gain.linearRampToValueAtTime(1, t + 0.002)
      amp.gain.exponentialRampToValueAtTime(0.001, t + 1.6)
      source.connect(amp).connect(bus)
      source.start(t)
      source.onended = () => amp.disconnect()
    })
  }
}
