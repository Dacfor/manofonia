import type { Hand, Point, Side } from '../gestures/hands'
import { colors, sides } from './overlay'

export const styles = ['trails', 'sparks', 'spectrum', 'neon', 'off'] as const
export type Style = (typeof styles)[number]
export function nextStyle(value: Style, auto: boolean) {
  return styles[
    (styles.indexOf(value) + 1) % (auto ? styles.length - 1 : styles.length)
  ]
}
export function strength(bins: Uint8Array) {
  let peak = 0
  for (let i = 1; i < bins.length; i++) peak = Math.max(peak, bins[i])
  return peak / 255
}
type Frame = { time: number; points: Point[] }
type Spark = Point & { vx: number; vy: number; born: number; color: string }

// Draw at most once per tracking result. No extra inference or animation loop.
export class Visuals {
  private trails: Record<Side, Frame[]> = { Left: [], Right: [] }
  private sparks: Spark[] = []
  private style?: Style
  draw(
    ctx: CanvasRenderingContext2D,
    style: Style,
    now: number,
    hands: Record<Side, Hand>,
    bins: Uint8Array,
    lite: boolean,
  ) {
    if (this.style !== style) {
      this.trails = { Left: [], Right: [] }
      this.sparks = []
      this.style = style
    }
    if (style === 'off') return
    const energy = strength(bins)
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.globalCompositeOperation = 'lighter'
    for (const side of sides) {
      const hand = hands[side].at(now)
      const color = colors[side]
      ctx.strokeStyle = ctx.fillStyle = color
      if (style === 'trails') {
        const history = this.trails[side]
        if (hand?.landmarks) history.push({ time: now, points: hand.landmarks })
        while (
          history.length &&
          (history.length > (lite ? 7 : 13) || now - history[0].time > 500)
        )
          history.shift()
        for (let i = 1; i < history.length; i++) {
          ctx.beginPath()
          for (const tip of lite ? [4, 8, 12] : [4, 8, 12, 16, 20]) {
            const a = history[i - 1].points[tip],
              b = history[i].points[tip]
            ctx.moveTo(a.x * 800, a.y * ctx.canvas.height)
            ctx.lineTo(b.x * 800, b.y * ctx.canvas.height)
          }
          ctx.globalAlpha = 0.12 + (0.8 * i) / history.length
          ctx.lineWidth = 1 + ((3 + energy * 7) * i) / history.length
          ctx.stroke()
        }
      }
      if (!hand) continue
      const x = hand.x * 800,
        y = hand.y * ctx.canvas.height
      if (style === 'sparks') {
        for (let n = 0; n < (lite ? 2 : 5); n++) {
          const p =
            hand.landmarks?.[4 + 4 * Math.floor(Math.random() * 5)] ?? hand
          const speed = 0.08 + energy * 0.28
          this.sparks.push({
            x: p.x * 800,
            y: p.y * ctx.canvas.height,
            vx: (Math.random() - 0.5) * speed,
            vy: -Math.random() * speed,
            born: now,
            color,
          })
        }
      }
      if (style === 'spectrum') {
        const bars = lite ? 24 : 48
        const radius = 45 + hand.open * 36 + energy * 13
        ctx.globalAlpha = 0.9
        ctx.lineWidth = 4
        ctx.beginPath()
        for (let i = 0; i < bars; i++) {
          const angle = (i * Math.PI * 2) / bars + now * 0.0005
          const dx = Math.cos(angle),
            dy = Math.sin(angle)
          const length = 6 + bins[1 + Math.floor(60 * (i / bars) ** 2)] * 0.25
          ctx.moveTo(x + dx * radius, y + dy * radius)
          ctx.lineTo(x + dx * (radius + length), y + dy * (radius + length))
        }
        ctx.stroke()
      }
      if (style === 'neon') {
        ctx.beginPath()
        for (let i = 0; i < 3; i++) {
          const r = 45 + i * 15 + energy * 30 + hand.open * 25
          const start = now * 0.001 * (i % 2 ? 1 : -1) + i * 2
          ctx.moveTo(x + r * Math.cos(start), y + r * Math.sin(start))
          ctx.arc(x, y, r, start, start + Math.PI * 1.5)
        }
        ctx.globalAlpha = 0.22
        ctx.lineWidth = 14
        ctx.stroke()
        ctx.globalAlpha = 0.85
        ctx.lineWidth = 3
        ctx.stroke()
      }
    }
    if (style === 'sparks') {
      this.sparks = this.sparks
        .filter((s) => now - s.born < 620)
        .slice(lite ? -40 : -96)
      for (const s of this.sparks) {
        const age = now - s.born
        ctx.globalAlpha = 1 - age / 620
        ctx.fillStyle = s.color
        ctx.beginPath()
        ctx.arc(
          s.x + s.vx * age,
          s.y + s.vy * age,
          1 + ctx.globalAlpha * (2 + energy * 4),
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
    }
    ctx.restore()
  }
}
