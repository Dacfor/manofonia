import { it, expect, vi } from 'vitest'
import { Crossing } from '../src/instruments/strikes'
import { fretAt, harmony, Guitar } from '../src/instruments/guitar'
import { Hand } from '../src/gestures/hands'
import { Drums, padAt } from '../src/instruments/drums'

it('never strums from reacquiring the chord hand after it disappeared', () => {
  const hands = { Left: new Hand(), Right: new Hand() },
    g = new Guitar()
  hands.Left.update({ x: 0.2, y: 0.2 }, 0)
  hands.Right.update({ x: 0.7, y: 0.25 }, 0)
  g.play(hands, 0, false)
  hands.Right.update({ x: 0.7, y: 0.8 }, 160)
  expect(g.play(hands, 160, false).stroke).toBeUndefined()
  expect(g.fret).toBeUndefined()
  hands.Left.update({ x: 0.2, y: 0.8 }, 175)
  expect(g.play(hands, 175, false).stroke).toBeUndefined()
  expect(g.fret).toBe(3)
  hands.Right.update({ x: 0.7, y: 0.1 }, 265)
  expect(g.play(hands, 265, false).stroke?.direction).toBe(-1)
})

it('does not replay a stale drum hit when another hand is tracked', () => {
  const kit = new Drums(),
    hand = new Hand()
  hand.update({ x: 0.45, y: 0.21 }, 20)
  kit.play(hand, 'Left', 20)
  hand.update({ x: 0.45, y: 0.9 }, 145)
  expect(kit.play(hand, 'Left', 145)?.pad).toBe('snare')
  for (const time of [170, 195, 250, 275, 305])
    expect(kit.play(hand, 'Left', time)).toBeUndefined()
})

it('uses all four zones, clamps boundaries and ignores the upstroke', () => {
  expect([-0.01, 0.25, 0.5, 0.75, 1.1].map(padAt)).toEqual([
    'kick',
    'snare',
    'hat',
    'clap',
    'clap',
  ])
  const gate = new Crossing(true)
  expect(gate.read(0.8, 0)).toBeUndefined()
  expect(gate.read(0.2, 130)).toBeUndefined()
  expect(gate.read(0.73, 195)?.direction).toBe(1)
  expect(gate.read(0.75, 296)).toBeUndefined()
})
it('allows simultaneous hits and releases the pad highlights', () => {
  const kit = new Drums()
  for (const side of ['Left', 'Right'] as const) {
    const hand = new Hand(),
      x = side === 'Left' ? 0.2 : 0.8
    hand.update({ x, y: 0.2 }, 0)
    expect(kit.play(hand, side, 0)).toBeUndefined()
    hand.update({ x, y: 0.85 }, 120)
    expect(kit.play(hand, side, 120)?.pad).toBe(
      side === 'Left' ? 'kick' : 'clap',
    )
    expect(kit.play(hand, side, 122)).toBeUndefined()
  }
  expect(kit.active(150)).toEqual(['kick', 'clap'])
  expect(kit.active(300)).toEqual([])
})
it('credits downward hits only on the requested drum', () => {
  const lesson = new Exercise(courseLessons('drums')[0])
  lesson.observe(100, { notes: [], drums: [1] })
  expect(lesson.index).toBe(0)
  lesson.observe(200, { notes: [], drums: [0] })
  expect(lesson.index).toBe(1)
})
import { stringWave } from '../src/audio/pluck'
import { frequency } from '../src/instruments/theremin'
import { Exercise, courseLessons } from '../src/lessons/engine'

it('distinguishes alternating strokes, scales velocity and rejects line jitter', () => {
  const c = new Crossing()
  expect(c.read(0.4, 0)).toBeUndefined()
  expect(c.read(0.51, 50)).toBeUndefined()
  const slow = c.read(0.57, 170)!
  expect(slow.direction).toBe(1)
  expect(c.read(0.55, 220)).toBeUndefined()
  const fast = c.read(0.32, 280)!
  expect(fast.direction).toBe(-1)
  expect(fast.velocity).toBeGreaterThan(slow.velocity)
  expect(c.read(0.8, 320)).toBeUndefined()
  c.read(undefined, 400)
  expect(c.read(0.1, 460)).toBeUndefined()
  expect(c.read(0.8, 900)).toBeUndefined()
})
it('transposes major and minor progressions and stabilizes chord boundaries', () => {
  expect(harmony(0, false).map((c) => c.name)).toEqual(['C', 'G', 'Am', 'F'])
  expect(harmony(9, true).map((c) => c.name)).toEqual(['Am', 'F', 'C', 'G'])
  expect(harmony(2, false)[0].strings).toHaveLength(6)
  expect(fretAt(0.33, 0)).toBe(0)
  expect(fretAt(0.36, 0)).toBe(1)
})
it('uses the left hand for strokes in left-handed mode', () => {
  const g = new Guitar(),
    hands = { Left: new Hand(), Right: new Hand() }
  hands.Right.update({ x: 0.85, y: 0.2 }, 0)
  hands.Left.update({ x: 0.2, y: 0.3 }, 0)
  g.play(hands, 0, true)
  hands.Left.update({ x: 0.2, y: 0.8 }, 100)
  expect(g.play(hands, 100, true).stroke?.direction).toBe(1)
  expect(g.fret).toBe(0)
  expect(g.play(hands, 105, true).stroke).toBeUndefined()
})
it('generates a bounded decaying pluck', () => {
  const wave = stringWave(24000, 64)
  expect(wave.every((s) => Math.abs(s) <= 1)).toBe(true)
  const energy = (a: Float32Array) => a.reduce((v, s) => v + s * s, 0)
  expect(energy(wave.slice(-800))).toBeLessThan(energy(wave.slice(0, 800)))
})
it('tunes every string within a cent at both common sample rates', () => {
  let seed = 7
  const random = vi.spyOn(Math, 'random').mockImplementation(() => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  })
  // Strength of one frequency in the sustained part of the pluck.
  const strength = (wave: Float32Array, rate: number, hz: number) => {
    const from = Math.floor(rate * 0.2),
      n = Math.floor(rate * 0.8)
    let re = 0,
      im = 0
    for (let i = 0; i < n; i++) {
      const sample = wave[from + i] * (1 - Math.cos((2 * Math.PI * i) / n))
      re += sample * Math.cos((2 * Math.PI * hz * i) / rate)
      im += sample * Math.sin((2 * Math.PI * hz * i) / rate)
    }
    return Math.hypot(re, im)
  }
  for (const rate of [44100, 48000]) {
    for (const midi of [40, 52, 64, 69, 70, 74, 75]) {
      const wave = stringWave(rate, midi)
      let cents = 0,
        top = 0
      for (let c = -15; c <= 15; c += 0.5) {
        const found = strength(wave, rate, frequency(midi) * 2 ** (c / 1200))
        if (found > top) [top, cents] = [found, c]
      }
      expect(Math.abs(cents), `MIDI ${midi} at ${rate} Hz`).toBeLessThan(1)
    }
  }
  random.mockRestore()
})
it('accepts a single matching strum, not a held chord', () => {
  const lessons = courseLessons('guitar')
  expect(lessons).toHaveLength(3)
  const lesson = new Exercise(lessons[0])
  lesson.observe(0, { notes: [], chord: 0 })
  lesson.observe(50, { notes: [], chord: 1, strum: 1 })
  expect(lesson.index).toBe(0)
  lesson.observe(100, { notes: [], chord: 0, strum: 1 })
  expect(lesson.index).toBe(1)
})
