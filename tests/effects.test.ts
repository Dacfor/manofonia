import { expect, it } from 'vitest'
import { Controls, openness, fist, intensity } from '../src/gestures/effects'
import { peaks, bpmOf, tapTempo } from '../src/audio/track'

it('normalizes finger distances by hand size', () => {
  const center = { x: 0, y: 0 }
  const points = Array.from({ length: 21 }, () => center)
  points[0] = { x: 0, y: 0.25 }
  expect(openness(points, center)).toBe(0)
  for (const i of [4, 8, 12, 16, 20]) points[i] = { x: 0, y: -0.4 }
  expect(openness(points, center)).toBe(1)
})
it('holds a fist through the hysteresis band', () => {
  expect(fist(0.18, false)).toBe(true)
  expect(fist(0.3, true)).toBe(true)
  expect(fist(0.3, false)).toBe(false)
  expect(fist(0.39, true)).toBe(false)
})
it('resets only after two open hands hold for a full second and resumes on movement', () => {
  const c = new Controls(),
    area = { top: 0.1, bottom: 0.9 }
  const left = { x: 0.25, y: 0.1, open: 1 },
    right = { x: 0.65, y: 0.9, open: 1 }
  const values = c.read(left, right, 0, area)
  expect(values.leftHeight).toBe(1)
  expect(values.rightHeight).toBe(0)
  c.read(left, right, 999, area)
  expect(c.reset).toBe(false)
  c.read(left, right, 1001, area)
  expect(c.reset).toBe(true)
  c.read(left, { ...right, x: 0.8 }, 1060, area)
  expect(c.reset).toBe(false)
  expect(c.read(undefined, right, 1100, area).distance).toBeUndefined()
})
it('a missing hand bypasses the inverted low-pass mapping', () => {
  expect(intensity('filter', undefined, 0.8)).toBe(0)
  expect(intensity('filter', 0.25, 0.8)).toBeCloseTo(0.6)
  expect(intensity('delay', 0.25, 0.8)).toBeCloseTo(0.2)
})
it('estimates tap tempo, forgets stale taps and bounds the delay', () => {
  const taps: number[] = []
  expect(tapTempo(taps, 0)).toBeUndefined()
  expect(tapTempo(taps, 500)).toBe(120)
  expect(tapTempo(taps, 1000)).toBe(120)
  expect(tapTempo(taps, 3200)).toBeUndefined()
  expect(bpmOf(400)).toBe(240)
  expect(bpmOf(20)).toBe(40)
})
it('displays positive and negative waveform peaks', () => {
  expect(peaks(new Float32Array([0.5, -1, -0.25, 0]), 2)).toEqual([1, 0.25])
})
