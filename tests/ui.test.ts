// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import html from '../index.html?raw'
import en from '../src/ui/en'
import itText from '../src/ui/it'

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
      enumerateDevices: async () => [],
      addEventListener: vi.fn(),
    },
  })
  const video = document.querySelector('video')!
  video.requestVideoFrameCallback = vi.fn(() => 1)
  video.play = vi.fn(async () => {})
  let ready: () => void
  let emptyFrame: () => void
  const names: string[] = []
  vi.stubGlobal(
    'Worker',
    class {
      onmessage!: (e: unknown) => void
      constructor(_url: URL, opts: WorkerOptions) {
        names.push(opts.name!)
        emptyFrame = () =>
          this.onmessage({
            data: {
              type: 'frame',
              backend: 'GPU',
              palms: [],
              time: performance.now(),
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
  change('language', 'it')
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
  change('instrument', 'theremin')
  Object.defineProperty(document, 'hidden', {
    value: false,
    configurable: true,
  })
  vi.useFakeTimers()
  get('start').click()
  await vi.advanceTimersByTimeAsync(61000)
  expect(get('status').textContent).toBe(en.loading)
  ready!()
  vi.advanceTimersByTime(6100)
  emptyFrame!()
  expect(get('cpu').hidden).toBe(false)
  get('cpu').click()
  expect(names.at(-1)).toBe('cpu')
  ready!()
  expect(get('backend').textContent).toBe('CPU')
  Object.defineProperty(document, 'hidden', { value: true })
  document.dispatchEvent(new Event('visibilitychange'))
  vi.advanceTimersByTime(100000)
  expect(get('stage').hidden).toBe(false)
  Object.defineProperty(document, 'hidden', { value: false })
  document.dispatchEvent(new Event('visibilitychange'))
  vi.advanceTimersByTime(14999)
  expect(get('stage').hidden).toBe(false)
  vi.advanceTimersByTime(1)
  expect(get('status').textContent).toBe(en.model)
  vi.useRealTimers()
})
