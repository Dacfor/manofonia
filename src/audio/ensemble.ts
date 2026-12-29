import { HOLD } from '../gestures/hands'
import { frequency } from '../instruments/theremin'
import type { Tone } from '../instruments/keys'
import { smooth } from './track'

// Fixed voice slots: two piano hands or melody plus bass and a three-note chord.
class Slot {
  private waves: OscillatorNode[]
  private filter: BiquadFilterNode
  private amp: GainNode
  private last?: number
  constructor(
    private ctx: AudioContext,
    mix: GainNode,
    private piano: boolean,
  ) {
    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.frequency.value = piano ? 3300 : 2300
    this.amp = ctx.createGain()
    this.amp.gain.value = 0
    this.filter.connect(this.amp).connect(mix)
    this.waves = [0, 1].map((i) => {
      const wave = ctx.createOscillator()
      wave.type = piano
        ? i
          ? 'sine'
          : 'triangle'
        : i
          ? 'triangle'
          : 'sawtooth'
      wave.detune.value = piano ? i * 1200 : i ? 6 : -6
      wave.connect(this.filter)
      wave.start()
      return wave
    })
  }
  update(note: Tone | undefined, master: number) {
    const now = this.ctx.currentTime
    if (!note) {
      if (this.last !== undefined) smooth(this.amp.gain, 0, now, 0.012)
      this.last = undefined
      return
    }
    if (note.midi !== this.last) {
      for (const wave of this.waves)
        smooth(wave.frequency, frequency(note.midi), now, 0.002)
      this.last = note.midi
    }
    smooth(
      this.amp.gain,
      0.103 * master * note.gain,
      now,
      this.piano ? 0.005 : 0.019,
    )
    this.amp.gain.setTargetAtTime(
      0,
      now + Math.max(0, HOLD - note.age) / 1000,
      0.008,
    )
  }
  stop() {
    this.update(undefined, 0)
    for (const wave of this.waves) wave.stop(this.ctx.currentTime + 0.06)
    this.waves[0].onended = () => this.amp.disconnect()
  }
}

export class Ensemble {
  private slots: Slot[] = []
  constructor(
    private ctx: AudioContext,
    private mix: GainNode,
    readonly piano: boolean,
  ) {}
  play(tones: (Tone | undefined)[], master: number) {
    for (let i = 0; i < Math.max(tones.length, this.slots.length); i++) {
      if (tones[i] && !this.slots[i])
        this.slots[i] = new Slot(this.ctx, this.mix, this.piano)
      this.slots[i]?.update(tones[i], master)
    }
  }
  stop() {
    this.slots.forEach((slot) => slot.stop())
  }
}
