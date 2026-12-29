import './ui/style.css'
import it from './ui/it'
import en from './ui/en'
import { Voice } from './audio/voice'
import { Visuals, nextStyle, type Style } from './visuals/styles'
import { drawHands, percent, type Labels } from './visuals/overlay'
import { initRecord, localizeRecord, finishRecording } from './ui/record'
import {
  initSong,
  localizeSong,
  hasSong,
  inEffects,
  gesturesToTrack,
  closeSong,
  toggleSong,
} from './ui/song'
import { Hand, type Side } from './gestures/hands'
import {
  pitch,
  pitchSide,
  frequency,
  height,
  notes,
  type Mode,
} from './instruments/theremin'
import { cameraError, openCamera } from './tracking/camera'
import type { Reply } from './tracking/hands.worker'

type Key = keyof typeof it
const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T
const select = (id: string) => el<HTMLSelectElement>(id)
const video = document.querySelector('video')!
const overlay = el<HTMLCanvasElement>('overlay')
const style = select('style'),
  autoStyle = el<HTMLInputElement>('autoStyle')
let visual = new Visuals(),
  lite = false,
  cycleAt = 0
function cycle(auto = false) {
  style.value = nextStyle(style.value as Style, auto)
  cycleAt = performance.now() + 12000
}
el('nextStyle').onclick = () => cycle()
style.onchange = autoStyle.onchange = () => {
  cycleAt = performance.now() + 12000
}
const showHands = el<HTMLInputElement>('showHands')
let handLabels: Labels = { Left: [], Right: [] }
let pen: CanvasRenderingContext2D | null = null
const camera = select('camera'),
  mode = select('mode'),
  key = select('key')
const language = select('language'),
  lefty = el<HTMLInputElement>('lefty')
const start = el<HTMLButtonElement>('start'),
  calibrate = el<HTMLButtonElement>('calibrate')
let t = it,
  status: Key | undefined
let devices: MediaDeviceInfo[] = []
let voice: Voice | undefined
let worker: Worker | undefined
let muted = false
let hands = { Left: new Hand(), Right: new Hand() }
let previous: number | undefined
let area = { top: 0.15, bottom: 0.85 }
let sample: { until: number; top: number; bottom: number } | undefined
let notice: Key | undefined,
  noticeUntil = 0
let callback = 0,
  watchdog = 0

// Two families of waveforms illustrate the two hand controls.
for (const sign of [-1, 1]) {
  for (let n = 0; n < 25; n++) {
    const wave = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    const y = 260 + sign * (92 - n * 3)
    wave.setAttribute(
      'd',
      `M -20 ${y} C 120 ${y} 140 ${260 - sign * (420 - n * 10)} 300 260 S 480 ${y} 620 ${y}`,
    )
    wave.setAttribute('fill', 'none')
    wave.setAttribute('stroke', sign === 1 ? '#84edc4' : '#ff9164')
    wave.setAttribute('stroke-width', '1.7')
    el('waves').append(wave)
  }
}

function cameraList() {
  const id = camera.value
  camera.replaceChildren(new Option(t.defaultCamera, ''))
  devices.forEach((d, i) => {
    if (d.deviceId)
      camera.add(new Option(d.label || t.camera + ' ' + (i + 1), d.deviceId))
  })
  if (devices.some((d) => d.deviceId === id)) camera.value = id
}
async function refresh() {
  try {
    devices = (await navigator.mediaDevices.enumerateDevices()).filter(
      (d) => d.kind === 'videoinput',
    )
    cameraList()
  } catch {
    /* Permission may be needed before enumeration. */
  }
}
function show(key?: Key) {
  status = key
  el('status').textContent = key ? t[key] : ''
}
function labels() {
  key.disabled = mode.value === 'free' && !hasSong()
  mode.disabled =
    lefty.disabled =
    el<HTMLInputElement>('master').disabled =
      inEffects()
  el('title').textContent = inEffects() ? t.effects : 'Theremin'
  el('left').textContent = t.left + ' · ' + (lefty.checked ? t.pitch : t.volume)
  el('right').textContent =
    t.right + ' · ' + (lefty.checked ? t.volume : t.pitch)
  if (inEffects()) {
    el('left').textContent = t.left
    el('right').textContent = t.right
  }
  el('muteLabel').textContent = muted ? t.unmute : t.mute
  el('mute').setAttribute('aria-pressed', String(muted))
}
function translate() {
  t = language.value === 'it' ? it : en
  document.documentElement.lang = language.value
  language.setAttribute('aria-label', t.language)
  document
    .querySelectorAll<HTMLElement>('[data-t]')
    .forEach((node) => (node.textContent = t[node.dataset.t as Key]))
  cameraList()
  show(status)
  localizeSong(t)
  localizeRecord(t)
  labels()
}
function toggleMute() {
  muted = !muted
  voice?.mute(muted)
  if (muted) voice?.silence()
  labels()
}
function stop(error?: Key) {
  finishRecording()
  video.cancelVideoFrameCallback?.(callback)
  clearTimeout(watchdog)
  worker?.terminate()
  worker = undefined
  closeSong()
  voice?.close()
  voice = undefined
  const stream = video.srcObject as MediaStream | null
  stream?.getTracks().forEach((track) => track.stop())
  video.srcObject = null
  hands = { Left: new Hand(), Right: new Hand() }
  visual = new Visuals()
  pen?.clearRect(0, 0, overlay.width, overlay.height)
  previous = sample = notice = undefined
  muted = calibrate.disabled = start.disabled = camera.disabled = false
  el('welcome').hidden = false
  el('stage').hidden = true
  el('slow').hidden = true
  show(error)
  labels()
  void refresh()
}

function render(now: number, age: number) {
  if (autoStyle.checked && now >= cycleAt) cycle(true)
  handLabels = { Left: [], Right: [] }
  perform(now, age)
  if (!pen && (hands.Left.at(now) || hands.Right.at(now)))
    pen = overlay.getContext('2d')
  if (pen) {
    pen.clearRect(0, 0, overlay.width, overlay.height)
    if (voice && style.value !== 'off')
      visual.draw(pen, style.value as Style, now, hands, voice.spectrum(), lite)
    if (showHands.checked) drawHands(pen, hands, now, handLabels)
  }
}

function perform(now: number, age: number) {
  const left = hands.Left.at(now),
    right = hands.Right.at(now)
  for (const side of ['Left', 'Right'] as Side[]) {
    const p = hands[side].at(now),
      dot = el(side)
    dot.hidden = !p
    if (p) {
      dot.style.left = p.x * 100 + '%'
      dot.style.top = p.y * 100 + '%'
    }
  }
  if (sample && left && right) {
    sample.top = Math.min(sample.top, Math.max(left.y, right.y))
    sample.bottom = Math.max(sample.bottom, Math.min(left.y, right.y))
  }
  el('hint').textContent = sample
    ? t.move +
      ' · ' +
      Math.max(0, Math.ceil((sample.until - now) / 1000)) +
      ' s'
    : notice && now < noticeUntil
      ? t[notice]
      : !left || !right
        ? t.both
        : ''
  if (inEffects()) {
    const reset = gesturesToTrack(hands, now, area, !!sample, handLabels)
    if (!sample)
      el('hint').textContent = reset
        ? t.original
        : !left && !right
          ? t.both
          : ''
    previous = undefined
    el('note').textContent = ''
    return
  }
  if (!left || !right || sample) {
    handLabels.Left = [lefty.checked ? t.pitch : t.volume]
    handLabels.Right = [lefty.checked ? t.volume : t.pitch]
    previous = undefined
    el('note').textContent = '·'
    voice?.silence()
    return
  }
  const [melody, volume] =
    pitchSide(lefty.checked) === 'Left' ? [left, right] : [right, left]
  previous = pitch(
    height(melody, area),
    mode.value as Mode,
    Number(key.value),
    previous,
  )
  const midi = Math.round(previous)
  el('note').textContent = notes[midi % 12] + (Math.floor(midi / 12) - 1)
  handLabels[pitchSide(lefty.checked)] = [
    t.noteName + '  ' + el('note').textContent,
    Math.round(frequency(previous)) + ' Hz',
  ]
  handLabels[pitchSide(!lefty.checked)] = [
    t.volume + '  ' + percent(height(volume, area)),
  ]
  if (!muted)
    voice?.play(
      frequency(previous),
      (height(volume, area) * el<HTMLInputElement>('master').valueAsNumber) /
        100,
      age,
    )
}

function track() {
  const session = new Worker(
    new URL('./tracking/hands.worker.ts', import.meta.url),
    { type: 'module' },
  )
  worker = session
  let frames = 0,
    since = 0,
    latency = 0
  const fail = () => {
    if (session === worker) stop('model')
  }
  const timeout = () => {
    clearTimeout(watchdog)
    watchdog = window.setTimeout(fail, 15000)
  }
  timeout()
  session.onerror = fail
  const next = () => {
    callback = video.requestVideoFrameCallback(async () => {
      const time = performance.now()
      try {
        const bitmap = await createImageBitmap(video, {
          resizeWidth: 640,
          resizeHeight: 480,
        })
        if (session !== worker) return bitmap.close()
        session.postMessage({ bitmap, time }, [bitmap])
      } catch {
        fail()
      }
    })
  }
  session.onmessage = ({ data }: MessageEvent<Reply>) => {
    if (session !== worker) return
    if (data.type === 'error') return fail()
    timeout()
    const now = performance.now()
    el('backend').textContent = data.backend
    if (data.type === 'ready') {
      el('welcome').hidden = true
      el('stage').hidden = false
      el('latency').textContent = el('fps').textContent = '…'
      since = now
      cycleAt = now + 12000
      render(now, 0)
    } else {
      for (const p of data.palms) hands[p.side].update(p, data.time)
      // Never extend the release deadline when only one hand is visible.
      const age = now - data.time
      render(
        now,
        Math.max(
          age,
          now - Math.min(hands.Left.lastSeen, hands.Right.lastSeen),
        ),
      )
      latency += age
      frames++
      if (now - since >= 1000) {
        const fps = Math.round((frames * 1000) / (now - since))
        el('fps').textContent = fps + ' FPS'
        el('latency').textContent = Math.round(latency / frames) + ' ms'
        lite = fps < 20
        el('slow').hidden = !lite
        since = now
        frames = latency = 0
      }
    }
    next()
  }
}

start.onclick = async () => {
  if (
    !navigator.mediaDevices?.getUserMedia ||
    !video.requestVideoFrameCallback ||
    !window.Worker
  )
    return show('unsupported')
  start.disabled = camera.disabled = true
  show('wait')
  try {
    voice = new Voice()
    await voice.context.resume()
  } catch {
    return stop('audio')
  }
  try {
    const stream = await openCamera(camera.value)
    video.srcObject = stream
    stream.getVideoTracks()[0].onended = () => {
      if (video.srcObject === stream) stop('missing')
    }
    await video.play()
  } catch (error) {
    return stop(cameraError(error))
  }
  show('loading')
  try {
    track()
  } catch {
    stop('model')
  }
}
calibrate.onclick = () => {
  voice?.silence()
  calibrate.disabled = true
  const current = (sample = {
    until: performance.now() + 5000,
    top: 1,
    bottom: 0,
  })
  window.setTimeout(() => {
    if (sample !== current) return
    const valid = current.bottom - current.top >= 0.25
    if (valid) {
      area = { top: current.top, bottom: current.bottom }
      el('zone').style.top = area.top * 100 + '%'
      el('zone').style.bottom = (1 - area.bottom) * 100 + '%'
    }
    sample = undefined
    notice = valid ? 'ready' : 'retry'
    noticeUntil = performance.now() + 2200
    calibrate.disabled = false
  }, 5000)
}
el('mute').onclick = toggleMute
el('stop').onclick = () => stop()
document.addEventListener('keydown', (e) => {
  if (
    el('stage').hidden ||
    e.repeat ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    (e.target as HTMLElement)?.matches?.('input[type=number]')
  )
    return
  if (
    e.code === 'Space' &&
    hasSong() &&
    !(e.target as HTMLElement)?.matches?.('select,input,summary')
  ) {
    e.preventDefault()
    toggleSong()
    return
  }
  if (e.key.toLowerCase() === 'r') {
    e.preventDefault()
    el('record').click()
  }
  if (e.key.toLowerCase() === 'v') {
    e.preventDefault()
    cycle()
  }
  if (e.key.toLowerCase() === 'm') {
    e.preventDefault()
    toggleMute()
  }
})
window.addEventListener('pagehide', () => stop())
document.addEventListener('visibilitychange', () => {
  if (document.hidden) finishRecording()
  if (document.hidden && worker && !muted) toggleMute()
})
mode.onchange = () => {
  labels()
  previous = undefined
}
key.onchange = () => {
  previous = undefined
}
lefty.onchange = () => {
  previous = undefined
  labels()
}
language.onchange = translate
initSong(() => voice, labels)
initRecord(
  video,
  () => voice,
  () => {
    const now = performance.now()
    return {
      area,
      left: hands.Left.at(now),
      right: hands.Right.at(now),
      caption: el('title').textContent + '  ' + el('note').textContent,
      overlay: showHands.checked || style.value !== 'off' ? overlay : undefined,
    }
  },
)
language.value = navigator.language.toLowerCase().startsWith('it') ? 'it' : 'en'
notes.forEach((name, i) => key.add(new Option(name, String(i))))
translate()
void refresh()
navigator.mediaDevices?.addEventListener('devicechange', refresh)
