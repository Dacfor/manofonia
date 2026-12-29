import { it, expect, vi } from 'vitest'
import { smooth } from '../src/audio/track'
import { fingers, chord, minorChordNames } from '../src/instruments/keys'
import { openness, Controls } from '../src/gestures/effects'
import { frameSize } from '../src/tracking/camera'
import { layout } from '../src/recorder/capture'
import { drawHands } from '../src/visuals/overlay'
import { Hand } from '../src/gestures/hands'

it('holds the instantaneous gain on browsers without cancelAndHoldAtTime', () => {
  const param = {
    value: 0.7,
    cancelScheduledValues: vi.fn(),
    setValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  }
  smooth(param as unknown as AudioParam, 0.2, 3, 0.01)
  expect(param.cancelScheduledValues).toHaveBeenCalledWith(3)
  expect(param.setValueAtTime).toHaveBeenCalledWith(0.7, 3)
  expect(param.setTargetAtTime).toHaveBeenCalledWith(0.2, 3, 0.01)
})
it('voices all four natural minor accordion chords in A minor', () => {
  expect(minorChordNames).toEqual(['i', 'iv', 'v', 'VI'])
  expect([1, 2, 3, 4].map((n) => chord(9, n, true))).toEqual([
    [45, 57, 60, 64],
    [50, 62, 65, 69],
    [52, 64, 67, 71],
    [53, 65, 69, 72],
  ])
})
it.each([
  [1920, 1080],
  [1080, 1920],
])('preserves gestures and joints with a %i by %i camera', (width, height) => {
  const { aspect, resizeWidth, resizeHeight } = frameSize(width, height)
  expect(resizeWidth / resizeHeight).toBeCloseTo(width / height)
  const p = { x: 0.25, y: 0.5 }
  const landmarks = Array.from({ length: 21 }, () => ({ ...p }))
  landmarks[9].y += 0.1
  for (const tip of [4, 8, 12, 16, 20]) landmarks[tip].x += 0.1 / aspect
  landmarks[4].x += 0.02 / aspect
  expect(fingers(landmarks, aspect).ratio).toBeCloseTo(0.2)
  expect(openness(landmarks, p, aspect)).toBeCloseTo((1.04 - 0.45) / 0.95)
  expect(
    new Controls().read(
      { ...p, open: 1 },
      { ...p, x: p.x + 0.3 / aspect, open: 1 },
      0,
      { top: 0, bottom: 1 },
      aspect,
    ).distance,
  ).toBeCloseTo(0.2)
  const hands = { Left: new Hand(), Right: new Hand() }
  hands.Left.update({ ...p, landmarks }, 0)
  for (const portrait of [true, false])
    for (const fill of [true, false]) {
      const box = layout(portrait, width, height, fill)
      expect(box.w / box.h).toBeCloseTo(aspect)
      const noop = () => {}
      const ctx = {
        save: noop,
        restore: noop,
        translate: vi.fn(),
        beginPath: noop,
        moveTo: noop,
        lineTo: noop,
        stroke: noop,
        fill: noop,
        arc: vi.fn(),
      }
      drawHands(
        ctx as unknown as CanvasRenderingContext2D,
        hands,
        1,
        { Left: [], Right: [] },
        box,
      )
      expect(ctx.translate).toHaveBeenCalledWith(box.x, box.y)
      expect(ctx.arc.mock.calls[0].slice(0, 2)).toEqual([
        box.w * p.x,
        box.h * p.y,
      ])
    }
})
