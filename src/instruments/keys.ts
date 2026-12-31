import type { Hand, Point, Side } from '../gestures/hands'
import { MAX_HOLD } from '../gestures/hands'
import { clamp, scales, height, notes, type Mode } from './theremin'

export type Instrument = 'theremin' | 'accordion' | 'piano' | 'guitar' | 'drums'
export type Tone = {
  midi: number
  gain: number
  remainingMs: number
  velocity?: number
}
export type Sample = {
  drums?: number[]
  strum?: number
  notes: number[]
  chord?: number
  air?: number
  volume?: number
}
export const chordNames = ['I', 'IV', 'V', 'vi']
export const minorChordNames = ['i', 'iv', 'v', 'VI']
export const nameOf = (midi: number) =>
  notes[midi % 12] + (Math.floor(midi / 12) - 1)
export function keyboard(mode: Mode, root: number) {
  const scale = scales[mode === 'free' ? 'major' : mode]
  return Array.from(
    { length: 8 },
    (_, i) =>
      60 + root + scale[i % scale.length] + 12 * Math.floor(i / scale.length),
  )
}
export function chord(root: number, fingers: number, minor = false) {
  if (fingers < 1 || fingers > 4) return []
  const bass = 36 + root + [0, 5, 7, minor ? 8 : 9][fingers - 1]
  const smallThird = minor ? fingers !== 4 : fingers === 4
  return [bass, bass + 12, bass + (smallThird ? 15 : 16), bass + 19]
}
export function zone(position: number, previous?: number) {
  const value = 8 * clamp(position)
  if (previous !== undefined && Math.abs(value - previous - 0.5) < 0.59)
    return previous
  return Math.min(7, Math.floor(value))
}

export function fingers(landmarks: Point[], aspect = 4 / 3) {
  const dist = (a: Point, b: Point) =>
    Math.hypot((a.x - b.x) * aspect, a.y - b.y)
  const size = Math.max(0.001, dist(landmarks[0], landmarks[9]))
  const ratio = dist(landmarks[4], landmarks[8]) / size
  const raised = [8, 12, 16, 20].filter(
    (tip) =>
      dist(landmarks[0], landmarks[tip]) >
      dist(landmarks[0], landmarks[tip - 2]) + size * 0.19,
  ).length
  return { ratio, raised }
}

export class Player {
  pressed = false
  velocity = 0
  air = 0
  raised = 0
  key?: number
  private candidate = 0
  private distance = 0
  private ratio = 1
  private time = -Infinity
  private attack = 0
  read(
    palm: (Point & { landmarks?: Point[] }) | undefined,
    time: number,
    position: number,
    lock: boolean,
    aspect = 4 / 3,
  ) {
    if (!palm || !palm.landmarks || palm.landmarks.length !== 21) {
      this.pressed = false
      this.key = undefined
      this.raised = this.candidate = this.air = 0
      this.time = -Infinity
      return
    }
    if (time <= this.time) return
    const dt = time - this.time
    const fresh = dt >= MAX_HOLD
    const { ratio, raised } = fingers(palm.landmarks, aspect)
    const pressed = ratio < (this.pressed && !fresh ? 0.48 : 0.32)
    if (!lock || !pressed || !this.pressed || fresh)
      this.key = zone(position, fresh ? undefined : this.key)
    if (pressed && (!this.pressed || fresh)) {
      this.velocity = fresh
        ? 0.55
        : 0.22 + 0.78 * clamp(((this.ratio - ratio) * 100) / dt)
      this.attack = time
    }
    this.pressed = pressed
    this.ratio = ratio
    if (fresh || this.candidate === raised) this.raised = raised
    this.candidate = raised
    const distance = Math.abs(palm.x - 0.5)
    const speed = (Math.abs(distance - this.distance) * 1000) / dt
    this.air = fresh
      ? 0
      : Math.max(clamp((speed - 0.045) * 2.6), this.air * Math.exp(-dt / 130))
    this.distance = distance
    this.time = time
  }
  pianoGain(now: number) {
    return this.pressed
      ? this.velocity * Math.exp(-(now - this.attack) / 1250)
      : 0
  }
}

export class Keys {
  players = { Left: new Player(), Right: new Player() }
  play(
    hands: Record<Side, Hand>,
    now: number,
    area: { top: number; bottom: number },
    instrument: 'piano' | 'accordion',
    lefty: boolean,
    easy: boolean,
    scale: number[],
    root: number,
    minor = false,
    aspect = 4 / 3,
  ) {
    const tones: (Tone | undefined)[] = []
    const sample: Sample = { notes: [] }
    const piano = instrument === 'piano'
    for (const side of ['Left', 'Right'] as const) {
      const palm = hands[side].at(now)
      const pos = palm ? (piano ? palm.x : height(palm, area)) : 0
      this.players[side].read(palm, hands[side].lastSeen, pos, piano, aspect)
    }
    if (piano) {
      for (const [slot, side] of (['Left', 'Right'] as const).entries()) {
        const player = this.players[side]
        if (player.key === undefined || !player.pressed) continue
        tones[slot] = {
          midi: scale[player.key],
          gain: player.pianoGain(now),
          velocity: player.velocity,
          remainingMs: hands[side].remaining(now),
        }
        sample.notes.push(scale[player.key])
      }
    } else {
      const lead = lefty ? 'Left' : 'Right',
        bass = lefty ? 'Right' : 'Left'
      const melody = this.players[lead],
        bellows = this.players[bass]
      const air = easy ? 0.75 : bellows.air
      if (easy || hands[bass].at(now)) sample.air = air
      const bassRemaining = hands[bass].remaining(now)
      if (melody.pressed && melody.key !== undefined && air > 0.012) {
        const midi = scale[melody.key]
        tones[0] = {
          midi,
          gain: air,
          remainingMs: Math.min(
            hands[lead].remaining(now),
            easy ? Infinity : bassRemaining,
          ),
        }
        sample.notes.push(midi)
      }
      if (air > 0.012 && bellows.raised) {
        sample.chord = bellows.raised
        chord(root, bellows.raised, minor).forEach((midi, i) => {
          tones[i + 1] = {
            midi,
            gain: air * (i === 0 ? 0.66 : 0.35),
            remainingMs: bassRemaining,
          }
        })
      }
    }
    return { sample, tones }
  }
}
