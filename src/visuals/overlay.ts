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

export type Viewport = {
  x: number
  y: number
  w: number
  h: number
  width: number
  height: number
}
export function exportLabel(
  p: Point,
  west: boolean,
  lines: number,
  box: Viewport,
) {
  const w = Math.min(392, box.width / 2 - 18),
    h = lines * 40 + 24
  const px = box.x + p.x * box.w,
    py = box.y + p.y * box.h
  const min = west ? 12 : box.width / 2 + 6
  const x = Math.max(
    min,
    Math.min((west ? box.width / 2 - 6 : box.width - 12) - w, px - w / 2),
  )
  // In portrait fit, place labels in the free space instead of hiding fingers.
  const vertical =
    box.y > h + 38
      ? box.y + box.h + 24
      : py + 130 + h < box.height
        ? py + 115
        : py - 115 - h
  const y = Math.max(68, Math.min(box.height - h - 18, vertical))
  return { x, y, w, h }
}
// Live view is 800 units wide. Export uses the camera rectangle in native pixels.
const W = 800
export function placeLabel(p: Point, west: boolean, lines: number, H = 600) {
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
  large: boolean,
  W: number,
  H: number,
) {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const [start, ...rest] of bones) {
    ctx.moveTo(joints[start].x * W, joints[start].y * H)
    for (const i of rest) ctx.lineTo(joints[i].x * W, joints[i].y * H)
  }
  ctx.strokeStyle = color + '50'
  ctx.lineWidth = large ? 16 : 11
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = large ? 6 : 3
  ctx.stroke()
  ctx.beginPath()
  for (const [i, p] of joints.entries()) {
    const r = (i % 4 === 0 ? 6 : 3) * (large ? 1.45 : 1)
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
  box?: Viewport,
) {
  const left = hands.Left.at(now),
    right = hands.Right.at(now)
  const first = left && right && left.x > right.x ? 'Right' : 'Left'
  const H = box?.h ?? ctx.canvas.height
  ctx.save()
  ctx.save()
  if (box) {
    ctx.translate(box.x, box.y)
  }
  for (const side of sides) {
    const joints = hands[side].at(now)?.landmarks
    if (joints?.length === 21)
      skeleton(ctx, joints, colors[side], !!box, box?.w ?? W, H)
  }
  ctx.restore()
  ctx.font = box
    ? 'bold 32px Arial,sans-serif'
    : 'bold 19px system-ui,sans-serif'
  for (const side of sides) {
    const p = hands[side].at(now),
      lines = labels[side]
    if (!p || !lines.length) continue
    const { x, y, w, h } = box
      ? exportLabel(p, side === first, lines.length, box)
      : placeLabel(p, side === first, lines.length, H)
    ctx.beginPath()
    ctx.strokeStyle = colors[side]
    ctx.lineWidth = box ? 5 : 2
    ctx.moveTo(
      box ? box.x + p.x * box.w : p.x * W,
      box ? box.y + p.y * box.h : p.y * H,
    )
    ctx.lineTo(x + w / 2, y + h / 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 12)
    ctx.fillStyle = '#081b24ed'
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = colors[side]
    lines.forEach((line, i) =>
      ctx.fillText(line, x + 13, y + (box ? 42 + i * 40 : 27 + i * 25), w - 26),
    )
  }
  ctx.restore()
}
