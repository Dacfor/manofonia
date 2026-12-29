import { clamp, height } from '../instruments/theremin'
import type { Point } from './hands'

export const defaults = {
  filter: 'rightHeight',
  resonance: 'rightOpen',
  reverb: 'leftHeight',
  delay: 'distance',
  stutter: 'leftFist',
} as const
export const gestures = [
  'rightHeight',
  'leftHeight',
  'rightOpen',
  'leftOpen',
  'distance',
  'leftFist',
  'rightFist',
] as const
export type Gesture = (typeof gestures)[number]
export type Effect = keyof typeof defaults
export type Values = Record<Effect, number>
export const dry = (): Values => ({
  filter: 0,
  resonance: 0,
  reverb: 0,
  delay: 0,
  stutter: 0,
})

const metric = (aspect: number) => (a: Point, b: Point) =>
  Math.hypot((a.x - b.x) * aspect, a.y - b.y)
export function openness(points: Point[], center: Point, aspect = 4 / 3) {
  const dist = metric(aspect)
  const size = dist(points[0], points[9])
  if (size < 0.001) return 0
  const spread =
    [4, 8, 12, 16, 20].reduce((sum, i) => sum + dist(points[i], center), 0) / 5
  return clamp((spread / size - 0.45) / 0.95)
}

type Signal = Point & { open: number }
export function fist(open: number, held: boolean) {
  return open < (held ? 0.36 : 0.21)
}

export class Controls {
  private anchor?: { left: Signal; right: Signal; time: number }
  private lf = false
  private rf = false
  reset = false
  read(
    left: Signal | undefined,
    right: Signal | undefined,
    time: number,
    area: { top: number; bottom: number },
    aspect = 4 / 3,
  ) {
    const dist = metric(aspect)
    this.lf = !!left && fist(left.open, this.lf)
    this.rf = !!right && fist(right.open, this.rf)
    if (left && right && left.open > 0.72 && right.open > 0.72) {
      if (
        !this.anchor ||
        dist(this.anchor.left, left) > 0.055 ||
        dist(this.anchor.right, right) > 0.055
      )
        this.anchor = { left, right, time }
    } else this.anchor = undefined
    this.reset = !!this.anchor && time - this.anchor.time >= 1000
    const values: Partial<Record<Gesture, number>> = {}
    if (left)
      Object.assign(values, {
        leftHeight: height(left, area),
        leftOpen: left.open,
        leftFist: +this.lf,
      })
    if (right)
      Object.assign(values, {
        rightHeight: height(right, area),
        rightOpen: right.open,
        rightFist: +this.rf,
      })
    if (left && right) values.distance = clamp((dist(left, right) - 0.14) / 0.8)
    return values
  }
}

export function intensity(
  effect: Effect,
  signal: number | undefined,
  amount: number,
) {
  if (signal === undefined) return 0
  return (effect === 'filter' ? 1 - signal : signal) * amount
}
