import type { Values } from '../gestures/effects'

export const bpmOf = (bpm: number) =>
  Math.max(40, Math.min(240, Math.round(bpm) || 120))
export function tapTempo(taps: number[], now: number) {
  if (now - taps.at(-1)! > 1800) taps.length = 0
  taps.push(now)
  if (taps.length > 6) taps.shift()
  return taps.length < 2
    ? undefined
    : bpmOf((60000 * (taps.length - 1)) / (now - taps[0]))
}

export function peaks(samples: Float32Array, count: number) {
  const step = samples.length / count
  return Array.from({ length: count }, (_, i) => {
    let max = 0
    for (
      let n = Math.floor(i * step);
      n < (i + 1) * step && n < samples.length;
      n += Math.max(1, Math.floor(step / 256))
    )
      max = Math.max(max, Math.abs(samples[n]))
    return max
  })
}

export function smooth(
  param: AudioParam,
  target: number,
  time: number,
  tau = 0.018,
) {
  if (typeof param.cancelAndHoldAtTime === 'function')
    param.cancelAndHoldAtTime(time)
  else {
    const value = param.value
    param.cancelScheduledValues(time)
    param.setValueAtTime(value, time)
  }
  param.setTargetAtTime(target, time, tau)
}

export class Track {
  private source?: AudioBufferSourceNode
  private slice?: AudioBufferSourceNode
  private startTime = 0
  private input: GainNode
  private original: GainNode
  private output: GainNode
  private filtered: GainNode
  private filter: BiquadFilterNode
  private echo: DelayNode
  private echoLevel: GainNode
  private roomLevel: GainNode
  private repeats = false
  private bpm = 120
  private repeatLevel?: GainNode
  private nodes: AudioNode[] = []
  constructor(
    private ctx: AudioContext,
    destination: AudioNode,
    readonly buffer: AudioBuffer,
    private ended: () => void,
  ) {
    const gain = (n: number) => {
      const node = ctx.createGain()
      node.gain.value = n
      this.nodes.push(node)
      return node
    }
    this.input = gain(1)
    this.original = gain(1)
    this.filtered = gain(0)
    this.output = gain(0)
    this.output.connect(destination)
    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.frequency.value = 20000
    this.filter.Q.value = 0
    const bypass = gain(1)
    this.bypass = bypass
    const feed = gain(1)
    this.original.connect(this.input)
    this.input.connect(bypass).connect(feed)
    this.input.connect(this.filter).connect(this.filtered).connect(feed)
    feed.connect(this.output)
    this.echo = ctx.createDelay(2)
    this.echo.delayTime.value = 0.5
    this.echoLevel = gain(0)
    feed.connect(this.echo).connect(this.echoLevel).connect(this.output)
    this.echo.connect(gain(0.32)).connect(this.echo)
    const room = ctx.createConvolver()
    const impulse = ctx.createBuffer(
      2,
      Math.round(ctx.sampleRate * 1.35),
      ctx.sampleRate,
    )
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c)
      for (let i = 0; i < data.length; i++)
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2.5
    }
    room.buffer = impulse
    this.roomLevel = gain(0)
    feed.connect(room).connect(this.roomLevel).connect(this.output)
    this.nodes.push(this.echo, room, this.filter)
  }
  private bypass: GainNode
  private volume = 0.55
  setVolume(value: number) {
    this.volume = value
    if (this.source) smooth(this.output.gain, value, this.ctx.currentTime)
  }
  setLoop(value: boolean) {
    this.repeats = value
    if (this.source) this.source.loop = value
  }
  setTempo(value: number) {
    this.bpm = bpmOf(value)
    smooth(this.echo.delayTime, 60 / this.bpm, this.ctx.currentTime, 0.045)
    this.release()
  }
  get playing() {
    return !!this.source
  }
  get position() {
    const elapsed = this.ctx.currentTime - this.startTime
    return this.source ? elapsed % this.buffer.duration : 0
  }
  play() {
    if (this.source) return
    const source = this.ctx.createBufferSource()
    source.buffer = this.buffer
    source.loop = this.repeats
    source.connect(this.original)
    this.startTime = this.ctx.currentTime
    source.onended = () => {
      if (this.source === source) {
        this.stop()
        this.ended()
      }
    }
    this.source = source
    smooth(this.output.gain, this.volume, this.startTime, 0.006)
    source.start()
  }
  stop() {
    const now = this.ctx.currentTime
    smooth(this.output.gain, 0, now, 0.004)
    this.release()
    if (this.source) {
      this.source.onended = null
      this.source.stop(now + 0.03)
      this.source = undefined
    }
  }
  private release() {
    if (!this.slice) return
    const now = this.ctx.currentTime
    smooth(this.original.gain, 1, now, 0.007)
    const level = this.repeatLevel!
    smooth(level.gain, 0, now, 0.007)
    this.slice.onended = () => level.disconnect()
    this.slice.stop(now + 0.05)
    this.slice = undefined
  }
  private repeat(amount: number) {
    if (!this.source || amount <= 0.015) return this.release()
    const now = this.ctx.currentTime
    if (!this.slice) {
      // Keep the main transport running underneath a repeating sixteenth.
      const slice = this.ctx.createBufferSource()
      slice.buffer = makeSlice(this.ctx, this.buffer, this.position, this.bpm)
      slice.loop = true
      const level = this.ctx.createGain()
      level.gain.value = 0
      slice.connect(level).connect(this.input)
      slice.start(now)
      this.slice = slice
      this.repeatLevel = level
    }
    smooth(this.original.gain, 1 - amount, now, 0.007)
    smooth(this.repeatLevel!.gain, amount, now, 0.007)
  }
  apply(fx: Values) {
    const now = this.ctx.currentTime
    const mix = Math.min(1, (fx.filter + fx.resonance) * 12)
    smooth(this.bypass.gain, 1 - mix, now)
    smooth(this.filtered.gain, mix, now)
    smooth(
      this.filter.frequency,
      Math.min(20000, this.ctx.sampleRate * 0.45) * 0.014 ** fx.filter,
      now,
    )
    smooth(this.filter.Q, fx.resonance * 12, now)
    smooth(this.roomLevel.gain, fx.reverb * 0.8, now)
    smooth(this.echoLevel.gain, fx.delay * 0.55, now)
    this.repeat(fx.stutter)
  }
  dispose() {
    this.stop()
    for (const node of this.nodes) node.disconnect()
  }
}

// A short fade on each side prevents clicks at arbitrary loop boundaries.
function makeSlice(
  ctx: AudioContext,
  buffer: AudioBuffer,
  position: number,
  bpm: number,
) {
  const n = Math.min(buffer.length, Math.round((buffer.sampleRate * 15) / bpm))
  const start = Math.min(
    Math.floor(position * buffer.sampleRate),
    buffer.length - n,
  )
  const result = ctx.createBuffer(buffer.numberOfChannels, n, buffer.sampleRate)
  const fade = Math.min(
    Math.floor(n / 2),
    Math.round(buffer.sampleRate * 0.003),
  )
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = result.getChannelData(c)
    buffer.copyFromChannel(data, c, start)
    for (let i = 0; i < fade; i++) {
      data[i] *= i / fade
      data[n - i - 1] *= i / fade
    }
  }
  return result
}
