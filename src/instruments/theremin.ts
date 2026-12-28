import type { Point, Side } from '../gestures/hands'

export const scales = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  pentatonic: [0, 2, 4, 7, 9],
}
export type Mode = 'free' | keyof typeof scales
export const notes = [
  'C',
  'C♯',
  'D',
  'D♯',
  'E',
  'F',
  'F♯',
  'G',
  'G♯',
  'A',
  'A♯',
  'B',
]
export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
export const pitchSide = (left: boolean): Side => (left ? 'Left' : 'Right')
export const clamp = (n: number) => Math.max(0, Math.min(n, 1))

export function height(p: Point, range = { top: 0.15, bottom: 0.85 }) {
  return clamp((range.bottom - p.y) / (range.bottom - range.top))
}

export function pitch(h: number, mode: Mode, root: number, previous?: number) {
  if (mode === 'free') return 48 + h * 24
  const low = 48 + root
  const raw = low + h * 24
  const candidates = [
    ...scales[mode],
    ...scales[mode].map((i) => i + 12),
    24,
  ].map((i) => i + low)
  const nearest = candidates.reduce((a, b) =>
    Math.abs(a - raw) <= Math.abs(b - raw) ? a : b,
  )
  // Hold across the midpoint until the new note wins by 0.3 semitones.
  if (
    previous !== undefined &&
    candidates.includes(previous) &&
    Math.abs(previous - raw) <= Math.abs(nearest - raw) + 0.3
  )
    return previous
  return nearest
}
