import { MAX_HOLD } from '../gestures/hands'
import { clamp } from './theremin'

export type Stroke = { direction: 1 | -1; velocity: number }
export class Crossing {
  constructor(private downwardOnly = false) {}
  private armed?: { y: number; time: number }
  private hit = -Infinity
  read(y: number | undefined, time: number, line = 0.5): Stroke | undefined {
    if (y === undefined) {
      this.armed = undefined
      return
    }
    const last = this.armed
    if (last && time <= last.time) return
    if (Math.abs(y - line) < 0.035) return
    this.armed = { y, time }
    if (
      !last ||
      (this.downwardOnly && y < line) ||
      (last.y - line) * (y - line) >= 0 ||
      time - last.time > MAX_HOLD ||
      time - this.hit < 95
    )
      return
    const speed = (Math.abs(y - last.y) * 1000) / (time - last.time)
    if (speed < 0.3) return
    this.hit = time
    return {
      direction: y > line ? 1 : -1,
      velocity: 0.18 + 0.82 * clamp((speed - 0.3) / 2.6),
    }
  }
}
