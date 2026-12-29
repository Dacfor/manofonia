import { smooth } from './track'
import { Ensemble } from './ensemble'
import { Strings } from './pluck'
import { Percussion } from './percussion'
import type { Tone } from '../instruments/keys'

export class Voice {
  private ensemble?: Ensemble
  keys(tones: (Tone | undefined)[], master: number, piano: boolean) {
    if (this.ensemble?.piano !== piano) {
      this.ensemble?.stop()
      this.ensemble = new Ensemble(this.context, this.mix, piano)
    }
    this.ensemble.play(tones, master)
  }
  readonly context = new AudioContext({ latencyHint: 'interactive' })
  private oscillator = this.context.createOscillator()
  private gain = this.context.createGain()
  readonly mix = this.context.createGain()
  readonly drums = new Percussion(this.context, this.mix)
  readonly strings = new Strings(this.context, this.mix)
  readonly output = this.context.createGain()
  private meter?: AnalyserNode
  private bins = new Uint8Array(64)
  spectrum() {
    if (!this.meter) {
      this.meter = this.context.createAnalyser()
      this.meter.fftSize = 128
      this.meter.smoothingTimeConstant = 0.62
      this.output.connect(this.meter)
    }
    this.meter.getByteFrequencyData(this.bins)
    return this.bins
  }
  constructor() {
    this.gain.gain.value = 0
    const limiter = this.context.createDynamicsCompressor()
    limiter.threshold.value = -5
    limiter.knee.value = 2
    limiter.ratio.value = 20
    limiter.attack.value = 0.003
    limiter.release.value = 0.12
    this.oscillator.connect(this.gain).connect(this.mix)
    this.mix
      .connect(limiter)
      .connect(this.output)
      .connect(this.context.destination)
    this.oscillator.start()
  }
  mute(value: boolean) {
    smooth(this.output.gain, value ? 0 : 1, this.context.currentTime, 0.005)
  }
  play(hz: number, level: number, remainingMs: number) {
    const now = this.context.currentTime
    this.oscillator.frequency.setTargetAtTime(hz, now, 0.012)
    const param = this.gain.gain
    param.cancelAndHoldAtTime(now)
    param.setTargetAtTime(0.22 * level, now, 0.01)
    // Audio-clock watchdog also runs when rendering or inference stalls.
    param.setTargetAtTime(0, now + remainingMs / 1000, 0.005)
  }
  silence() {
    this.strings.stop()
    this.ensemble?.play([], 0)
    const now = this.context.currentTime
    this.gain.gain.cancelAndHoldAtTime(now)
    this.gain.gain.setTargetAtTime(0, now, 0.005)
  }
  close() {
    this.ensemble?.stop()
    this.oscillator.stop()
    void this.context.close()
  }
}
