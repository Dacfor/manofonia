import type { Target } from '../lessons/engine'
import { nameOf, type Instrument } from '../instruments/keys'
export function drawKeys(
  ctx: CanvasRenderingContext2D,
  kind: Instrument,
  scale: number[],
  active: number[],
  area: { top: number; bottom: number },
  goal?: Target,
) {
  const H = ctx.canvas.height
  ctx.clearRect(0, 0, 800, H)
  ctx.save()
  ctx.font = 'bold 18px system-ui'
  ctx.textAlign = 'center'
  if (kind === 'theremin') {
    if (goal?.note !== undefined || goal?.volume !== undefined) {
      const fraction = goal.volume ?? (goal.note! - 48) / 24
      const y = (area.bottom - fraction * (area.bottom - area.top)) * H
      ctx.fillStyle = '#fee39066'
      ctx.fillRect(0, y - 13, 800, 26)
    }
  } else {
    const piano = kind === 'piano'
    for (const [i, midi] of scale.entries()) {
      const w = piano ? 100 : 800,
        h = piano ? H - 140 : ((area.bottom - area.top) * H) / 8
      const x = piano ? i * 100 : 0,
        y = piano ? 70 : area.bottom * H - h * (i + 1)
      ctx.fillStyle =
        goal?.note === midi
          ? '#ffce5277'
          : active.includes(midi)
            ? piano
              ? '#56cbff77'
              : '#cc8aff77'
            : '#ffffff09'
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2)
      ctx.strokeStyle = '#ffffff66'
      ctx.strokeRect(x, y, w, h)
      const cx = piano ? x + 50 : 37,
        cy = piano ? y + h - 24 : y + h / 2
      ctx.fillStyle = '#112827dd'
      ctx.fillRect(cx - 30, cy - 14, 60, 28)
      ctx.fillStyle = goal?.note === midi ? '#ffe873' : '#ffffff'
      ctx.fillText(nameOf(midi), cx, cy + 7)
    }
  }
  ctx.restore()
}
