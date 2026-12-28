import { HOLD } from '../gestures/hands'

export class Voice {
  readonly context = new AudioContext({ latencyHint: 'interactive' })
  private oscillator = this.context.createOscillator()
  private gain = this.context.createGain()
  constructor() {
    this.gain.gain.value = 0
    this.oscillator.connect(this.gain).connect(this.context.destination)
    this.oscillator.start()
  }
  play(hz: number, level: number, age: number) {
    const now = this.context.currentTime
    this.oscillator.frequency.setTargetAtTime(hz, now, 0.012)
    const param = this.gain.gain
    param.cancelAndHoldAtTime(now)
    param.setTargetAtTime(0.22 * level, now, 0.01)
    // Audio-clock watchdog also runs when rendering or inference stalls.
    param.setTargetAtTime(0, now + Math.max(0, HOLD - age) / 1000, 0.005)
  }
  silence() {
    const now = this.context.currentTime
    this.gain.gain.cancelAndHoldAtTime(now)
    this.gain.gain.setTargetAtTime(0, now, 0.005)
  }
  close() {
    this.oscillator.stop()
    void this.context.close()
  }
}
