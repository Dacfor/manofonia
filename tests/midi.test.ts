import { expect, it } from 'vitest'
import { MidiNotes, type Packet } from '../src/midi/notes'
import { dry } from '../src/gestures/effects'
import { pads } from '../src/instruments/drums'

const bytes = (packets: Packet[]) => packets.map((p) => p.bytes)
const tone = (midi: number, velocity: number) => ({
  midi,
  velocity,
  gain: 0.01,
  remainingMs: 150,
})
it('diffs a piano chord by pitch, bounds attack velocity and merges duplicate keys', () => {
  const m = new MidiNotes(16)
  const low = tone(60, 0),
    high = tone(72, 1.5)
  expect(bytes(m.play({ kind: 'keys', tones: [low, high] }, 0))).toEqual([
    [0x9f, 60, 1],
    [0x9f, 72, 127],
  ])
  expect(m.play({ kind: 'keys', tones: [high, low] }, 1)).toEqual([])
  expect(bytes(m.play({ kind: 'keys', tones: [low, low] }, 2))).toEqual([
    [0x8f, 72, 0],
  ])
  expect(m.play({ kind: 'keys', tones: [undefined, low] }, 3)).toEqual([])
  expect(bytes(m.play({ kind: 'keys', tones: [] }, 4))).toEqual([[0x8f, 60, 0]])
})
it('uses bellows for velocity and sends only changes in expression', () => {
  const m = new MidiNotes(2)
  const tones = [60, 36, 48, 52, 55].map((n) => tone(n, 0.1))
  expect(bytes(m.play({ kind: 'keys', tones, air: 0.5 }, 0))).toEqual([
    [0xb1, 11, 64],
    ...tones.map((t) => [0x91, t.midi, 64]),
  ])
  expect(m.play({ kind: 'keys', tones, air: 0.501 }, 1)).toEqual([])
  expect(bytes(m.play({ kind: 'keys', tones, air: 1 }, 2))).toEqual([
    [0xb1, 11, 127],
  ])
})
it('bends a single held theremin note in both directions, releases and recentres', () => {
  const m = new MidiNotes(1)
  const play = (pitch: number, volume = 0.5, glide = true) =>
    bytes(m.play({ kind: 'theremin', pitch, volume, glide }, 0))
  expect(play(60)).toEqual([
    [176, 11, 64],
    [144, 60, 64],
  ])
  expect(play(61)).toEqual([[224, 0, 96]])
  expect(play(61.00001)).toEqual([])
  expect(play(58)).toEqual([[224, 0, 0]])
  expect(play(62)).toEqual([[224, 127, 127]])
  expect(play(62, 22 / 127)).toEqual([[176, 11, 22]])
  expect(play(62.25, 22 / 127)).toEqual([
    [128, 60, 0],
    [224, 0, 72],
    [144, 62, 22],
  ])
  expect(play(62, 0.1)).toEqual([
    [128, 62, 0],
    [224, 0, 64],
    [176, 11, 0],
  ])
  expect(play(62, 0)).toEqual([])
  play(65, 1, false)
  expect(play(66, 1, false)).toEqual([
    [128, 65, 0],
    [144, 66, 127],
  ])
})
it('orders strums, releases at reattack, chord change and timeout', () => {
  const m = new MidiNotes(1)
  const strings = [40, 47, 52, 56, 59, 64]
  const strike = (direction: 1 | -1, time: number) =>
    m.play(
      { kind: 'guitar', strings, stroke: { direction, velocity: 0.5 } },
      time,
    )
  const down = strike(1, 100)
  expect(down.map((p) => p.at ?? 100)).toEqual([100, 108, 116, 124, 132, 140])
  expect(bytes(down)).toEqual(strings.map((n) => [144, n, 64]))
  expect(m.play({ kind: 'guitar', strings }, 150)).toEqual([])
  const offs = strings.map((n) => [128, n, 0])
  expect(bytes(strike(-1, 200))).toEqual([
    ...offs,
    ...[...strings].reverse().map((n) => [144, n, 64]),
  ])
  expect(bytes(m.play({ kind: 'guitar', strings: [41] }, 300))).toEqual(
    [...offs].reverse(),
  )
  strike(1, 400)
  expect(m.expire(1999)).toEqual([])
  expect(bytes(m.expire(2000))).toEqual(offs)
})
it('pairs pending strums with releases if the port cannot clear timestamps', () => {
  const m = new MidiNotes(1)
  m.play(
    {
      kind: 'guitar',
      strings: [60, 64],
      stroke: { direction: 1, velocity: 1 },
    },
    0,
  )
  expect(m.panic(4)).toContainEqual({ bytes: [128, 64, 0], at: 9 })
})
it('maps kick, snare, closed hi-hat and clap to channel 10 with short gates', () => {
  const m = new MidiNotes(5, true)
  const notes = [36, 38, 42, 39]
  pads.forEach((pad, i) =>
    expect(bytes(m.play({ kind: 'drums', pad, velocity: 0.2 }, 0))).toEqual([
      [153, notes[i], 25],
    ]),
  )
  expect(m.expire(64)).toEqual([])
  expect(bytes(m.expire(65))).toEqual(notes.map((n) => [137, n, 0]))
  expect(m.deadline).toBe(Infinity)
})
it('panic releases every note, resets channel expression and bend and permits reattack', () => {
  const m = new MidiNotes(3)
  const frame = {
    kind: 'keys' as const,
    tones: [tone(60, 0.7), tone(70, 0.5)],
    air: 0.5,
  }
  const original = m.play(frame, 0)
  expect(bytes(m.panic(100))).toEqual([
    [130, 60, 0],
    [130, 70, 0],
    [178, 123, 0],
    [226, 0, 64],
    [178, 11, 127],
  ])
  expect(m.play(frame, 110)).toEqual(original)
})
it('quantizes, deduplicates and clears the five effects', () => {
  const m = new MidiNotes(1)
  const fx = (filter: number) =>
    bytes(m.play({ kind: 'effects', values: { ...dry(), filter } }, 0))
  expect(fx(0.5)).toEqual([
    [176, 20, 64],
    [176, 21, 0],
    [176, 22, 0],
    [176, 23, 0],
    [176, 24, 0],
  ])
  expect(fx(0.501)).toEqual([])
  expect(fx(1)).toEqual([[176, 20, 127]])
  m.play(
    {
      kind: 'effects',
      values: { filter: 1, resonance: 1, reverb: 1, delay: 1, stutter: 1 },
    },
    0,
  )
  expect(bytes(m.panic(1))).toEqual(
    expect.arrayContaining([20, 21, 22, 23, 24].map((id) => [176, id, 0])),
  )
})
