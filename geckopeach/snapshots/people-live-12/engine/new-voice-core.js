// The audio thread of new-voice.js: that of geckospeach-core.js, but the length of the text is not known at the start.
// The sentences arrive while the first one sounds. More in a piece: times (the next closings of the folds, s), stops (the
// next closures of the mouth), steps (Infinity until the last sentence is there), moved (better times for the pulses of
// this piece, if they are uneven).
// When the page is too slow, the voice fades out, waits for 0.5 s of new steps, and fades in again.
// Each time it waits two times longer, so there are few stops.
// One more message out: { type: 'start', id, start: when the text began on the clock of the context, s }.
import { Voice, VoiceThread, nextSample } from './geckospeach-core.js?v=20261230correct1'

const longer = (old, size, rest = 0) => {
  const more = new old.constructor(size)
  if (rest) more.fill(rest, old.length)
  more.set(old)
  return more
}

class LongThread extends VoiceThread {
  play(message) {
    super.play(message)
    this.next.wait = 12 // steps: the voice starts when the second piece is here too
  }
  piece(message) {
    const { id, from, count, times, moved, firstPulse, stops, steps } = message
    const p = [this.next, this.now].find((q) => q && q.id === id)
    if (!p) return
    const { tracks, pulses } = p.score
    if (from + count > tracks.velum.length) {
      const now = new Map()
      for (const name of p.names) {
        const track = longer(tracks[name], 2 * (from + count))
        now.set(tracks[name], track)
        tracks[name] = track
      }
      if (p.voice) p.voice.mouth.tracks = p.voice.mouth.tracks.map((old) => now.get(old))
    }
    if (times.length) {
      const known = pulses.times.length
      const n = known + times.length
      pulses.times = longer(pulses.times, n)
      pulses.times.set(times, known)
      pulses.slack = longer(pulses.slack, n)
      pulses.level = longer(pulses.level, n, -12)
      pulses.weights = longer(pulses.weights, 5 * n)
    }
    if (moved) pulses.times.set(moved, firstPulse)
    p.score.stops.push(...stops)
    p.steps = steps
    super.piece(message)
    if (!message.correction) return
    p.ready = message.known
    p.corrections = p.corrections || []
    p.corrections.push(message.correction)
    this.addCorrections(p)
  }
  // The numbers of the learned correction (an option, correction.js).
  addCorrections(p) {
    if (!p.voice || !p.corrections) return
    for (const c of p.corrections.splice(0)) p.voice.correction.add(c)
  }
  render(p, out) {
    const voice = (p.voice ||= new Voice(sampleRate, p.score))
    this.addCorrections(p)
    voice.end = (p.steps - 1) * 0.01
    const t = voice.sample / sampleRate
    if (p.ready < p.steps && t + SHORT > p.ready * 0.01 && !(p.wait > p.ready)) {
      p.more = Math.min(300, 2 * (p.more || 25)) // the page is never more than 4 s ahead
      p.wait = p.ready + p.more
    }
    p.wait = Math.min(p.wait || 0, p.steps)
    if (p.wait > p.ready && !p.stop) {
      for (let i = 0; i < out.length && this.loudness > 0; i++) {
        this.loudness = Math.max(0, this.loudness - 100 / sampleRate)
        out[i] = this.loudness * nextSample(voice)
      }
      return
    }
    const start = currentTime - voice.sample / sampleRate
    if (!(Math.abs(start - p.start) < 0.001)) this.port.postMessage({ type: 'start', id: p.id, start: (p.start = start) })
    super.render(p, out)
  }
}
const SHORT = 0.07 // s: the voice stops when less than this is here
if (globalThis.registerProcessor) registerProcessor('geckospeach-long', LongThread)
