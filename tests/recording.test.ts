import { afterEach, expect, it, vi } from 'vitest'
import { capture, layout, selectRecorder } from '../src/recorder/capture'
import type { Voice } from '../src/audio/voice'

afterEach(() => vi.unstubAllGlobals())
it.each([true, false])(
  'centres the full camera image without distorting it, portrait=%s',
  (portrait) => {
    const { width, height, w, h, x, y } = layout(portrait, 640, 480)
    expect(width / height).toBe(portrait ? 9 / 16 : 16 / 9)
    expect(w / h).toBeCloseTo(4 / 3)
    expect(w + 2 * x).toBe(width)
    expect(h + 2 * y).toBe(height)
    expect(Math.min(x, y)).toBe(0)
  },
)
it('prefers MP4 and falls back to WebM when the advertised MP4 encoder fails', () => {
  let allow = true
  vi.stubGlobal(
    'MediaRecorder',
    class {
      static isTypeSupported() {
        return true
      }
      mimeType: string
      constructor(_: unknown, options: MediaRecorderOptions) {
        this.mimeType = options.mimeType!
      }
      start() {
        if (!allow && this.mimeType.includes('mp4')) throw Error()
      }
    },
  )
  const stream = {} as MediaStream
  expect(selectRecorder(stream).mimeType).toContain('mp4')
  allow = false
  expect(selectRecorder(stream).mimeType).toContain('webm')
})
it('reports unavailable encoders', () => {
  vi.stubGlobal('MediaRecorder', { isTypeSupported: () => false })
  expect(() => selectRecorder({} as MediaStream)).toThrow()
})
it('captures final audio without drawing the camera in gesture-only mode, then releases the tracks', () => {
  const drawImage = vi.fn(),
    stop = vi.fn(),
    disconnect = vi.fn(),
    connect = vi.fn()
  const done = vi.fn(),
    addTrack = vi.fn(),
    audioTrack = { stop }
  const stream = { addTrack, getTracks: () => [{ stop }] }
  const dest = {
    stream: {
      getAudioTracks: () => [audioTrack],
      getTracks: () => [audioTrack],
    },
  }
  const audio = {
    context: { createMediaStreamDestination: () => dest },
    output: { connect, disconnect },
  } as unknown as Voice
  vi.stubGlobal('document', {
    createElement: () => ({
      getContext: () => ({ drawImage, fillRect: vi.fn() }),
      captureStream: () => stream,
    }),
  })
  vi.stubGlobal('requestAnimationFrame', () => 1)
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal(
    'MediaRecorder',
    class {
      static isTypeSupported() {
        return true
      }
      mimeType = 'video/mp4'
      ondataavailable!: (event: unknown) => void
      onstop!: () => void
      start() {}
      stop() {
        this.ondataavailable({ data: new Blob(['test']) })
        this.onstop()
      }
    },
  )
  const finish = capture(
    { videoWidth: 640, videoHeight: 480 } as HTMLVideoElement,
    audio,
    { portrait: true, guides: false, hideCamera: true },
    () => ({ area: { top: 0, bottom: 1 }, caption: '' }),
    done,
  )
  expect(drawImage).not.toHaveBeenCalled()
  expect(connect).toHaveBeenCalledWith(dest)
  expect(addTrack).toHaveBeenCalledWith(audioTrack)
  finish()
  expect(disconnect).toHaveBeenCalledWith(dest)
  expect(stop).toHaveBeenCalledTimes(2)
  expect(done.mock.calls[0][0].size).toBe(4)
})
