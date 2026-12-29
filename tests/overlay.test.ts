import { it, expect } from 'vitest'
import { nextStyle, strength } from '../src/visuals/styles'

it('cycles the four styles automatically but allows off manually', () => {
  expect(nextStyle('neon', true)).toBe('trails')
  expect(nextStyle('neon', false)).toBe('off')
  expect(nextStyle('off', false)).toBe('trails')
  expect(strength(new Uint8Array([255, 0, 0]))).toBe(0)
  expect(strength(new Uint8Array([0, 0, 255]))).toBe(1)
})
import { mirrorJoints, Hand } from '../src/gestures/hands'
import { bones, placeLabel, percent } from '../src/visuals/overlay'

it('covers every joint, mirrors exactly once, drops stale skeletons', () => {
  const joints = mirrorJoints(
    Array.from({ length: 21 }, () => ({ x: 0.75, y: 0.35 })),
  )
  expect(new Set(bones.flat()).size).toBe(21)
  const hand = new Hand()
  hand.update({ x: 0.25, y: 0.35, landmarks: joints }, 10)
  expect(hand.at(30)?.landmarks?.[20]).toEqual({ x: 0.25, y: 0.35 })
  expect(hand.at(161)).toBeUndefined()
  expect(percent(0.456)).toBe('46%')
})
it('keeps both label blocks readable even when palms meet at an edge', () => {
  for (const x of [0, 0.5, 1])
    for (const y of [0, 1]) {
      const left = placeLabel({ x, y }, true, 5)
      const right = placeLabel({ x, y }, false, 5)
      expect(left.x + left.w).toBeLessThan(right.x)
      expect(right.x + right.w).toBeLessThan(800)
      expect(left.y + left.h).toBeLessThan(600)
      expect(right.y).toBeGreaterThan(0)
    }
})
