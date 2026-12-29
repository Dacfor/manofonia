import type { Hand, Side } from '../gestures/hands'
import { Crossing } from './strikes'
import { clamp } from './theremin'
import type it from '../ui/it'
export const pads = ['kick', 'snare', 'hat', 'clap'] as const
export type Pad = (typeof pads)[number]
export const padAt = (x: number) => pads[Math.min(3, Math.floor(clamp(x) * 4))]
export const drumLine = 0.58
export class Drums {
  private gates = { Left: new Crossing(true), Right: new Crossing(true) }
  last: Partial<Record<Side, { pad: Pad; time: number; velocity: number }>> = {}
  play(hand: Hand, side: Side, now: number) {
    const palm = hand.at(now)
    const stroke = this.gates[side].read(palm?.y, hand.lastSeen, drumLine)
    if (!palm || !stroke) return
    return (this.last[side] = {
      pad: padAt(palm.x),
      velocity: stroke.velocity,
      time: now,
    })
  }
  active(now: number) {
    return Object.values(this.last)
      .filter((hit) => now - hit.time < 150)
      .map((hit) => hit.pad)
  }
}
export function drawDrums(
  ctx: CanvasRenderingContext2D,
  t: typeof it,
  active: Pad[],
  target?: number,
) {
  ctx.clearRect(0, 0, 800, ctx.canvas.height)
  ctx.save()
  ctx.textAlign = 'center'
  ctx.font = 'bold 23px system-ui'
  pads.forEach((pad, i) => {
    const x = 200 * i
    ctx.fillStyle = active.includes(pad)
      ? '#62e7bfcc'
      : target === i
        ? '#ffcf598f'
        : '#10283984'
    ctx.fillRect(x + 3, drumLine * ctx.canvas.height, 194, 150)
    ctx.fillStyle = target === i ? '#ffdc75' : '#d5fff7'
    ctx.fillRect(x + 3, drumLine * ctx.canvas.height, 194, 6)
    ctx.fillText('↓', x + 100, drumLine * ctx.canvas.height - 20)
    ctx.fillStyle = active.includes(pad) ? '#0c222a' : 'white'
    ctx.fillText(t[pad], x + 100, drumLine * ctx.canvas.height + 90, 180)
  })
  ctx.restore()
}
