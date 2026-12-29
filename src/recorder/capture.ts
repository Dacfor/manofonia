import type { Point, Hand, Side } from '../gestures/hands'
import type { Voice } from '../audio/voice'
import { colors, drawHands, type Labels } from '../visuals/overlay'

export type Scene = {
  left?: Point
  right?: Point
  area: { top: number; bottom: number }
  caption: string
  overlay?: HTMLCanvasElement
  keybed?: HTMLCanvasElement
  joints?: { hands: Record<Side, Hand>; now: number; labels: Labels }
}
export type Options = {
  portrait: boolean
  guides: boolean
  hideCamera: boolean
  fill?: boolean
}

export function layout(
  portrait: boolean,
  vw: number,
  vh: number,
  fill = false,
) {
  const width = portrait ? 720 : 1280,
    height = portrait ? 1280 : 720
  const scale = (fill ? Math.max : Math.min)(width / vw, height / vh)
  const w = vw * scale,
    h = vh * scale
  return { width, height, w, h, x: (width - w) / 2, y: (height - h) / 2 }
}

export const formats = [
  'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp8,opus',
  'video/webm',
]

export function selectRecorder(stream: MediaStream) {
  for (const mimeType of formats) {
    try {
      if (!MediaRecorder.isTypeSupported(mimeType)) continue
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 3500000,
        audioBitsPerSecond: 128000,
      })
      recorder.start(1000)
      return recorder
    } catch {
      /* Some browsers advertise a format without a working encoder. */
    }
  }
  throw Error('MediaRecorder')
}

export function capture(
  video: HTMLVideoElement,
  audio: Voice,
  options: Options,
  scene: () => Scene,
  done: (blob?: Blob) => void,
) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { alpha: false })!
  const currentLayout = () =>
    layout(options.portrait, video.videoWidth, video.videoHeight, options.fill)
  const { width, height } = currentLayout()
  canvas.width = width
  canvas.height = height
  function draw() {
    const box = currentLayout()
    const { w, h, x, y } = box
    ctx.fillStyle = '#112827'
    ctx.fillRect(0, 0, width, height)
    if (!options.hideCamera) {
      ctx.save()
      ctx.translate(x + w, y)
      ctx.scale(-1, 1)
      ctx.drawImage(video, 0, 0, w, h)
      ctx.restore()
    }
    const frame = scene()
    if (options.guides && frame.keybed) ctx.drawImage(frame.keybed, x, y, w, h)
    if (frame.overlay) ctx.drawImage(frame.overlay, x, y, w, h)
    if (options.guides && !frame.keybed) {
      const { top, bottom } = frame.area
      ctx.strokeStyle = '#ffffff80'
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let i = 0; i <= 8; i++) {
        const line = y + h * (top + ((bottom - top) * i) / 8)
        ctx.moveTo(x, line)
        ctx.lineTo(x + w, line)
      }
      ctx.stroke()
      ctx.fillStyle = '#112827dd'
      const sx = Math.max(0, x),
        sy = Math.max(0, y)
      ctx.fillRect(sx + 12, sy + 12, 330, 46)
      ctx.fillStyle = 'white'
      ctx.font = 'bold 28px sans-serif'
      ctx.fillText(frame.caption, sx + 26, sy + 44, 300)
    }
    if (frame.joints)
      drawHands(
        ctx,
        frame.joints.hands,
        frame.joints.now,
        frame.joints.labels,
        box,
      )
    if (!options.hideCamera && !options.guides) return
    const dot = (p: Point | undefined, color: string) => {
      if (!p) return
      ctx.fillStyle = color
      ctx.strokeStyle = 'white'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(x + p.x * w, y + p.y * h, 18, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    dot(frame.left, colors.Left)
    dot(frame.right, colors.Right)
  }
  draw()
  const stream = canvas.captureStream(30)
  let dest: MediaStreamAudioDestinationNode | undefined
  let id = 0,
    failed = false
  const chunks: Blob[] = []
  function cleanup() {
    cancelAnimationFrame(id)
    stream.getTracks().forEach((track) => track.stop())
    if (dest) {
      dest.stream.getTracks().forEach((track) => track.stop())
      try {
        audio.output.disconnect(dest)
      } catch {
        /* Audio context already closed. */
      }
    }
  }
  try {
    dest = audio.context.createMediaStreamDestination()
    audio.output.connect(dest)
    stream.addTrack(dest.stream.getAudioTracks()[0])
    const recorder = selectRecorder(stream)
    const stop = () => {
      cancelAnimationFrame(id)
      if (recorder.state !== 'inactive') recorder.stop()
    }
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data)
    }
    recorder.onerror = () => {
      failed = true
      stop()
    }
    recorder.onstop = () => {
      cleanup()
      if (failed || !chunks.length) return done()
      done(new Blob(chunks, { type: recorder.mimeType || chunks[0].type }))
    }
    let last = 0
    const tick = (now: number) => {
      if (now - last >= 1000 / 30 - 1) {
        try {
          draw()
        } catch {
          failed = true
          stop()
          return
        }
        last = now
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return stop
  } catch (error) {
    cleanup()
    throw error
  }
}
