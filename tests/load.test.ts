import { it, expect } from 'vitest'
import { TrackingLoad } from '../src/tracking/load'

it('keeps full visuals at 17 FPS with 15 ms latency and tolerates camera jitter', () => {
  const load = new TrackingLoad()
  expect(load.read(17, 15)).toBe('normal')
  expect(load.read(17, 15)).toBe('camera')
  for (const fps of [20, 21, 19, 22, 24, 20])
    expect(load.read(fps, 15)).toBe('camera')
  expect(load.read(23, 15)).toBe('camera')
  expect(load.read(24, 15)).toBe('normal')
})

it('requires sustained load and recovery, independent of frame rate', () => {
  const load = new TrackingLoad()
  expect(load.read(9, 90)).toBe('normal')
  expect(load.read(30, 12)).toBe('normal')
  expect(load.read(15, 50)).toBe('normal')
  expect(load.read(10, 65)).toBe('tracking')
  for (const ms of [49, 35, 34, 36, 20])
    expect(load.read(17, ms)).toBe('tracking')
  expect(load.read(17, 15)).toBe('camera')
})
