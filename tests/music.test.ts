import { expect, it } from 'vitest'
import {
  frequency,
  height,
  pitch,
  pitchSide,
} from '../src/instruments/theremin'
import { Hand, mirrorPalm, OneEuro } from '../src/gestures/hands'
import { cameraError } from '../src/tracking/camera'

it('mirrors palm coordinates and keeps the physical hand labels', () => {
  const points = Array.from({ length: 21 }, () => ({ x: 0.25, y: 0.5 }))
  points[8].x = 1
  expect(mirrorPalm(points, 'Left')).toEqual({ side: 'Left', x: 0.75, y: 0.5 })
  expect(mirrorPalm(points, 'Right').side).toBe('Right')
  expect(pitchSide(false)).toBe('Right')
  expect(pitchSide(true)).toBe('Left')
})
it('retains only short gaps, then resets the filter', () => {
  const hand = new Hand()
  hand.update({ x: 0, y: 0 }, 50)
  expect(hand.at(200)).toBeDefined()
  expect(hand.at(201)).toBeUndefined()
  hand.update({ x: 1, y: 1 }, 205)
  expect(hand.at(206)).toEqual({ x: 1, y: 1, open: 0 })
})
it('damps jitter but reacts faster to a large movement', () => {
  const small = new OneEuro(),
    large = new OneEuro()
  small.step(0, 0)
  large.step(0, 0)
  const response = small.step(0.01, 33) / 0.01
  expect(response).toBeGreaterThan(0)
  expect(response).toBeLessThan(large.step(1, 33))
})
it('clamps calibrated heights and tunes A4 to 440 Hz', () => {
  expect(height({ x: 0, y: 0 })).toBe(1)
  expect(height({ x: 0, y: 0.9 })).toBe(0)
  expect(height({ x: 0, y: 0.3 }, { top: 0.1, bottom: 0.5 })).toBe(0.5)
  expect(frequency(69)).toBe(440)
  expect(pitch(0.125, 'free', 11)).toBe(51)
})
it('snaps within the requested scale and transposes', () => {
  expect(pitch(3 / 24, 'minor', 2)).toBe(53)
  expect(pitch(5 / 24, 'pentatonic', 0)).toBe(52)
  expect(pitch(1, 'major', 11)).toBe(83)
})
it('uses hysteresis in both directions near note boundaries', () => {
  expect(pitch(1.1 / 24, 'major', 0, 48)).toBe(48)
  expect(pitch(1.2 / 24, 'major', 0, 48)).toBe(50)
  expect(pitch(0.9 / 24, 'major', 0, 50)).toBe(50)
  expect(pitch(0.8 / 24, 'major', 0, 50)).toBe(48)
})
it.each([
  ['NotAllowedError', 'denied'],
  ['NotReadableError', 'busy'],
  ['NotFoundError', 'missing'],
])('explains %s', (name, key) => {
  expect(cameraError({ name })).toBe(key)
})
