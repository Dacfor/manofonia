import { capture, type Scene } from '../recorder/capture'
import type { Voice } from '../audio/voice'
import type it from './it'

const get = (id: string) => document.getElementById(id) as HTMLInputElement
const record = get('record')
const download = document.getElementById('download') as HTMLAnchorElement
let phase: 'idle' | 'counting' | 'running' | 'saving' | 'failed' = 'idle'
let t: typeof it
let timer = 0
let stopCapture: (() => void) | undefined
let url: string | undefined

function display() {
  record.disabled = phase === 'saving'
  for (const id of ['ratio', 'guides', 'hideCamera', 'fillFrame'])
    get(id).disabled = !['idle', 'failed'].includes(phase)
  get('recordLabel').textContent =
    phase === 'counting'
      ? t.cancel
      : phase === 'running'
        ? t.finish
        : phase === 'saving'
          ? t.saving
          : t.record
  record.classList.toggle('running', phase === 'running')
  get('recordError').textContent = phase === 'failed' ? t.recordError : ''
  get('counter').hidden = phase !== 'counting'
}
export function localizeRecord(strings: typeof it) {
  t = strings
  display()
}
function complete(blob?: Blob) {
  clearInterval(timer)
  stopCapture = undefined
  get('elapsed').textContent = ''
  phase = blob ? 'idle' : 'failed'
  if (blob) {
    if (url) URL.revokeObjectURL(url)
    url = URL.createObjectURL(blob)
    download.href = url
    download.download =
      'Manofonia-' +
      Date.now() +
      (blob.type.startsWith('video/mp4') ? '.mp4' : '.webm')
    download.hidden = false
  }
  display()
}

export function finishRecording() {
  if (phase !== 'running' && phase !== 'counting') return
  clearInterval(timer)
  phase = stopCapture ? 'saving' : 'idle'
  display()
  stopCapture?.()
}

export function initRecord(
  video: HTMLVideoElement,
  voice: () => Voice | undefined,
  scene: () => Scene,
) {
  record.onclick = () => {
    if (phase === 'running' || phase === 'counting') return finishRecording()
    const audio = voice()
    if (!audio || phase === 'saving') return
    if (
      typeof MediaRecorder === 'undefined' ||
      !HTMLCanvasElement.prototype.captureStream ||
      !audio.context.createMediaStreamDestination
    )
      return complete()
    phase = 'counting'
    let count = 3
    get('counter').textContent = String(count)
    display()
    timer = window.setInterval(() => {
      count--
      if (count > 0) {
        get('counter').textContent = String(count)
        return
      }
      clearInterval(timer)
      try {
        stopCapture = capture(
          video,
          audio,
          {
            portrait: get('ratio').value === 'portrait',
            fill: get('fillFrame').checked,
            guides: get('guides').checked,
            hideCamera: get('hideCamera').checked,
          },
          scene,
          complete,
        )
        phase = 'running'
        display()
        const began = performance.now()
        const showTime = () => {
          const seconds = Math.floor((performance.now() - began) / 1000)
          get('elapsed').textContent =
            Math.floor(seconds / 60) +
            ':' +
            String(seconds % 60).padStart(2, '0')
        }
        showTime()
        timer = window.setInterval(showTime, 500)
      } catch {
        complete()
      }
    }, 1000)
  }
}
