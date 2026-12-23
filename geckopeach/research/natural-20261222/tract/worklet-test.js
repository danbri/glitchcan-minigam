// AudioWorklet for worklet-test.mjs: one ControlVoice.
import { ControlVoice } from '../../../src/control-voice.js'
import { withVoice } from './values.mjs'
registerProcessor('gp-control', class extends AudioWorkletProcessor {
  constructor(o) { super(); withVoice(() => { this.v = new ControlVoice(sampleRate, o.processorOptions.c) }) }
  process(_, out) { if (!this.v.done) withVoice(() => this.v.render(out[0][0])); return true }
})
