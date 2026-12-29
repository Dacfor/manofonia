import { expect, it } from 'vitest'
import { Hand, acceptFrame, MAX_HOLD } from '../src/gestures/hands'

it('uses receipt time for a slow detector, but an explicit miss releases immediately after the ordinary grace', () => {
  const hands = { Left: new Hand(), Right: new Hand() }
  const player = new Keys()
  const palms = [
    { ...palm(0.1, 0.1), side: 'Left' as const },
    { ...palm(0.9, 0.1), side: 'Right' as const },
  ]
  acceptFrame(hands, palms, 100, 310)
  expect(hands.Left.at(310)).toBeDefined()
  const result = player.play(hands, 310, area, 'piano', false, false, scale, 0)
  expect(result.sample.notes).toEqual([60, 72])
  expect(result.tones[0]?.remainingMs).toBeGreaterThan(210)
  expect(hands.Right.at(530)).toBeDefined()
  acceptFrame(hands, [palms[0]], 330, 540)
  expect(hands.Right.at(540)).toBeUndefined()
  expect(hands.Left.at(540)).toBeDefined()
  expect(hands.Left.at(541 + MAX_HOLD)).toBeUndefined()
  acceptFrame(hands, palms, 580, 3000)
  expect(hands.Left.at(3000)).toBeUndefined()
})
it('keeps a normal 150 ms deadline despite misses and bounds the slow-device stall watchdog', () => {
  const hands = { Left: new Hand(), Right: new Hand() }
  const p = { ...palm(0.1, 0.2), side: 'Left' as const }
  acceptFrame(hands, [p], 0, 15)
  acceptFrame(hands, [], 42, 55)
  expect(hands.Left.remaining(55)).toBe(110)
  expect(hands.Left.at(166)).toBeUndefined()
  acceptFrame(hands, [p], 200, 820)
  expect(hands.Left.remaining(820)).toBe(MAX_HOLD)
  expect(hands.Left.at(820 + MAX_HOLD + 1)).toBeUndefined()
})
import {
  Keys,
  Player,
  chord,
  fingers,
  keyboard,
  zone,
} from '../src/instruments/keys'
import {
  Exercise,
  courseLessons,
  matches,
  targetOf,
} from '../src/lessons/engine'
import { dry } from '../src/gestures/effects'

function palm(x: number, ratio: number, count = 1) {
  const landmarks = Array.from({ length: 21 }, () => ({ x: 0, y: 0.2 }))
  landmarks[0].y = 0
  for (const i of [8, 12, 16, 20].slice(0, count)) landmarks[i].y = 0.4
  landmarks[4].y = landmarks[8].y - 0.2 * ratio
  return { x, y: 0.5, landmarks }
}
const area = { top: 0.1, bottom: 0.9 }
const scale = keyboard('major', 0)
it('builds eight scale notes and the four bass/chord combinations', () => {
  expect(scale).toEqual([60, 62, 64, 65, 67, 69, 71, 72])
  expect(keyboard('minor', 2)[2]).toBe(65)
  expect(keyboard('pentatonic', 0)[7]).toBe(76)
  expect([1, 2, 3, 4].map((n) => chord(0, n)[0])).toEqual([36, 41, 43, 45])
  expect(chord(0, 4)).toEqual([45, 57, 60, 64])
  expect(chord(0, 0)).toEqual([])
  expect(zone(0.126, 0)).toBe(0)
  expect(zone(0.15, 0)).toBe(1)
})
it('counts non-thumb fingers and normalizes pinch distance', () => {
  for (let n = 0; n <= 4; n++) {
    const result = fingers(palm(0.5, 0.35, n).landmarks)
    expect(result.raised).toBe(n)
    expect(result.ratio).toBeCloseTo(0.35)
  }
})
it('keeps a pinched key locked, rejects jitter, and plays faster pinches louder', () => {
  const slow = new Player(),
    fast = new Player()
  for (const player of [slow, fast]) player.read(palm(0.1, 0.65), 0, 0.1, true)
  slow.read(palm(0.1, 0.28), 140, 0.1, true)
  fast.read(palm(0.1, 0.28), 40, 0.1, true)
  expect(fast.velocity).toBeGreaterThan(slow.velocity)
  fast.read(palm(0.9, 0.4), 90, 0.9, true)
  expect(fast.pressed).toBe(true)
  expect(fast.key).toBe(0)
  fast.read(palm(0.9, 0.6), 130, 0.9, true)
  expect(fast.pressed).toBe(false)
  expect(fast.key).toBe(7)
})
it('fades a still bellows and ignores reacquisition jumps', () => {
  const p = new Player()
  p.read(palm(0.1, 1), 0, 0.3, false)
  p.read(palm(0.25, 1), 80, 0.3, false)
  expect(p.air).toBe(1)
  for (let i = 2; i < 12; i++) p.read(palm(0.25, 1), 80 * i, 0.3, false)
  expect(p.air).toBeLessThan(0.01)
  p.read(palm(0.5, 1), 1200, 0.3, false)
  expect(p.air).toBe(0)
})
it('supports independent piano releases, left-handed melody and automatic bellows', () => {
  const hands = { Left: new Hand(), Right: new Hand() }
  hands.Left.update(palm(0.1, 0.1), 0)
  hands.Right.update(palm(0.9, 0.1), 100)
  const keys = new Keys()
  expect(
    keys.play(hands, 100, area, 'piano', false, false, scale, 0).sample.notes,
  ).toEqual([60, 72])
  expect(
    keys.play(hands, 151, area, 'piano', false, false, scale, 0).sample.notes,
  ).toEqual([72])
  expect(
    keys.play(hands, 251, area, 'piano', false, false, scale, 0).tones,
  ).toHaveLength(0)
  hands.Left.update(palm(0.1, 0.1), 300)
  const accordion = new Keys()
  expect(
    accordion.play(hands, 300, area, 'accordion', true, false, scale, 0).tones,
  ).toHaveLength(0)
  expect(
    accordion.play(hands, 300, area, 'accordion', true, true, scale, 0).sample
      .notes,
  ).toEqual([67])
  hands.Right.update(palm(0.7, 0.8, 4), 310)
  expect(
    accordion.play(hands, 310, area, 'accordion', true, true, scale, 0).sample
      .chord,
  ).toBe(4)
})
it('provides three bilingual lessons per course with attainable targets', () => {
  for (const course of ['piano', 'accordion', 'theremin', 'effects'] as const) {
    const lessons = courseLessons(course)
    expect(lessons).toHaveLength(3)
    for (const l of lessons) {
      expect(l.it.guide).toBeTruthy()
      expect(l.en.guide).toBeTruthy()
      l.steps.forEach((_, i) => {
        const g = targetOf(l, i)
        if (g.note) expect(scale).toContain(g.note)
        const fx = dry()
        if (g.effect) fx[g.effect] = g.amount!
        expect(
          matches(
            g,
            {
              notes: g.note ? [g.note] : [],
              chord: g.chord,
              air: g.air,
              volume: g.volume,
            },
            fx,
          ),
        ).toBe(true)
      })
    }
  }
})
it('requires sustained targets, rejects a missing hand and completes automatically', () => {
  const ex = new Exercise(courseLessons('piano')[0])
  ex.observe(0, { notes: [60] })
  ex.observe(800, { notes: [60] })
  ex.observe(850, { notes: [] })
  expect(ex.index).toBe(0)
  for (let now = 900; !ex.done && now < 60000; now += 50)
    ex.observe(now, { notes: [ex.goal.note!] })
  expect(ex.done).toBe(true)
  expect(matches({ air: 0 }, { notes: [] })).toBe(false)
  expect(matches({ note: 60, chord: 1 }, { notes: [60], chord: 2 })).toBe(false)
  expect(matches({ effect: 'delay', amount: 0.5 }, { notes: [] })).toBe(false)
})
