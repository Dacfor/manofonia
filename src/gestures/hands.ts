export type Side = 'Left' | 'Right'
export type Point = { x: number; y: number }
export type Palm = Point & { side: Side; open?: number; landmarks?: Point[] }
export function mirrorJoints(points: Point[]) {
  return points.map(({ x, y }) => ({ x: 1 - x, y }))
}
export const HOLD = 150

// Inference sees the original camera image, so x is mirrored for the stage.
// The label already names the user's physical hand: checked on a real webcam.
export function mirrorPalm(points: Point[], label: string): Palm {
  const joints = [0, 5, 9, 13, 17]
  const mean = (axis: keyof Point) =>
    joints.reduce((s, i) => s + points[i][axis], 0) / joints.length
  return {
    x: 1 - mean('x'),
    y: mean('y'),
    side: label === 'Left' ? 'Left' : 'Right',
  }
}

export class OneEuro {
  private previous = 0
  private value = 0
  private derivative = 0
  private time = -Infinity
  step(raw: number, now: number) {
    const dt = (now - this.time) / 1000
    if (dt <= 0) return this.value
    this.time = now
    if (dt > HOLD / 1000) {
      this.derivative = 0
      this.previous = this.value = raw
      return raw
    }
    const alpha = (hz: number) => 1 / (1 + 1 / (2 * Math.PI * hz * dt))
    this.derivative += alpha(1) * ((raw - this.previous) / dt - this.derivative)
    this.previous = raw
    this.value +=
      alpha(2.4 + 8 * Math.abs(this.derivative)) * (raw - this.value)
    return this.value
  }
}

export class Hand {
  private spread = new OneEuro()
  private x = new OneEuro()
  private y = new OneEuro()
  private last = -Infinity
  get lastSeen() {
    return this.last
  }
  private point?: Point & { open: number; landmarks?: Point[] }
  update(palm: Point & { open?: number; landmarks?: Point[] }, time: number) {
    this.last = time
    this.point = {
      x: this.x.step(palm.x, time),
      y: this.y.step(palm.y, time),
      open: this.spread.step(palm.open ?? 0, time),
      landmarks: palm.landmarks,
    }
  }
  at(time: number) {
    return time - this.last <= HOLD ? this.point : undefined
  }
}
