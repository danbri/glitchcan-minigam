// AudioWorklet of the network voice: src/control-voice.js on the audio thread, with control tracks that arrive in pieces.
// Messages in:  { type: 'play', id, c, names, total }  { type: 'piece', id, q }  { type: 'stop' }     (net-voice.js NetScore)
// Messages out: { type: 'started', at }  { type: 'state', t, diam, velum, voicing }  { type: 'ended', id, gaps }
//               { type: 'load', ms, voiced }     time for one second of sound; the clock has steps of 1 ms, so only the mean of some seconds is good
import { ControlVoice } from './control-voice.js?v=20261224reading'
import { fill } from './net-voice.js'
import { SOURCE_KNOBS, ACOUSTIC, LATERAL_KNOBS, TRACT_KNOBS } from './tract-core.js'
import { CONS_KNOBS } from './phonemes.js'
import { OMEGA } from './articulators.js'
import { VOICE_KNOBS } from './voices.js'
import { withValues } from './voice-values.js'

const TABLES = { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS, ACOUSTIC, LATERAL_KNOBS, TRACT_KNOBS, OMEGA }
const AHEAD = 5 // steps that must be ready after the present one (the next pulse can be 25 ms away)
const now = globalThis.performance ? () => performance.now() : () => Date.now()

class NetVoiceProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super()
    this.voice = options.processorOptions.voice // for its own values of the shared tables: the network was trained with them
    this.now = null // { id, c, names, total, ready, v, gaps }
    this.next = null
    this.level = 0
    this.fade = 1 / (0.01 * sampleRate)
    this.post = 0
    this.busy = 0
    this.rendered = 0
    this.port.onmessage = ({ data: m }) => {
      if (m.type === 'play') {
        this.next = { ...m, ready: 0, v: null, gaps: 0, begun: false }
        if (this.now) this.now.stop = true
      } else if (m.type === 'piece') {
        const p = this.next && this.next.id === m.id ? this.next : this.now && this.now.id === m.id ? this.now : null
        if (!p) return
        fill(p.c, p.names, m.q)
        p.ready = m.q.from + m.q.count
      } else if (m.type === 'stop') {
        this.next = null
        if (this.now) this.now.stop = true
      }
    }
  }
  process(_, outputs) {
    const out = outputs[0][0]
    if (!out) return true
    if (!this.now && this.next && this.next.ready >= Math.min(this.next.total, 2 * AHEAD)) {
      this.now = this.next
      this.next = null
      this.level = 0
    }
    const p = this.now
    if (!p) return true
    const t0 = now()
    withValues(this.voice, TABLES, () => {
      if (!p.v) p.v = new ControlVoice(sampleRate, p.c)
      const v = p.v
      const end = v.done
      if (!end && p.ready < p.total && (v.pos + out.length) / sampleRate / p.c.hop + AHEAD > p.ready) {
        if (p.stop) {
          this.port.postMessage({ type: 'ended', id: p.id, gaps: p.gaps }) // Stop while the voice waits: this text is finished
          this.now = null
        } else p.gaps++ // the network is too slow: silence, and the voice waits
        return
      }
      if (!end) v.render(out)
      const down = p.stop || (v.end - v.pos / sampleRate) < 0.012
      for (let i = 0; i < out.length; i++) {
        this.level = Math.max(0, Math.min(1, this.level + (down ? -this.fade : this.fade)))
        out[i] *= this.level
      }
      if ((p.stop && this.level === 0) || end) {
        this.port.postMessage({ type: 'ended', id: p.id, gaps: p.gaps })
        this.now = null
      }
    })
    if (!p.begun) {
      p.begun = true
      this.port.postMessage({ type: 'started', at: currentTime })
    }
    for (let c = 1; c < outputs[0].length; c++) outputs[0][c].set(out)
    this.busy += now() - t0
    this.rendered += out.length
    if (this.rendered >= sampleRate) {
      this.port.postMessage({ type: 'load', ms: this.busy })
      this.busy = 0
      this.rendered = 0
    }
    this.post += out.length
    if (this.post >= sampleRate / 30 && p.v) {
      this.post = 0
      const v = p.v
      this.port.postMessage({ type: 'state', id: p.id, t: v.pos / sampleRate, diam: Float32Array.from(v.diam), velum: Math.sqrt(v.at('velum', v.pos / sampleRate) / 1.2), voicing: v.lv || 0 })
    }
    return true
  }
}

registerProcessor('geckopeach-net', NetVoiceProcessor)
