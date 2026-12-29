import type it from './it'
import { Track, bpmOf, tapTempo, peaks } from '../audio/track'
import type { Voice } from '../audio/voice'
import {
  Controls,
  defaults,
  dry,
  gestures,
  intensity,
  type Effect,
  type Gesture,
  type Values,
} from '../gestures/effects'
import type { Hand } from '../gestures/hands'
import { percent, sides, type Labels } from '../visuals/overlay'

const node = (id: string) => document.getElementById(id)!
const input = (id: string) => node(id) as HTMLInputElement
const session = node('session') as HTMLSelectElement
const clock = (s: number) =>
  Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
const taps: number[] = []
const controls = new Controls()
let track: Track | undefined
let status: 'decoding' | 'unreadable' | undefined
let token = 0,
  timer = 0
let t: typeof it

const rows = (Object.keys(defaults) as Effect[]).map((effect) => {
  const row = document.createElement('div')
  row.innerHTML =
    '<label class="row"><input type="checkbox" checked><span></span></label><select></select><input type="range" value="100">'
  const active = row.querySelector('input')!
  const choice = row.querySelector('select')!
  const amount = row.querySelector('input[type=range]') as HTMLInputElement
  active.id = effect + 'Enabled'
  choice.id = effect + 'Gesture'
  amount.id = effect + 'Depth'
  for (const gesture of gestures) choice.add(new Option('', gesture))
  choice.value = defaults[effect]
  active.onchange = () => (choice.disabled = amount.disabled = !active.checked)
  node('routes').append(row)
  return { row, effect, active, choice, amount }
})

export const hasSong = () => !!track
export function restoreTrackSettings() {
  for (const { active, choice, amount } of rows)
    choice.disabled = amount.disabled = !active.checked
  track?.setLoop(input('loop').checked)
  track?.setTempo(+input('bpm').value)
  track?.setVolume(+input('trackVolume').value / 100)
}
export const inEffects = () => !!track && session.value === 'effects'
export let liveEffects: Values | undefined
export function lessonMappings() {
  const undo = rows.map(({ effect, active, choice, amount }) => {
    const prev = {
      checked: active.checked,
      choice: choice.value,
      amount: amount.value,
    }
    active.checked = true
    choice.value = defaults[effect]
    amount.value = '100'
    active.disabled = amount.disabled = choice.disabled = true
    return () => {
      active.disabled = false
      active.checked = prev.checked
      choice.value = prev.choice
      amount.value = prev.amount
      amount.disabled = choice.disabled = !prev.checked
    }
  })
  return () => undo.forEach((fn) => fn())
}

function update() {
  node('play').textContent = track?.playing ? t.halt : t.play
  node('fileStatus').textContent = status ? t[status] : ''
  node('mapping').hidden = !inEffects()
  node('transport').hidden = !track
  if (track) {
    const position = track.position
    node('time').textContent =
      clock(position) + ' / ' + clock(track.buffer.duration)
    node('cursor').style.left = (100 * position) / track.buffer.duration + '%'
  }
  if (!track?.playing) clearInterval(timer)
}

export function localizeSong(strings: typeof it) {
  t = strings
  for (const { row, effect, choice, amount } of rows) {
    row.querySelector('span')!.textContent = t[effect]
    choice.setAttribute('aria-label', t[effect] + ' · ' + t.gesture)
    amount.setAttribute('aria-label', t[effect] + ' · ' + t.depth)
    for (const option of choice.options)
      option.textContent = t[option.value as Gesture]
  }
  update()
}

export function toggleSong() {
  if (!track) return
  if (track.playing) track.stop()
  else {
    track.play()
    timer = window.setInterval(update, 100)
  }
  update()
}

export function closeSong() {
  token++
  track?.dispose()
  track = undefined
  status = undefined
  session.value = 'instrument'
  node('mapping').removeAttribute('open')
  node('filename').textContent = ''
  update()
}

export function initSong(voice: () => Voice | undefined, changed: () => void) {
  node('choose').onclick = () => input('file').click()
  input('file').onchange = async () => {
    const file = input('file').files?.[0],
      audio = voice()
    if (!file || !audio) return
    input('file').value = ''
    const current = ++token
    status = 'decoding'
    update()
    try {
      if (!/\.(mp3|wav)$/i.test(file.name)) throw Error()
      const buffer = await audio.context.decodeAudioData(
        await file.arrayBuffer(),
      )
      if (token !== current) return
      const next = new Track(audio.context, audio.mix, buffer, update)
      track?.dispose()
      track = next
      status = undefined
      node('filename').textContent = file.name
      track.setTempo(+input('bpm').value)
      track.setLoop(input('loop').checked)
      track.setVolume(+input('trackVolume').value / 100)
      const canvas = node('waveform') as HTMLCanvasElement
      const pen = canvas.getContext('2d')!
      pen.clearRect(0, 0, 800, 56)
      pen.fillStyle = '#14745f'
      peaks(buffer.getChannelData(0), 400).forEach((peak, i) => {
        const h = Math.min(28, 1 + peak * 27)
        pen.fillRect(i * 2, 28 - h, 1.5, h * 2)
      })
      changed()
    } catch {
      if (token !== current) return
      status = 'unreadable'
    }
    update()
  }
  node('play').onclick = toggleSong
  input('loop').onchange = () => track?.setLoop(input('loop').checked)
  input('trackVolume').oninput = () =>
    track?.setVolume(+input('trackVolume').value / 100)
  const tempo = (value: number) => {
    input('bpm').value = String(bpmOf(value))
    track?.setTempo(value)
  }
  input('bpm').onchange = () => tempo(+input('bpm').value)
  node('tap').onclick = () => {
    const bpm = tapTempo(taps, performance.now())
    if (bpm) tempo(bpm)
  }
  session.onchange = () => {
    voice()?.silence()
    track?.apply(dry())
    ;(node('mapping') as HTMLDetailsElement).open = inEffects()
    update()
    changed()
  }
}

export function gesturesToTrack(
  hands: Record<'Left' | 'Right', Hand>,
  now: number,
  area: { top: number; bottom: number },
  calibrating: boolean,
  labels: Labels,
  aspect: number,
) {
  const signals = controls.read(
    hands.Left.at(now),
    hands.Right.at(now),
    now,
    area,
    aspect,
  )
  const fx = dry()
  if (!calibrating && !controls.reset) {
    for (const { effect, active, choice, amount } of rows)
      if (active.checked)
        fx[effect] = intensity(
          effect,
          signals[choice.value as Gesture],
          +amount.value / 100,
        )
  }
  track?.apply(fx)
  liveEffects =
    track?.playing && !controls.reset && !calibrating ? fx : undefined
  for (const { effect, active, choice } of rows) {
    if (!active.checked) continue
    for (const side of sides) {
      if (
        choice.value === 'distance' ||
        choice.value.startsWith(side.toLowerCase())
      ) {
        labels[side].push(t[effect] + '  ' + percent(fx[effect]))
      }
    }
  }
  return controls.reset
}
