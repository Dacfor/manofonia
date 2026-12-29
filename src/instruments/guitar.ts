import { Crossing, type Stroke } from './strikes'
import { clamp, notes } from './theremin'
import type { Hand, Side } from '../gestures/hands'

export function harmony(root: number, minor: boolean) {
  const offsets = minor ? [0, 8, 3, 10] : [0, 7, 9, 5]
  const degrees = minor ? ['i', 'VI', 'III', 'VII'] : ['I', 'V', 'vi', 'IV']
  return offsets.map((offset, i) => {
    const pitch = (root + offset) % 12
    const bass = 36 + pitch + (pitch < 4 ? 12 : 0)
    const third = (minor ? i === 0 : i === 2) ? 3 : 4
    return {
      name: notes[pitch] + (third === 3 ? 'm' : ''),
      degree: degrees[i],
      strings: [0, 7, 12, 12 + third, 19, 24].map((n) => bass + n),
    }
  })
}
export function fretAt(y: number, previous?: number) {
  const pos = clamp((y - 0.14) / 0.72) * 4
  return previous !== undefined && Math.abs(previous + 0.5 - pos) < 0.58
    ? previous
    : Math.min(3, Math.floor(pos))
}
export class Guitar {
  private strum = new Crossing()
  fret?: number
  last?: Stroke
  play(hands: Record<Side, Hand>, now: number, lefty: boolean) {
    const pick = lefty ? 'Left' : 'Right',
      neck = lefty ? 'Right' : 'Left'
    const fretting = hands[neck].at(now),
      strumming = hands[pick].at(now)
    this.fret = fretting ? fretAt(fretting.y, this.fret) : undefined
    const stroke = this.strum.read(
      fretting ? strumming?.y : undefined,
      hands[pick].lastSeen,
    )
    if (stroke) this.last = stroke
    if (!fretting || !strumming) this.last = undefined
    return { stroke, pick, neck } as const
  }
}
export function drawGuitar(
  ctx: CanvasRenderingContext2D,
  lefty: boolean,
  chords: ReturnType<typeof harmony>,
  active?: number,
  target?: number,
) {
  ctx.clearRect(0, 0, 800, 600)
  const x = lefty ? 490 : 10
  ctx.save()
  ctx.font = 'bold 24px system-ui'
  for (const [i, c] of chords.entries()) {
    const y = 84 + 108 * i
    ctx.fillStyle =
      i === target ? '#ffd45099' : i === active ? '#56fac786' : '#11282793'
    ctx.fillRect(x, y, 300, 105)
    ctx.fillStyle = i === target || i === active ? '#07191c' : 'white'
    ctx.fillText(c.degree + '   ' + c.name, x + (lefty ? 185 : 20), y + 61)
  }
  const start = lefty ? 20 : 350
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i === 2 || i === 3 ? '#ffdc75' : '#fff9'
    ctx.fillRect(start, 278 + i * 8, 430, 1 + i * 0.5)
  }
  ctx.restore()
}
