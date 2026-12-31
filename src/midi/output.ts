import { MidiNotes, type Gesture, type Packet } from './notes'
import { readLocal, writeLocal } from '../ui/storage'
import type it from '../ui/it'

// A disconnected port may reject its own Note Offs. Retry only on that port,
// before sending new gestures, never on a different device.
const recovery = new Map<string, Packet[]>()
const input = (id: string) => document.getElementById(id) as HTMLInputElement
const select = (id: string) => document.getElementById(id) as HTMLSelectElement

export class MidiOutputPanel {
  private enabled = input('midiEnabled')
  private port = select('midiPort')
  private channel = select('midiChannel')
  private mute = input('midiMute')
  private emergency = input('midiPanic')
  private status = document.getElementById('midiStatus')!
  private access?: MIDIAccess
  private target?: MIDIOutput
  private wanted = ''
  private generation = 0
  private route = ''
  private engine = new MidiNotes(1)
  private timer = 0
  private deadline = Infinity
  private playing = false
  private blocked = false
  constructor(
    private strings: () => typeof it,
    private silence: () => void,
  ) {
    for (let i = 1; i <= 16; i++)
      this.channel.add(new Option(String(i), String(i)))
    const stored = readLocal('midiPort')
    if (typeof stored === 'string') this.wanted = stored
    const supported = typeof navigator.requestMIDIAccess === 'function'
    this.enabled.checked = false
    this.enabled.disabled =
      this.mute.disabled =
      this.channel.disabled =
        !supported
    // Restore the panel, not permission or activation, after a reload.
    const details = document.getElementById('midi') as HTMLDetailsElement
    details.open = supported && readLocal('midiUsed') === true
    this.enabled.onchange = () => {
      writeLocal('midiUsed', this.enabled.checked)
      if (this.enabled.checked) void this.enable()
      else this.disable()
    }
    this.port.onchange = () => {
      this.wanted = this.port.value
      writeLocal('midiPort', this.wanted)
      this.refresh()
    }
    this.channel.onchange = () => this.configure(this.route)
    this.mute.onchange = () => {
      if (this.quiet) this.silence()
    }
    this.emergency.onclick = () => {
      this.panic()
      if (this.target) {
        this.blocked = true
        this.display('midiStopped')
      }
    }
    this.display(supported ? 'midiOff' : 'midiUnsupported')
  }
  get quiet() {
    return !!this.target && this.mute.checked
  }
  get connected() {
    return !!this.target
  }
  private display(state: keyof typeof it) {
    this.status.dataset.t = state
    this.status.textContent = this.strings()[state]
    this.port.disabled = !this.access || this.port.options.length < 2
    this.emergency.disabled = !this.target
  }
  private async enable() {
    const attempt = ++this.generation
    this.display('midiWaiting')
    try {
      const access = await navigator.requestMIDIAccess({ sysex: false })
      if (attempt !== this.generation) return
      this.access = access
      access.onstatechange = () => this.refresh()
      this.refresh()
    } catch {
      if (attempt === this.generation) this.disable('midiDenied')
    }
  }
  disable(state: keyof typeof it = 'midiOff') {
    if (this.enabled.disabled) return
    this.generation++
    this.panic()
    if (this.access) this.access.onstatechange = null
    this.access = undefined
    this.target = undefined
    this.enabled.checked = this.blocked = false
    this.port.length = 1
    this.display(state)
  }
  private refresh() {
    if (!this.access) return
    const ports = [...this.access.outputs.values()].filter(
      (p) => p.state !== 'disconnected',
    )
    const next = ports.find((p) => p.id === this.wanted)
    this.port.length = 1
    for (const port of ports)
      this.port.add(new Option(port.name || port.id, port.id))
    this.port.value = next?.id ?? ''
    if (next !== this.target) {
      this.panic()
      this.target = next
      this.blocked = false
      if (next) {
        const reset = recovery.get(next.id)
        if (reset) {
          if (!this.send(reset)) return
          recovery.delete(next.id)
        }
        if (this.quiet) this.silence()
      }
    }
    this.display(
      next
        ? this.blocked
          ? 'midiStopped'
          : 'midiReady'
        : this.wanted
          ? 'midiDisconnected'
          : ports.length
            ? 'midiChoose'
            : 'midiEmpty',
    )
  }
  private configuredChannel = 1
  configure(route: string) {
    const channel = Number(this.channel.value)
    if (route !== this.route || channel !== this.configuredChannel) {
      this.panic()
      this.route = route
      this.configuredChannel = channel
      this.engine = new MidiNotes(channel, route === 'drums')
    }
    if (this.quiet) this.silence()
  }
  private send(messages: Packet[]) {
    const port = this.target
    if (!port) return false
    try {
      for (const { bytes, at } of messages) port.send(bytes, at)
      return true
    } catch {
      if (port.state === 'disconnected' || !this.access?.outputs.has(port.id))
        this.refresh()
      else this.disable('midiDisconnected')
      return false
    }
  }
  private schedule() {
    const end = this.engine.deadline
    if (end === this.deadline) return
    clearTimeout(this.timer)
    this.deadline = end
    if (Number.isFinite(end))
      this.timer = window.setTimeout(
        () => {
          this.deadline = Infinity
          if (this.send(this.engine.expire(performance.now()))) this.schedule()
        },
        Math.max(1, Math.ceil(end - performance.now())),
      )
  }
  play(frame: Gesture, now: number) {
    if (!this.target || this.blocked) return
    this.playing = true
    if (this.send(this.engine.play(frame, now))) this.schedule()
  }
  lost(allGone = false) {
    if (this.playing) this.panic()
    if (allGone && this.blocked) {
      this.blocked = false
      this.display('midiReady')
    }
  }
  panic() {
    const port = this.target
    if (!port) return
    clearTimeout(this.timer)
    this.deadline = Infinity
    this.playing = false
    const reset = this.engine.panic(performance.now())
    const output = port as MIDIOutput & { clear?: () => void }
    let cleared = false
    try {
      if (output.clear) {
        output.clear()
        cleared = true
      }
    } catch {
      /* Still attempt explicit Note Offs. */
    }
    try {
      for (const { bytes, at } of reset)
        if (!cleared || at === undefined) port.send(bytes, at)
      if (port.state === 'disconnected') recovery.set(port.id, reset)
    } catch {
      recovery.set(port.id, reset)
    }
  }
}
