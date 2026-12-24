// The ear of the page: it copies the sound that passes and gives it to the page with its time. Nothing is stored or sent.
registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.room = new Float32Array(512); this.n = 0; this.at = 0 }
  process([input], [output]) {
    const len = output[0]?.length ?? 128, all = input.length
    for (let c = 0; c < output.length; c++) if (all) output[c].set(input[Math.min(c, all - 1)])
    if (!this.n) this.at = currentTime
    for (let i = 0; i < len; i++) { let s = 0; for (let c = 0; c < all; c++) s += input[c][i]; this.room[this.n++] = all ? s / all : 0 }
    if (this.n >= 512) { this.port.postMessage({ at: this.at, sound: this.room }); this.n = 0 }
    return true
  }
})
