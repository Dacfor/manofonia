import './ui/style.css'
import it from './ui/it'
import en from './ui/en'
import { Voice } from './audio/voice'
import { MidiOutputPanel } from './midi/output'
import { initPreferences } from './ui/preferences'
import { Guitar, harmony, drawGuitar } from './instruments/guitar'
import { Drums, drawDrums, pads, padAt } from './instruments/drums'
import {
  Keys,
  keyboard,
  chordNames,
  minorChordNames,
  nameOf,
  type Instrument,
  type Sample,
} from './instruments/keys'
import { drawKeys } from './visuals/keybed'
import {
  initLessons,
  lessonsFor,
  checkLesson,
  activeTarget,
  endLesson,
} from './ui/learn'
import { colors } from './visuals/overlay'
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
  liveEffects,
  lessonMappings,
  restoreTrackSettings,
} from './ui/song'
import { Hand, acceptFrame, type Side } from './gestures/hands'
import {
  pitch,
  pitchSide,
  frequency,
  height,
  notes,
  type Mode,
} from './instruments/theremin'
import { cameraError, openCamera, frameSize } from './tracking/camera'
import { TrackingLoad } from './tracking/load'
import type { Reply } from './tracking/hands.worker'

type Key = keyof typeof it
const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T
const select = (id: string) => el<HTMLSelectElement>(id)
const video = document.querySelector('video')!
const instrument = select('instrument')
const easy = el<HTMLInputElement>('easy')
const keybed = el<HTMLCanvasElement>('keybed')
let keyboardState = new Keys()
let guitar = new Guitar(),
  drums = new Drums()
let performanceData: Sample = { notes: [] }
let lessonLock = false
let lastBed = ''
// Recording can run between a selection change and the next tracking result.
// Publish the guide choice and caption together with the rendered frame.
let recordedGuides: { caption: string; keybed?: HTMLCanvasElement } = {
  caption: '',
}
const kind = () => instrument.value as Instrument
function scale() {
  return keyboard(mode.value as Mode, +key.value)
}
const overlay = el<HTMLCanvasElement>('overlay')
const skeleton = el<HTMLCanvasElement>('skeleton')
let handPen: CanvasRenderingContext2D | null = null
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
const midiOut = new MidiOutputPanel(
  () => t,
  () => voice?.silence(),
)
let worker: Worker | undefined
let generation = 0
let calibratedCamera = ''
let muted = false
let hands = { Left: new Hand(), Right: new Hand() }
let previous: number | undefined
let area = { top: 0.15, bottom: 0.85 }
let sample: { until: number; top: number; bottom: number } | undefined
let notice: Key | undefined,
  noticeUntil = 0
let callback = 0,
  watchdog = 0
let expiry = 0
let aspect = 4 / 3
let rearm: (() => void) | undefined
let forceCpu = new URLSearchParams(location.search).has('cpu')
const cpu = el('cpu')

function resizeStage() {
  aspect = frameSize(video.videoWidth, video.videoHeight).aspect
  video.parentElement!.style.setProperty('--aspect', String(aspect))
  for (const layer of [keybed, skeleton, overlay])
    layer.height = Math.round(layer.width / aspect)
  lastBed = ''
  visual = new Visuals()
}
video.addEventListener('resize', resizeStage)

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
  const effect = inEffects(),
    percussion = kind() === 'drums',
    strings = kind() === 'guitar',
    accordion = kind() === 'accordion',
    piano = kind() === 'piano'
  lessonsFor(effect ? 'effects' : kind(), t)
  midiOut.configure(effect ? 'effects' : kind())
  key.disabled = lessonLock || (mode.value === 'free' && !hasSong())
  el<HTMLInputElement>('master').disabled = effect
  instrument.disabled = effect
  const fixed = !effect && (piano || strings || percussion)
  if (fixed) sample = undefined
  calibrate.disabled = fixed || !!sample
  mode.disabled = effect || lessonLock || percussion
  lefty.disabled = effect || piano || percussion
  if (percussion && !effect) key.disabled = true
  mode.options[0].disabled = kind() !== 'theremin'
  mode.options[3].disabled = strings
  el('zone').hidden = !effect && kind() !== 'theremin'
  el('easyWrap').hidden = !accordion || effect
  easy.disabled = lessonLock
  el('keyHelp').hidden = effect || kind() === 'theremin'
  el('keyHelp').textContent = piano ? t.pianoHelp : t.accHelp + ' ' + t.reverse
  if (strings) el('keyHelp').textContent = t.guitarHelp + ' ' + t.reverse
  if (percussion) el('keyHelp').textContent = t.drumHelp
  el('title').textContent = effect ? t.effects : t[kind()]
  // The welcome screen introduces the instrument that Start will open,
  // which after a reload is the one saved last, not always the theremin.
  el('chosen').textContent = t[kind()]
  el('firstSteps').textContent = {
    theremin: t.help,
    accordion: t.accHelp,
    piano: t.pianoHelp,
    guitar: t.guitarHelp,
    drums: t.drumHelp,
  }[kind()]
  el('artLegend').hidden = kind() !== 'theremin'
  el('left').textContent = t.left + ' · ' + (lefty.checked ? t.pitch : t.volume)
  el('right').textContent =
    t.right + ' · ' + (lefty.checked ? t.volume : t.pitch)
  if (accordion) {
    el('left').textContent =
      t.left + ' · ' + (lefty.checked ? t.press : t.bellows)
    el('right').textContent =
      t.right + ' · ' + (lefty.checked ? t.bellows : t.press)
  }
  if (piano) {
    el('left').textContent = t.left + ' · ' + t.press
    el('right').textContent = t.right + ' · ' + t.press
  }
  if (percussion) {
    el('left').textContent = t.left + ' · ' + t.hit
    el('right').textContent = t.right + ' · ' + t.hit
  }
  if (strings) {
    el('left').textContent =
      t.left + ' · ' + (lefty.checked ? t.strum : t.chord)
    el('right').textContent =
      t.right + ' · ' + (lefty.checked ? t.chord : t.strum)
  }
  colors.Left = effect
    ? '#84ffda'
    : accordion
      ? '#fca3ff'
      : piano
        ? '#7ad8ff'
        : '#84ffda'
  colors.Right = effect
    ? '#ff9865'
    : accordion
      ? '#ffe079'
      : piano
        ? '#b9a0ff'
        : '#ff9865'
  document.documentElement.style.setProperty('--handLeft', colors.Left)
  document.documentElement.style.setProperty('--handRight', colors.Right)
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
  if (muted) midiOut.panic()
  voice?.mute(muted)
  if (muted) voice?.silence()
  labels()
}
function stop(error?: Key) {
  midiOut.disable()
  generation++
  clearTimeout(expiry)
  endLesson()
  keyboardState = new Keys()
  guitar = new Guitar()
  drums = new Drums()
  finishRecording()
  video.cancelVideoFrameCallback?.(callback)
  clearTimeout(watchdog)
  rearm = undefined
  cpu.hidden = true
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
  handPen?.clearRect(0, 0, skeleton.width, skeleton.height)
  previous = sample = notice = undefined
  muted = calibrate.disabled = start.disabled = camera.disabled = false
  el('welcome').hidden = false
  el('stage').hidden = true
  el('slow').hidden = true
  el('lowFps').hidden = true
  lite = false
  if (!document.hidden) start.focus()
  show(error)
  labels()
  void refresh()
}

function render(now: number) {
  if (autoStyle.checked && now >= cycleAt) cycle(true)
  handLabels = { Left: [], Right: [] }
  performanceData = { notes: [] }
  perform(now)
  checkLesson(now, performanceData, inEffects() ? liveEffects : undefined)
  const goal = activeTarget()
  keybed.hidden = inEffects() || (kind() === 'theremin' && !goal)
  if (!keybed.hidden) {
    const stamp = [
      kind(),
      mode.value,
      key.value,
      area.top,
      area.bottom,
      goal?.note,
      goal?.volume,
      goal?.chord,
      goal?.drum,
      language.value,
      ...drums.active(now),
      lefty.checked,
      guitar.fret,
      ...performanceData.notes,
    ].join(':')
    if (stamp !== lastBed) {
      const ctx = keybed.getContext('2d')
      if (ctx && kind() === 'drums')
        drawDrums(ctx, t, drums.active(now), goal?.drum)
      else if (ctx && kind() === 'guitar')
        drawGuitar(
          ctx,
          lefty.checked,
          harmony(+key.value, mode.value === 'minor'),
          guitar.fret,
          goal?.chord,
        )
      else if (ctx)
        drawKeys(ctx, kind(), scale(), performanceData.notes, area, goal)
      lastBed = stamp
    }
  }
  if (!pen && (hands.Left.at(now) || hands.Right.at(now)))
    pen = overlay.getContext('2d')
  if (pen) {
    pen.clearRect(0, 0, overlay.width, overlay.height)
    if (
      voice &&
      style.value !== 'off' &&
      (hands.Left.at(now) || hands.Right.at(now))
    )
      visual.draw(pen, style.value as Style, now, hands, voice.spectrum(), lite)
    handPen ??= skeleton.getContext('2d')
    handPen?.clearRect(0, 0, skeleton.width, skeleton.height)
    if (showHands.checked && handPen) drawHands(handPen, hands, now, handLabels)
  }
  recordedGuides = {
    caption: el('title').textContent + '  ' + el('note').textContent,
    keybed: kind() !== 'theremin' && !inEffects() ? keybed : undefined,
  }
}

function perform(now: number) {
  const left = hands.Left.at(now),
    right = hands.Right.at(now)
  const output =
    midiOut.connected && !muted && !document.hidden && !sample
      ? midiOut
      : undefined
  const internal = !muted && !midiOut.quiet
  if (!left && !right) midiOut.lost(true)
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
    const reset = gesturesToTrack(
      hands,
      now,
      area,
      !!sample,
      handLabels,
      aspect,
    )
    if (liveEffects && (left || right))
      output?.play({ kind: 'effects', values: liveEffects }, now)
    else if (left || right) output?.lost()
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
  if (kind() === 'drums' && !sample) {
    const hits: number[] = []
    for (const side of ['Left', 'Right'] as const) {
      const hand = hands[side],
        p = hand.at(now),
        hit = drums.play(hand, side, now)
      if (hit) {
        hits.push(pads.indexOf(hit.pad))
        output?.play(
          { kind: 'drums', pad: hit.pad, velocity: hit.velocity },
          now,
        )
        if (internal)
          voice?.drums.hit(
            hit.pad,
            (hit.velocity * +el<HTMLInputElement>('master').value) / 100,
          )
      }
      const last = drums.last[side]
      if (p)
        handLabels[side] = [
          last && now - last.time < 350
            ? t[last.pad] + '  ' + percent(last.velocity)
            : t[padAt(p.x)] + ' ↓',
        ]
    }
    performanceData.drums = hits
    el('note').textContent =
      drums
        .active(now)
        .map((p) => t[p])
        .join(' + ') || '·'
    if (!notice || noticeUntil <= now)
      el('hint').textContent = left || right ? '' : t.noKeys
    return
  }
  if (kind() === 'guitar' && !sample) {
    const { stroke, neck, pick } = guitar.play(hands, now, lefty.checked)
    const selected =
      guitar.fret === undefined
        ? undefined
        : harmony(+key.value, mode.value === 'minor')[guitar.fret]
    handLabels[neck] = [t.chord + '  ' + (selected?.name ?? '·')]
    handLabels[pick] = [
      guitar.last
        ? t.strum +
          (guitar.last.direction > 0 ? ' ↓ ' : ' ↑ ') +
          percent(guitar.last.velocity)
        : t.strum,
    ]
    el('note').textContent = selected?.name ?? '·'
    if (selected && left && right)
      output?.play({ kind: 'guitar', strings: selected.strings, stroke }, now)
    else if (left || right) output?.lost()
    if (selected && stroke) {
      performanceData = {
        notes: [],
        chord: guitar.fret,
        strum: stroke.direction,
      }
      if (internal)
        voice?.strings.strike(
          selected.strings,
          stroke,
          +el<HTMLInputElement>('master').value / 100,
        )
    }
    return
  }
  if (kind() !== 'theremin' && !sample) {
    const piano = kind() === 'piano',
      keys = scale()
    const { sample: played, tones } = keyboardState.play(
      hands,
      now,
      area,
      piano ? 'piano' : 'accordion',
      lefty.checked,
      easy.checked,
      keys,
      +key.value,
      mode.value === 'minor',
      aspect,
    )
    performanceData = played
    if (left || right)
      output?.play(
        { kind: 'keys', tones, air: piano ? undefined : (played.air ?? 0) },
        now,
      )
    const lead = pitchSide(lefty.checked)
    for (const side of ['Left', 'Right'] as const) {
      const player = keyboardState.players[side]
      if (!piano && side !== lead) {
        handLabels[side] = [
          t.bellows + '  ' + percent(played.air ?? 0),
          t.chord +
            '  ' +
            ((mode.value === 'minor' ? minorChordNames : chordNames)[
              player.raised - 1
            ] ?? '·'),
        ]
      } else if (player.key !== undefined) {
        handLabels[side] = [
          nameOf(keys[player.key]) +
            '  ·  ' +
            (player.pressed
              ? percent(piano ? player.velocity : (played.air ?? 0))
              : t.press),
        ]
      }
    }
    el('note').textContent = played.notes.map(nameOf).join(' ') || '·'
    if (!notice || noticeUntil <= now)
      el('hint').textContent =
        piano || easy.checked
          ? !left && !right
            ? t.noKeys
            : ''
          : !left || !right
            ? t.both
            : ''
    if (internal)
      voice?.keys(tones, +el<HTMLInputElement>('master').value / 100, piano)
    return
  }
  if (!left || !right || sample) {
    if (left || right) output?.lost()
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
  performanceData.volume = height(volume, area)
  output?.play(
    {
      kind: 'theremin',
      pitch: previous,
      volume: performanceData.volume,
      glide: mode.value === 'free',
    },
    now,
  )
  if (performanceData.volume > 0.1) performanceData.notes = [midi]
  el('note').textContent = notes[midi % 12] + (Math.floor(midi / 12) - 1)
  handLabels[pitchSide(lefty.checked)] = [
    t.noteName + '  ' + el('note').textContent,
    Math.round(frequency(previous)) + ' Hz',
  ]
  handLabels[pitchSide(!lefty.checked)] = [
    t.volume + '  ' + percent(height(volume, area)),
  ]
  if (internal)
    voice?.play(
      frequency(previous),
      (height(volume, area) * el<HTMLInputElement>('master').valueAsNumber) /
        100,
      Math.min(hands.Left.remaining(now), hands.Right.remaining(now)),
    )
}

function track() {
  const load = new TrackingLoad()
  lite = false
  el('lowFps').hidden = el('slow').hidden = true
  const session = new Worker(
    new URL('./tracking/hands.worker.ts', import.meta.url),
    { type: 'module', name: forceCpu ? 'cpu' : 'auto' },
  )
  worker = session
  let frames = 0,
    since = 0,
    latency = 0
  const fail = () => {
    if (session === worker) stop('model')
  }
  let ready = false,
    lastHand = 0
  const timeout = () => {
    clearTimeout(watchdog)
    if (!document.hidden)
      watchdog = window.setTimeout(fail, ready ? 15000 : 90000)
  }
  rearm = () => {
    since = lastHand = performance.now()
    frames = latency = 0
    timeout()
  }
  timeout()
  session.onerror = fail
  // Clear stale overlays and bypass gesture FX even without another frame.
  // Synth voices additionally schedule release on the independent audio clock.
  function refreshScene(now: number) {
    clearTimeout(expiry)
    render(now)
    const deadlines = Object.values(hands)
      .filter((hand) => hand.at(now))
      .map((hand) => hand.remaining(now))
    if (deadlines.length)
      expiry = window.setTimeout(
        () => {
          if (worker === session) refreshScene(performance.now())
        },
        Math.ceil(Math.min(...deadlines)) + 1,
      )
  }
  const next = () => {
    callback = video.requestVideoFrameCallback(async () => {
      const time = performance.now()
      try {
        const { resizeWidth, resizeHeight } = frameSize(
          video.videoWidth,
          video.videoHeight,
        )
        const bitmap = await createImageBitmap(video, {
          resizeWidth,
          resizeHeight,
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
    if (data.type === 'ready') ready = true
    timeout()
    try {
      const now = performance.now()
      el('backend').textContent = data.backend
      if (data.type === 'ready') {
        resizeStage()
        lastHand = now
        const entering = el('stage').hidden
        el('welcome').hidden = true
        el('stage').hidden = false
        if (entering && !help.open) el('stage').focus()
        el('latency').textContent = el('fps').textContent = '…'
        since = now
        cycleAt = now + 12000
        render(now)
      } else {
        if (data.palms.length) lastHand = now
        cpu.hidden = data.backend !== 'GPU' || now - lastHand < 6000
        acceptFrame(hands, data.palms, data.time, now)
        const age = now - data.time
        refreshScene(now)
        if (document.hidden) return
        latency += age
        frames++
        if (now - since >= 1000) {
          const fps = Math.round((frames * 1000) / (now - since))
          el('fps').textContent = fps + ' FPS'
          el('latency').textContent = Math.round(latency / frames) + ' ms'
          const state = load.read(fps, latency / frames)
          lite = state === 'tracking'
          el('slow').hidden = !lite
          el('lowFps').hidden = state !== 'camera'
          since = now
          frames = latency = 0
        }
      }
    } finally {
      if (worker === session) next()
    }
  }
}

cpu.onclick = () => {
  if (!worker || cpu.hidden) return
  midiOut.panic()
  forceCpu = true
  cpu.hidden = true
  worker.terminate()
  video.cancelVideoFrameCallback?.(callback)
  el('backend').textContent = 'CPU…'
  try {
    track()
  } catch {
    stop('model')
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
  const attempt = ++generation
  const selectedCamera = camera.value
  show('wait')
  try {
    voice = new Voice()
    await voice.context.resume()
  } catch {
    if (attempt === generation) stop('audio')
    return
  }
  if (attempt !== generation) return
  try {
    const stream = await openCamera(selectedCamera)
    if (attempt !== generation) {
      stream.getTracks().forEach((track) => track.stop())
      return
    }
    video.srcObject = stream
    const source = stream.getVideoTracks()[0]
    const device = source.getSettings?.().deviceId || selectedCamera
    if (device !== calibratedCamera) {
      area = { top: 0.15, bottom: 0.85 }
      el('zone').style.top = el('zone').style.bottom = ''
      calibratedCamera = device
    }
    source.onended = () => {
      if (video.srcObject === stream) stop('missing')
    }
    await video.play()
  } catch (error) {
    if (attempt === generation) stop(cameraError(error))
    return
  }
  if (attempt !== generation) return
  show('loading')
  try {
    track()
  } catch {
    stop('model')
  }
}
calibrate.onclick = () => {
  midiOut.panic()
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
const help = el<HTMLDialogElement>('helpDialog')
el('helpButton').onclick = () => help.showModal()
el('stop').onclick = () => stop()
// Shortcuts pause only where letters and digits belong to the control itself:
// text and number fields and menus. Checkboxes and sliders never need them.
const typing = (target: Element | null) => {
  const field = target?.closest('input,select,textarea,[contenteditable]')
  return (
    !!field &&
    !(
      field instanceof HTMLInputElement &&
      ['checkbox', 'range'].includes(field.type)
    )
  )
}

document.addEventListener('keydown', (e) => {
  const target = e.target instanceof Element ? e.target : null
  if (
    help.open ||
    e.defaultPrevented ||
    e.isComposing ||
    e.repeat ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    typing(target)
  )
    return
  if (e.key === '?') {
    e.preventDefault()
    help.showModal()
    return
  }
  if (el('stage').hidden) return
  if (
    e.code === 'Space' &&
    hasSong() &&
    !target?.closest('button,summary,a,input[type=checkbox]')
  ) {
    e.preventDefault()
    toggleSong()
    return
  }
  if (e.key.toLowerCase() === 'r') {
    e.preventDefault()
    el('record').click()
  }
  if (['1', '2', '3', '4', '5'].includes(e.key) && !inEffects()) {
    e.preventDefault()
    instrument.selectedIndex = +e.key - 1
    instrument.dispatchEvent(new Event('change', { bubbles: true }))
  }
  if (e.key.toLowerCase() === 'v') {
    e.preventDefault()
    el('nextStyle').click()
  }
  if (e.key.toLowerCase() === 'm') {
    e.preventDefault()
    toggleMute()
  }
})
window.addEventListener('pagehide', () => stop())
document.addEventListener('visibilitychange', () => {
  rearm?.()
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
  guitar = new Guitar()
  previous = undefined
  labels()
}
language.onchange = translate
instrument.onchange = () => {
  endLesson()
  voice?.silence()
  keyboardState = new Keys()
  guitar = new Guitar()
  drums = new Drums()
  if (kind() === 'guitar' && mode.value === 'pentatonic') mode.value = 'major'
  previous = undefined
  if (kind() !== 'theremin' && mode.value === 'free') mode.value = 'major'
  labels()
}
initLessons((course, auto) => {
  if (course === 'drums') return () => {}
  if (course === 'effects') return lessonMappings()
  const original = { mode: mode.value, key: key.value, easy: easy.checked }
  mode.value = 'major'
  key.value = '0'
  easy.checked = auto
  previous = undefined
  lessonLock = mode.disabled = key.disabled = easy.disabled = true
  return () => {
    lessonLock = false
    mode.value = original.mode
    key.value = original.key
    easy.checked = original.easy
    mode.disabled = inEffects()
    key.disabled = mode.value === 'free' && !hasSong()
    easy.disabled = false
    previous = undefined
  }
})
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
      ...recordedGuides,
      overlay: style.value !== 'off' ? overlay : undefined,
      joints: showHands.checked
        ? { hands, now, labels: handLabels }
        : undefined,
    }
  },
)
language.value = navigator.language.toLowerCase().startsWith('it') ? 'it' : 'en'
notes.forEach((name, i) => key.add(new Option(name, String(i))))
translate()
initPreferences(
  () => t,
  () => {
    restoreTrackSettings()
    instrument.dispatchEvent(new Event('change'))
    cycleAt = performance.now() + 12000
    translate()
  },
)
void refresh()
navigator.mediaDevices?.addEventListener('devicechange', refresh)
