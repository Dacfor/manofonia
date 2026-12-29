import type { Pad } from '../instruments/drums'
export class Percussion {
  private noise?: AudioBuffer
  constructor(
    private ctx: AudioContext,
    private output: GainNode,
  ) {}
  hit(pad: Pad, level: number) {
    const ctx = this.ctx,
      start = ctx.currentTime
    const envelope = (peak: number, duration: number, offset = 0) => {
      const gain = ctx.createGain(),
        t = start + offset
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(
        Math.max(0.0001, peak * level),
        t + 0.002,
      )
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      gain.connect(this.output)
      return gain
    }
    if (level <= 0) return
    if (pad === 'kick' || pad === 'snare') {
      const kick = pad === 'kick',
        osc = ctx.createOscillator()
      osc.frequency.setValueAtTime(kick ? 165 : 230, start)
      osc.frequency.exponentialRampToValueAtTime(kick ? 44 : 155, start + 0.09)
      const amp = envelope(kick ? 1 : 0.46, kick ? 0.52 : 0.2)
      osc.connect(amp)
      osc.start(start)
      osc.stop(start + 0.55)
      osc.onended = () => amp.disconnect()
      if (kick) return
    }
    if (!this.noise) {
      this.noise = ctx.createBuffer(
        1,
        Math.ceil(ctx.sampleRate * 0.4),
        ctx.sampleRate,
      )
      const channel = this.noise.getChannelData(0)
      for (let i = 0; i < channel.length; i++)
        channel[i] = Math.random() * 2 - 1
    }
    for (const offset of pad === 'clap' ? [0, 0.014, 0.028, 0.043] : [0]) {
      const hiss = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter()
      hiss.buffer = this.noise
      filter.type = pad === 'hat' ? 'highpass' : 'bandpass'
      filter.frequency.value =
        pad === 'hat' ? 7200 : pad === 'clap' ? 1250 : 2500
      const duration =
        pad === 'hat' ? 0.105 : pad === 'clap' && offset < 0.04 ? 0.03 : 0.29
      const amp = envelope(pad === 'hat' ? 0.42 : 0.96, duration, offset)
      hiss.connect(filter).connect(amp)
      hiss.start(start + offset, offset, duration)
      hiss.onended = () => amp.disconnect()
    }
  }
}
