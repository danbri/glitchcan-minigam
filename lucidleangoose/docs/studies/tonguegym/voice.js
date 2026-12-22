import { Speech } from './synth.js?v=1'
registerProcessor('tongue-voice', class extends AudioWorkletProcessor {
  constructor() { super(); this.speech = new Speech(sampleRate); this.port.onmessage = e => { for (const s of e.data) this.speech.push(s) } }
  process(_, outputs) { this.speech.render(outputs[0][0]); for (let c = 1; c < outputs[0].length; c++) outputs[0][c].set(outputs[0][0]); return true }
})
