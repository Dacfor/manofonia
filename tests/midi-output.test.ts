// @vitest-environment jsdom
import { afterEach, beforeEach, it, vi, expect } from 'vitest'
import html from '../index.html?raw'
import { MidiOutputPanel } from '../src/midi/output'
import en from '../src/ui/en'

const get = (id: string) =>
  document.getElementById('midi' + id) as HTMLInputElement
const change = (id: string, value: string) => {
  get(id).value = value
  get(id).dispatchEvent(new Event('change'))
}
const port = (id: string) => ({
  id,
  name: id,
  state: 'connected',
  send: vi.fn(),
  clear: vi.fn(),
})
const access = () => ({
  outputs: new Map<string, ReturnType<typeof port>>(),
  onstatechange: null as null | (() => void),
})
const frame = { kind: 'theremin' as const, pitch: 60, volume: 0.5, glide: true }
const request = vi.fn()
const silence = vi.fn()
const panel = () => new MidiOutputPanel(() => en, silence)
beforeEach(() => {
  document.documentElement.innerHTML = html
  localStorage.clear()
  request.mockReset()
  Object.defineProperty(navigator, 'requestMIDIAccess', {
    value: request,
    configurable: true,
  })
})
afterEach(() => vi.useRealTimers())

it('does not request permission at startup, reports refusal and tolerates unavailable browsers', async () => {
  panel()
  expect(request).not.toHaveBeenCalled()
  request.mockRejectedValueOnce(Error('denied'))
  get('Enabled').click()
  await Promise.resolve()
  expect(request).toHaveBeenCalledWith({ sysex: false })
  expect(get('Status').textContent).toBe(en.midiDenied)
  expect(get('Enabled').checked).toBe(false)
  Object.defineProperty(navigator, 'requestMIDIAccess', { value: undefined })
  panel()
  expect(get('Enabled').disabled).toBe(true)
  expect(get('Status').textContent).toBe(en.midiUnsupported)
})
it('ignores a late request after switching off', async () => {
  const a = access()
  request.mockResolvedValue(a)
  panel()
  get('Enabled').click()
  get('Enabled').click()
  await Promise.resolve()
  expect(a.onstatechange).toBeNull()
  expect(get('Status').textContent).toBe(en.midiOff)
})
it('requires an explicit choice, recovers only the selected port, and handles unplug exceptions', async () => {
  const a = access(),
    p = port('loop'),
    other = port('hardware')
  request.mockResolvedValue(a)
  const m = panel()
  get('Enabled').click()
  await Promise.resolve()
  expect(get('Status').textContent).toBe(en.midiEmpty)
  a.outputs.set('loop', p).set('hardware', other)
  a.onstatechange!()
  expect(m.connected).toBe(false)
  change('Port', 'loop')
  get('Mute').click()
  expect(m.quiet).toBe(true)
  expect(silence).toHaveBeenCalled()
  m.play(frame, 0)
  p.state = 'disconnected'
  p.send.mockImplementationOnce(() => {
    throw Error('gone')
  })
  a.onstatechange!()
  expect(get('Status').textContent).toBe(en.midiDisconnected)
  expect(m.quiet).toBe(false)
  expect(other.send).not.toHaveBeenCalled()
  p.state = 'connected'
  a.onstatechange!()
  expect(p.send).toHaveBeenCalledWith([128, 60, 0], undefined)
  expect(get('Status').textContent).toBe(en.midiReady)
  m.play(frame, 10)
  change('Port', 'hardware')
  expect(p.send).toHaveBeenCalledWith([176, 123, 0], undefined)
  expect(other.send).not.toHaveBeenCalled()
  m.play(frame, 20)
  get('Enabled').click()
  expect(other.send).toHaveBeenCalledWith([128, 60, 0], undefined)
  expect(a.onstatechange).toBeNull()
  expect(localStorage.getItem('manofonia.v1.midiPort')).toBe('"hardware"')
})
it('resets the old channel, latches panic until hands leave, and times out percussion without frames', async () => {
  vi.useFakeTimers()
  const a = access(),
    p = port('synth')
  a.outputs.set(p.id, p)
  request.mockResolvedValue(a)
  const m = panel()
  m.configure('theremin')
  get('Enabled').click()
  await Promise.resolve()
  change('Port', 'synth')
  m.play(frame, 0)
  change('Channel', '4')
  expect(p.send).toHaveBeenCalledWith([128, 60, 0], undefined)
  m.play(frame, 0)
  get('Panic').click()
  expect(p.send).toHaveBeenCalledWith([131, 60, 0], undefined)
  expect(p.send).toHaveBeenCalledWith([179, 123, 0], undefined)
  expect(p.send).toHaveBeenCalledWith([227, 0, 64], undefined)
  p.send.mockClear()
  m.play(frame, 0)
  expect(p.send).not.toHaveBeenCalled()
  m.lost(true)
  m.play(frame, 0)
  expect(p.send).toHaveBeenCalledWith([147, 60, 127], undefined)
  m.configure('drums')
  expect(p.send).toHaveBeenCalledWith([131, 60, 0], undefined)
  m.play({ kind: 'drums', pad: 'clap', velocity: 1 }, performance.now())
  expect(p.send).toHaveBeenCalledWith([153, 39, 127], undefined)
  vi.advanceTimersByTime(65)
  expect(p.send).toHaveBeenCalledWith([137, 39, 0], undefined)
  m.lost(true)
  expect(p.send).toHaveBeenCalledWith([185, 123, 0], undefined)
  p.send.mockClear()
  m.lost(true)
  expect(p.send).not.toHaveBeenCalled()
})
