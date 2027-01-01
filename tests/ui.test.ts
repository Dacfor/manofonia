// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import html from '../index.html?raw'
import en from '../src/ui/en'
import itText from '../src/ui/it'
import * as recorder from '../src/recorder/capture'

it('renders both languages, permission errors, stage and keyboard mute', async () => {
  document.documentElement.innerHTML = html
  const get = (id: string) => document.getElementById(id) as HTMLSelectElement
  const change = (id: string, value: string) => {
    get(id).value = value
    get(id).dispatchEvent(new Event('change'))
  }
  const track = { stop: vi.fn() }
  const getUserMedia = vi
    .fn()
    .mockRejectedValueOnce({ name: 'NotAllowedError' })
    .mockResolvedValue({
      getVideoTracks: () => [track],
      getTracks: () => [track],
    })
  Object.defineProperty(navigator, 'mediaDevices', {
    value: {
      getUserMedia,
      enumerateDevices: async () => [
        { kind: 'videoinput', deviceId: 'usb', label: 'USB' },
      ],
      addEventListener: vi.fn(),
    },
  })
  const video = document.querySelector('video')!
  video.requestVideoFrameCallback = vi.fn(() => 1)
  video.play = vi.fn(async () => {})
  let ready: () => void
  let twoHands: () => void
  let emptyFrame: (latency?: number) => void
  const names: string[] = []
  vi.stubGlobal(
    'Worker',
    class {
      onmessage!: (e: unknown) => void
      constructor(_url: URL, opts: WorkerOptions) {
        names.push(opts.name!)
        twoHands = () =>
          this.onmessage({
            data: {
              type: 'frame',
              backend: 'CPU',
              time: performance.now(),
              palms: [
                { x: 0.2, y: 0.5, side: 'Left' },
                { x: 0.8, y: 0.5, side: 'Right' },
              ],
            },
          })
        emptyFrame = (latency = 0) =>
          this.onmessage({
            data: {
              type: 'frame',
              backend: 'GPU',
              palms: [],
              time: performance.now() - latency,
            },
          })
        ready = () =>
          this.onmessage({
            data: {
              type: 'ready',
              backend: opts.name === 'cpu' ? 'CPU' : 'GPU',
            },
          })
      }
      terminate() {}
    },
  )
  vi.stubGlobal(
    'AudioContext',
    class {
      createMediaStreamDestination() {}
      createOscillator() {
        return {
          connect: (node: unknown) => node,
          start: vi.fn(),
          stop: vi.fn(),
        }
      }
      createDynamicsCompressor() {
        return {
          threshold: {},
          ratio: {},
          attack: {},
          release: {},
          knee: {},
          connect: (node: unknown) => node,
        }
      }
      createGain() {
        return {
          connect: (node: unknown) => node,
          gain: { cancelAndHoldAtTime: vi.fn(), setTargetAtTime: vi.fn() },
        }
      }
      async resume() {}
      async close() {}
    },
  )
  const send = vi.fn()
  const midi = vi.fn(async () => ({
    outputs: new Map([['loop', { id: 'loop', send }]]),
  }))
  Object.defineProperty(navigator, 'requestMIDIAccess', { value: midi })
  await import('../src/main')
  expect(Object.keys(en)).toEqual(Object.keys(itText))
  change('language', 'it')
  expect(document.querySelector('h1')!.textContent).toBe(itText.intro)
  get('start').click()
  await vi.waitFor(() => expect(get('status').textContent).toBe(itText.denied))
  change('language', 'en')
  expect(get('status').textContent).toBe(en.denied)
  get('start').click()
  await vi.waitFor(() => expect(get('status').textContent).toBe(en.loading))
  ready!()
  expect(get('stage').hidden).toBe(false)
  expect(document.activeElement).toBe(get('stage'))
  // The note changes continuously while playing: no screen reader queue.
  expect(get('note').getAttribute('aria-live')).toBe('off')
  for (const id of ['instrument', 'key', 'bpm', 'language']) {
    for (const key of ['5', 'v', 'r', 'm', '?']) {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
      })
      get(id).dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
    }
  }
  expect(get('instrument').value).toBe('theremin')
  expect(get('recordError').textContent).toBe('')
  for (const id of ['guides', 'master']) {
    for (const label of [en.unmute, en.mute]) {
      const event = new KeyboardEvent('keydown', {
        key: 'm',
        bubbles: true,
        cancelable: true,
      })
      get(id).dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
      expect(get('muteLabel').textContent).toBe(label)
    }
  }
  get('savePreset').click()
  expect(get('hint').textContent).toBe(en.both)
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'v' }))
  expect(get('style').value).toBe('sparks')
  document.dispatchEvent(new KeyboardEvent('keydown', { key: '2' }))
  expect(get('instrument').value).toBe('accordion')
  expect(get('calibrate').disabled).toBe(false)
  expect(get('easyWrap').hidden).toBe(false)
  expect(get('lesson').options).toHaveLength(3)
  get('practice').click()
  expect(get('task').hidden).toBe(false)
  expect(get('key').disabled).toBe(true)
  expect(get('mode').value).toBe('major')
  expect(get('instruction').textContent).toContain('bellows')
  get('loadPreset').click()
  expect(get('instrument').value).toBe('accordion')
  expect(get('presetStatus').textContent).toBe(en.presetBusy)
  change('language', 'it')
  expect(get('presetStatus').textContent).toBe(itText.presetBusy)
  expect(get('instruction').textContent).toContain('mantice')
  document.dispatchEvent(new KeyboardEvent('keydown', { key: '3' }))
  expect(get('task').hidden).toBe(true)
  expect(get('instrument').value).toBe('piano')
  expect(get('calibrate').disabled).toBe(true)
  expect(get('mode').disabled).toBe(false)
  expect(get('easyWrap').hidden).toBe(true)
  change('language', 'en')
  document.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }))
  expect(get('instrument').value).toBe('theremin')
  document.dispatchEvent(new KeyboardEvent('keydown', { key: '4' }))
  expect(get('instrument').value).toBe('guitar')
  expect(get('calibrate').disabled).toBe(true)
  expect(get('lesson').options).toHaveLength(3)
  change('master', '27')
  get('savePreset').click()
  expect(get('presetStatus').textContent).toBe(en.saved)
  document.dispatchEvent(new KeyboardEvent('keydown', { key: '5' }))
  expect(get('instrument').value).toBe('drums')
  expect(get('calibrate').disabled).toBe(true)
  expect(get('lesson').options).toHaveLength(3)
  expect(get('key').disabled).toBe(true)
  change('master', '78')
  get('loadPreset').click()
  expect(get('master').value).toBe('27')
  expect(get('instrument').value).toBe('guitar')
  expect(get('presetStatus').textContent).toBe(en.loaded)
  const snapshot = JSON.parse(localStorage.getItem('manofonia.v1.last')!)
  expect(snapshot.instrument).toBe('guitar')
  expect(snapshot.camera).toBeUndefined()
  expect(snapshot.file).toBeUndefined()
  expect(snapshot.filterGesture).toBe('rightHeight')
  const help = document.getElementById('helpDialog') as HTMLDialogElement
  help.showModal = vi.fn()
  document.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }))
  expect(help.showModal).toHaveBeenCalledOnce()
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'M' }))
  expect(get('muteLabel').textContent).toBe(en.unmute)
  change('language', 'it')
  expect(get('muteLabel').textContent).toBe(itText.unmute)
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'R' }))
  expect(get('recordError').textContent).toBe(itText.recordError)
  change('language', 'en')
  expect(get('recordError').textContent).toBe(en.recordError)
  get('stop').click()
  expect(track.stop).toHaveBeenCalled()
  expect(get('welcome').hidden).toBe(false)
  expect(document.activeElement).toBe(get('start'))
  expect(get('chosen').textContent).toBe(en.guitar)
  expect(get('firstSteps').textContent).toBe(en.guitarHelp)
  expect(get('artLegend').hidden).toBe(true)
  change('instrument', 'theremin')
  expect(get('chosen').textContent).toBe(en.theremin)
  expect(get('firstSteps').textContent).toBe(en.help)
  expect(get('artLegend').hidden).toBe(false)
  change('camera', 'usb')
  Object.defineProperty(document, 'hidden', {
    value: false,
    configurable: true,
  })
  vi.useFakeTimers()
  get('start').click()
  await vi.advanceTimersByTimeAsync(61000)
  expect(getUserMedia).toHaveBeenLastCalledWith(
    expect.objectContaining({
      video: expect.objectContaining({ deviceId: { exact: 'usb' } }),
    }),
  )
  expect(get('status').textContent).toBe(en.loading)
  ready!()
  for (let i = 0; i < 34; i++) {
    vi.advanceTimersByTime(59)
    emptyFrame!(15)
  }
  expect(get('fps').textContent).toBe('17 FPS')
  expect(get('lowFps').hidden).toBe(false)
  expect(get('slow').hidden).toBe(true)
  for (let i = 0; i < 20; i++) {
    vi.advanceTimersByTime(100)
    emptyFrame!(80)
  }
  expect(get('slow').hidden).toBe(false)
  expect(get('lowFps').hidden).toBe(true)
  vi.advanceTimersByTime(6100)
  emptyFrame!()
  expect(get('cpu').hidden).toBe(false)
  get('cpu').click()
  expect(names.at(-1)).toBe('cpu')
  ready!()
  expect(get('backend').textContent).toBe('CPU')
  expect(get('slow').hidden).toBe(true)
  vi.stubGlobal('MediaRecorder', class {})
  HTMLCanvasElement.prototype.captureStream = vi.fn()
  const ctx = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(null)
  URL.createObjectURL = vi.fn(() => 'blob:clip')
  URL.revokeObjectURL = vi.fn()
  const capture = vi
    .spyOn(recorder, 'capture')
    .mockImplementation(
      (_video, _audio, _options, _scene, done) => () =>
        done(new Blob(['clip'], { type: 'video/webm' })),
    )
  get('record').click()
  get('record').click()
  vi.advanceTimersByTime(3100)
  expect(capture).not.toHaveBeenCalled()
  for (let i = 0; i < 2; i++) {
    get('record').click()
    vi.advanceTimersByTime(3000)
    const scene = capture.mock.calls[i][3]
    expect(get('recordLabel').textContent).toBe(en.finish)
    expect(get('ratio').disabled).toBe(true)
    change('instrument', 'drums')
    expect(scene().caption).toContain(en.theremin)
    expect(scene().keybed).toBeUndefined()
    emptyFrame!()
    expect(scene().keybed).toBe(get('keybed'))
    change('instrument', 'theremin')
    emptyFrame!()
    get('record').click()
    expect(get('ratio').disabled).toBe(false)
    expect(get('download').hidden).toBe(false)
  }
  expect(URL.revokeObjectURL).toHaveBeenCalledOnce()
  expect(midi).not.toHaveBeenCalled()
  get('midiEnabled').click()
  await Promise.resolve()
  change('midiPort', 'loop')
  change('mode', 'free')
  get('midiMute').click()
  twoHands!()
  expect(send).toHaveBeenCalledWith([144, 60, 64], undefined)
  vi.advanceTimersByTime(151)
  expect(send).toHaveBeenCalledWith([128, 60, 0], undefined)
  twoHands!()
  send.mockClear()
  capture.mockRestore()
  Object.defineProperty(document, 'hidden', { value: true })
  document.dispatchEvent(new Event('visibilitychange'))
  expect(send).toHaveBeenCalledWith([128, 60, 0], undefined)
  expect(send).toHaveBeenCalledWith([176, 123, 0], undefined)
  send.mockClear()
  vi.advanceTimersByTime(100000)
  expect(get('stage').hidden).toBe(false)
  Object.defineProperty(document, 'hidden', { value: false })
  document.dispatchEvent(new Event('visibilitychange'))
  vi.advanceTimersByTime(14999)
  expect(get('stage').hidden).toBe(false)
  vi.advanceTimersByTime(1)
  expect(get('status').textContent).toBe(en.model)
  expect(send).toHaveBeenCalledWith([224, 0, 64], undefined)
  expect(get('midiStatus').textContent).toBe(en.midiOff)
  ctx.mockRestore()
  let grant!: (stream: MediaStream) => void
  getUserMedia.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        grant = resolve
      }),
  )
  get('start').click()
  await vi.advanceTimersByTimeAsync(0)
  window.dispatchEvent(new Event('pagehide'))
  const release = vi.fn()
  grant({ getTracks: () => [{ stop: release }] } as unknown as MediaStream)
  await vi.advanceTimersByTimeAsync(0)
  expect(release).toHaveBeenCalledOnce()
  expect(video.srcObject).toBeNull()
  vi.useRealTimers()
})
