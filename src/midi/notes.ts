import type { Values } from '../gestures/effects'
import type { Pad } from '../instruments/drums'
import type { Tone } from '../instruments/keys'
import type { Stroke } from '../instruments/strikes'

export type Packet = { bytes: number[]; at?: number }
export type Gesture =
  | { kind: 'keys'; tones: (Tone | undefined)[]; air?: number }
  | { kind: 'theremin'; pitch: number; volume: number; glide: boolean }
  | { kind: 'guitar'; strings: number[]; stroke?: Stroke }
  | { kind: 'drums'; pad: Pad; velocity: number }
  | { kind: 'effects'; values: Values }

const drums = { kick: 36, snare: 38, hat: 42, clap: 39 }
const controllers = {
  filter: 20,
  resonance: 21,
  reverb: 22,
  delay: 23,
  stutter: 24,
}
const byte = (n: number) => Math.min(127, Math.max(0, Math.round(n)))

// One instance per destination and instrument. Time is in performance.now() ms.
export class MidiNotes {
  private active = new Map<number, { start: number; end: number }>()
  private controls = new Map<number, number>()
  private bend = 8192
  private chord = ''
  private channel: number
  private out: Packet[] = []
  constructor(channel: number, percussion = false) {
    this.channel = percussion ? 9 : Math.min(16, Math.max(1, channel)) - 1
  }
  private push(status: number, a: number, b: number, at?: number) {
    this.out.push({ bytes: [status | this.channel, a, b], at })
  }
  private on(
    note: number,
    strength: number,
    now: number,
    end = Infinity,
    delay = 0,
  ) {
    this.active.set(note, { start: now + delay, end })
    this.push(
      0x90,
      note,
      Math.max(1, byte(strength * 127)),
      delay ? now + delay : undefined,
    )
  }
  private off(note: number, now: number) {
    const pending = this.active.get(note)
    if (!pending) return
    this.active.delete(note)
    this.push(0x80, note, 0)
    // Not every Web MIDI implementation exposes clear(). Pair any queued
    // strum with an additional release immediately after its timestamp.
    if (pending.start > now) this.push(0x80, note, 0, pending.start + 1)
  }
  private release(now: number) {
    for (const note of this.active.keys()) this.off(note, now)
    this.chord = ''
  }
  private cc(id: number, value: number) {
    const quantized = byte(value * 127)
    if (this.controls.get(id) === quantized) return
    this.controls.set(id, quantized)
    this.push(0xb0, id, quantized)
  }
  private pitchBend(semitones: number, force = false) {
    const bend = Math.min(
      16383,
      Math.max(0, Math.round(8192 + 4096 * semitones)),
    )
    if (!force && this.bend === bend) return
    this.bend = bend
    this.push(0xe0, bend & 127, bend >> 7)
  }
  get deadline() {
    let time = Infinity
    for (const { end } of this.active.values()) time = Math.min(time, end)
    return time
  }
  expire(now: number) {
    this.out = []
    for (const [note, { end }] of this.active)
      if (now >= end) this.off(note, now)
    return this.out
  }
  panic(now: number) {
    this.out = []
    this.release(now)
    this.push(0xb0, 123, 0)
    this.pitchBend(0, true)
    for (const id of this.controls.keys()) this.cc(id, id === 11 ? 1 : 0)
    this.controls.clear()
    return this.out
  }
  play(frame: Gesture, now: number) {
    this.out = []
    switch (frame.kind) {
      case 'keys': {
        const notes = new Map<number, number>()
        for (const tone of frame.tones)
          if (tone)
            notes.set(
              tone.midi,
              Math.max(
                notes.get(tone.midi) ?? 0,
                frame.air ?? tone.velocity ?? tone.gain,
              ),
            )
        for (const note of this.active.keys())
          if (!notes.has(note)) this.off(note, now)
        if (frame.air !== undefined) this.cc(11, frame.air)
        for (const [note, velocity] of notes)
          if (!this.active.has(note)) this.on(note, velocity, now)
        break
      }
      case 'theremin': {
        const { pitch, volume, glide } = frame
        if (volume <= 0.1) {
          this.release(now)
          this.pitchBend(0)
          this.cc(11, 0)
          break
        }
        const held = this.active.keys().next().value
        const note =
          glide && held !== undefined && Math.abs(pitch - held) <= 2
            ? held
            : byte(pitch)
        if (held !== note) this.release(now)
        this.cc(11, volume)
        this.pitchBend(glide ? pitch - note : 0)
        if (held !== note) this.on(note, volume, now)
        break
      }
      case 'guitar': {
        const { strings, stroke } = frame
        const chord = strings.join(',')
        if (stroke || chord !== this.chord) this.release(now)
        this.chord = chord
        if (stroke) {
          const order =
            stroke.direction === 1 ? strings : [...strings].reverse()
          order.forEach((n, i) =>
            this.on(n, stroke.velocity, now, now + 1600, i * 8),
          )
        }
        break
      }
      case 'drums': {
        const note = drums[frame.pad]
        this.off(note, now)
        this.on(note, frame.velocity, now, now + 65)
        break
      }
      case 'effects':
        for (const name of Object.keys(controllers) as (keyof Values)[])
          this.cc(controllers[name], frame.values[name])
        break
    }
    return this.out
  }
}
