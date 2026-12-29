import type { Hand, Point, Side } from '../gestures/hands'

export type Labels = Record<Side, string[]>
export const sides: Side[] = ['Left', 'Right']
export const colors = { Left: '#84ffda', Right: '#ff9865' }
export const bones = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16],
  [13, 17, 18, 19, 20],
  [17, 0],
]
export const percent = (value: number) => Math.round(value * 100) + '%'

// Use the same 800×600 logical coordinates in live view and in the export.
const W = 800,
  H = 600
export function placeLabel(p: Point, west: boolean, lines: number) {
  const w = 248,
    h = lines * 25 + 16
  const x = Math.max(
    west ? 10 : 410,
    Math.min(west ? 390 - w : 790 - w, p.x * W - w / 2),
  )
  const y = Math.min(
    H - h - 18,
    Math.max(76, p.y * H + 65 + h > H - 28 ? p.y * H - 88 - h : p.y * H + 65),
  )
  return { x, y, w, h }
}
function skeleton(
  ctx: CanvasRenderingContext2D,
  joints: Point[],
  color: string,
) {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const [start, ...rest] of bones) {
    ctx.moveTo(joints[start].x * W, joints[start].y * H)
    for (const i of rest) ctx.lineTo(joints[i].x * W, joints[i].y * H)
  }
  ctx.strokeStyle = color + '50'
  ctx.lineWidth = 11
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.beginPath()
  for (const [i, p] of joints.entries()) {
    const r = i % 4 === 0 ? 6 : 3
    ctx.moveTo(p.x * W + r, p.y * H)
    ctx.arc(p.x * W, p.y * H, r, 0, Math.PI * 2)
  }
  ctx.lineWidth = 5
  ctx.strokeStyle = color + '88'
  ctx.stroke()
  ctx.fillStyle = 'white'
  ctx.fill()
}
export function drawHands(
  ctx: CanvasRenderingContext2D,
  hands: Record<Side, Hand>,
  now: number,
  labels: Labels,
) {
  const left = hands.Left.at(now),
    right = hands.Right.at(now)
  const first = left && right && left.x > right.x ? 'Right' : 'Left'
  ctx.save()
  for (const side of sides) {
    const joints = hands[side].at(now)?.landmarks
    if (joints?.length === 21) skeleton(ctx, joints, colors[side])
  }
  ctx.font = 'bold 19px system-ui,sans-serif'
  for (const side of sides) {
    const p = hands[side].at(now),
      lines = labels[side]
    if (!p || !lines.length) continue
    const { x, y, w, h } = placeLabel(p, side === first, lines.length)
    ctx.beginPath()
    ctx.strokeStyle = colors[side]
    ctx.lineWidth = 2
    ctx.moveTo(p.x * W, p.y * H)
    ctx.lineTo(x + w / 2, y + h / 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 12)
    ctx.fillStyle = '#081b24ed'
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = colors[side]
    lines.forEach((line, i) =>
      ctx.fillText(line, x + 13, y + 27 + i * 25, w - 26),
    )
  }
  ctx.restore()
}
