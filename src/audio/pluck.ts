import { frequency } from '../instruments/theremin'
import type { Stroke } from '../instruments/strikes'

// Karplus–Strong: excite a short delay line with noise, low-pass each return.
export function stringWave(rate: number, midi: number) {
  const period = Math.max(2, Math.round(rate / frequency(midi) - 0.5))
  const data = new Float32Array(Math.floor(rate * 1.65))
  for (let i = 0; i < period; i++) data[i] = Math.random() * 2 - 1
  for (let i = period; i < data.length; i++) {
    const k = i - period
    data[i] = 0.994 * (data[k] + (k ? data[k - 1] : 0)) * 0.5
  }
  return data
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
