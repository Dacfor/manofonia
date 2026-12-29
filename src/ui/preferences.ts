import { readLocal, writeLocal } from './storage'
import type it from './it'

type Control = HTMLInputElement | HTMLSelectElement
type Snapshot = Record<string, string | boolean>
const node = (id: string) => document.getElementById(id)!
const ids = [
  'language',
  'instrument',
  'mode',
  'key',
  'master',
  'lefty',
  'easy',
  'showHands',
  'style',
  'autoStyle',
  'ratio',
  'guides',
  'fillFrame',
  'hideCamera',
  'trackVolume',
  'bpm',
  'loop',
]
function controls() {
  return [
    ...ids.map((id) => node(id) as Control),
    ...document.querySelectorAll<Control>('#routes input,#routes select'),
  ]
}
export function snapshot(): Snapshot {
  return Object.fromEntries(
    controls().map((c) => [
      c.id,
      c instanceof HTMLInputElement && c.type === 'checkbox'
        ? c.checked
        : c.value,
    ]),
  )
}
export function applySettings(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const state = value as Snapshot
  if (typeof state.instrument !== 'string') return false
  for (const c of controls()) {
    const entry = state[c.id]
    if (c instanceof HTMLSelectElement) {
      if ([...c.options].some((opt) => opt.value === entry))
        c.value = String(entry)
    } else if (c.type === 'checkbox') {
      if (typeof entry === 'boolean') c.checked = entry
    } else if (
      typeof entry === 'string' &&
      /^\d{1,3}$/.test(entry) &&
      +entry >= Number(c.min || 0) &&
      +entry <= Number(c.max || 100)
    ) {
      c.value = entry
    }
  }
  return true
}

export function initPreferences(strings: () => typeof it, refresh: () => void) {
  const slot = node('slot') as HTMLSelectElement
  const status = node('presetStatus')
  const busy = () =>
    !node('task').hidden || (node('ratio') as HTMLSelectElement).disabled
  const automatic = () => {
    if (node('task').hidden) writeLocal('last', snapshot())
  }
  if (applySettings(readLocal('last'))) refresh()
  document.addEventListener('change', (event) => {
    if (controls().includes(event.target as Control)) automatic()
  })
  for (const id of ['nextStyle', 'tap'])
    node(id).addEventListener('click', automatic)
  slot.onchange = () => (status.textContent = '')
  node('savePreset').onclick = () => {
    const t = strings()
    status.textContent = busy()
      ? t.presetBusy
      : writeLocal('slot' + slot.value, snapshot())
        ? t.saved
        : t.storageError
  }
  node('loadPreset').onclick = () => {
    if (busy()) {
      status.textContent = strings().presetBusy
      return
    }
    if (!applySettings(readLocal('slot' + slot.value))) {
      status.textContent = strings().empty
      return
    }
    refresh()
    automatic()
    status.textContent = strings().loaded
  }
}
