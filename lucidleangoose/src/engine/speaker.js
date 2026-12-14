// A character-independent speech track. The output is a plain dictionary
// of Lucid channels. Rendering, the SDF graph and the audio clock are optional.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const finite = (x, fallback) => (Number.isFinite(x) ? x : fallback)
// Rest expressions [smile, brow, ear splay, head roll, lifted jaw].
const moods = {
  neutral: [0.12, 0.3, 0.04, 0, 0],
  happy: [0.9, 0.65, -0.22, -4, 0.035],
  curious: [0.47, 0.85, -0.44, 9, 0.03],
  sad: [0, 0.47, 0.81, -7, 0],
  angry: [0, 0.01, 0.53, 2, 0.024],
  surprised: [0.21, 0.98, -0.63, -2, 0.31],
  thinking: [0.08, 0.48, 0.16, -8, 0.013],
  sleepy: [0.04, 0.11, 0.77, 6, 0.027],
}
const aliases = {
  joy: 'happy',
  excited: 'happy',
  worried: 'sad',
  surprise: 'surprised',
  calm: 'neutral',
}
const gestures = new Set(['nod', 'shake', 'tilt', 'blink', 'ears', 'bounce', 'lookaway', 'wink'])
const directions = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, 1],
  down: [0, -1],
  away: [-0.85, 0.42],
  camera: [0, 0],
}

// A coarse spelling-to-mouth dictionary. Long vowels hold, consonants
// anticipate the next opening. Lip closures have priority over the jaw.
const lips = {
  rest: [0, 0, 0, 0],
  open: [0.92, 0, 0.29, 0],
  grin: [0.49, 0, 0.84, 0],
  oval: [0.68, 0.87, 0.03, 0],
  tube: [0.28, 0.99, 0, 0],
  teeth: [0.19, 0, 0.66, 0.09],
  closed: [0.01, 0, 0.06, 1],
  bite: [0.18, 0.09, 0.22, 0.63],
  soft: [0.34, 0.11, 0.21, 0.02],
}
function phones(word) {
  const tokens =
    word.toLowerCase().match(/eau|ough|oo|ou|ow|oa|au|aw|ee|ea|ie|ai|ay|sh|ch|th|ph|./gu) || []
  const result = []
  for (const [i, t] of tokens.entries()) {
    if (t === 'e' && i > 1 && i === tokens.length - 1 && !/[aeiou]/.test(tokens[i - 1])) continue
    let key = 'soft'
    if (/^[bpm]$/.test(t)) key = 'closed'
    else if (/^(f|v|ph)$/.test(t)) key = 'bite'
    else if (/^(u|w|oo|sh|ch)$/.test(t)) key = 'tube'
    else if (/^(o|ou|oa|ow|aw|eau|ough|au)$/.test(t)) key = 'oval'
    else if (/^(e|i|y|ee|ea|ie|ai|ay)$/.test(t)) key = 'grin'
    else if (/^[ah]$/.test(t)) key = 'open'
    else if (/^[szxtd]$/.test(t)) key = 'teeth'
    if (result.at(-1) !== key) result.push(key)
  }
  return result.length ? result : ['soft']
}

export class Speaker extends EventTarget {
  constructor() {
    super()
    this.time = 0
    this.emotion = 'neutral'
    this.strength = 1
    this.paused = false
    this.disposed = false
    this.target = [0, 0]
    this.pose = {
      headTurn: [0, 0, 0],
      blink: 0,
      lookX: 0,
      lookY: 0,
      jaw: 0,
      smile: 0.12,
      round: 0,
      wide: 0,
      press: 0,
      brow: 0.3,
      earLeft: 0,
      earRight: 0,
      breath: 0,
    }
    this.velocity = {}
    this.nextBlink = 2.16
    this.stop()
  }
  static get voiceAvailable() {
    try {
      return !!(globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance)
    } catch {
      return false
    }
  }
  get speaking() {
    return !!(this.audio || this.until > this.clock || this.partial.trim())
  }
  get backlog() {
    return Math.max(0, this.until - this.clock)
  }
  look(x, y) {
    this.target = [clamp(finite(x, 0), -1, 1), clamp(finite(y, 0), -1, 1)]
    this.directed = null
    return this
  }
  setEmotion(name, strength = 1) {
    const mood = Object.hasOwn(aliases, name) ? aliases[name] : name
    if (Object.hasOwn(moods, mood)) {
      this.emotion = mood
      this.strength = clamp(finite(strength, 1))
    }
    return this
  }
  gesture(name) {
    if (gestures.has(name)) this.gestures[name] = this.time
    return this
  }
  _cancelVoice() {
    if (this.audio) {
      const { engine } = this.audio
      this.audio = null
      try {
        engine.cancel()
        if (this.paused) engine.resume()
      } catch {}
    }
    this.voiceOffset = 0
  }
  mute() {
    this._cancelVoice()
    this.audioStatus = 'off'
    return this
  }
  stop() {
    this.mute()
    this.clock = this.until = this.index = 0
    this.track = []
    this.partial = this.caption = this.plain = ''
    this.phrase = null
    this.emphasis = false
    this.rate = 1
    this.directed = null
    this.active = null
    this.gestures = {}
    for (const k of ['jaw', 'press', 'round', 'wide']) this.pose[k] = this.velocity[k] = 0
    return this
  }
  say(text, { audio = false, rate = 1 } = {}) {
    if (this.disposed) return this
    this.stop()
    this.rate = clamp(finite(rate, 1), 0.4, 3)
    this.append(text).end()
    if (audio && this.plain.trim()) this._voice(rate)
    return this
  }
  append(text) {
    if (!this.disposed) this._parse(this.partial + String(text), false)
    return this
  }
  end() {
    if (!this.disposed) this._parse(this.partial, true)
    return this
  }
  // Keep an unfinished word or command buffered across stream boundaries.
  // Parsed actions are stamped at the cursor rather than triggered on arrival.
  _parse(text, final) {
    this.partial = ''
    const lexer = /\[[^\]]{0,60}\]|[\p{L}\p{M}\p{N}’']+|\s+|./gu
    let token
    while ((token = lexer.exec(text))) {
      const t = token[0]
      const word = /^[\p{L}\p{M}\p{N}’']/u.test(t)
      if (
        !final &&
        ((word && lexer.lastIndex === text.length) || (t === '[' && text.length - token.index <= 61))
      ) {
        this.partial = text.slice(token.index)
        break
      }
      if (t === '*') {
        this.emphasis = !this.emphasis
        continue
      }
      if (t.length >= 2 && t[0] === '[') {
        const [tag, arg] = t.slice(1, -1).toLowerCase().split(':')
        if (tag === 'pause') {
          this.until += clamp(finite(Number(arg), 350), 0, 30000) / 1000
          this.phrase = null
        } else if (tag === 'rate') this.rate = clamp(finite(Number(arg), 1), 0.4, 3)
        else this.track.push({ at: this.until, tag, arg })
        continue
      }
      if (word) {
        const seq = phones(t)
        const duration =
          ((0.118 + 0.052 * seq.length + 0.013 * Math.min(t.length, 12)) * (this.emphasis ? 1.33 : 1)) /
          this.rate
        if (!this.phrase || this.phrase.text.length + t.length > 54) this.phrase = { text: '' }
        this.phrase.text += (this.phrase.text ? ' ' : '') + t
        if (this.plain) this.plain += ' '
        const word = {
          at: this.until,
          duration,
          seq,
          phrase: this.phrase,
          text: t,
          stress: this.emphasis,
          offset: this.plain.length,
        }
        this.track.push(word)
        this.plain += t
        this.until += duration
      } else if (/^[.,!?;:…—]$/.test(t)) {
        if (this.phrase) this.phrase.text += t
        this.plain += t
        this.until += (/[.!?…]/.test(t) ? 0.29 : 0.139) / this.rate
        if (/[.!?…]/.test(t)) this.phrase = null
        if (t === '?' || t === '!')
          this.track.push({ at: this.until - 0.24 / this.rate, tag: t === '?' ? 'tilt' : 'nod' })
      }
    }
    this._consume()
  }
  _consume() {
    while (this.index < this.track.length && this.track[this.index].at <= this.clock + 1e-10) {
      const item = this.track[this.index++]
      if (item.seq) {
        this.active = item
        this.caption = item.phrase.text
        this.dispatchEvent(
          new CustomEvent('word', { detail: { text: item.text, emphasis: item.stress } }),
        )
      } else if (item.tag === 'look') {
        this.directed = Object.hasOwn(directions, item.arg) ? directions[item.arg] : null
      } else if (gestures.has(item.tag)) this.gesture(item.tag)
      else this.setEmotion(item.tag, Number(item.arg))
    }
    if (this.active) this.caption = this.active.phrase.text
    if (!this.speaking) this.caption = ''
  }
  // One plain-text utterance. Browser voices differ in boundary support.
  // When present, word positions resynchronise the local articulation clock.
  _voice(rate) {
    try {
      if (!Speaker.voiceAvailable) {
        this.audioStatus = 'unavailable'
        return
      }
      this.audioStatus = 'pending'
      const engine = globalThis.speechSynthesis
      const line = new SpeechSynthesisUtterance(this.plain)
      line.rate = clamp(finite(rate, 1), 0.4, 3)
      const words = this.track.filter((c) => c.seq)
      const state = (this.audio = { engine, line, start: this.time })
      line.onstart = () => {
        if (state === this.audio) this.audioStatus = 'active'
      }
      let i = 0
      line.onboundary = (e) => {
        if (state !== this.audio || this.paused || (e.name && e.name !== 'word')) return
        this.audioStatus = 'active'
        while (i + 1 < words.length && words[i + 1].offset <= e.charIndex) i++
        if (words[i]) this.voiceOffset = words[i].at - this.clock
      }
      const finish = (status) => {
        if (this.audio !== state) return
        this.audio = null
        this.voiceOffset = 0
        this.audioStatus = status
      }
      line.onerror = () => finish('failed')
      line.onend = () => finish('done')
      engine.speak(line)
      if (this.paused) engine.pause()
    } catch {
      this._cancelVoice()
      this.audioStatus = 'failed'
    }
  }
  pause() {
    if (!this.paused) {
      this.paused = true
      try {
        this.audio?.engine.pause()
      } catch {}
    }
    return this
  }
  resume() {
    if (this.paused) {
      this.paused = false
      try {
        this.audio?.engine.resume()
      } catch {}
    }
    return this
  }
  dispose() {
    this.stop()
    this.disposed = true
  }

  // Inertial channels have independent response times. Ears trail a head
  // movement and overshoot slightly, while lip closures need a fast response.
  _spring(name, goal, h, speed, damping = 1, min = 0, max = 1) {
    const p = this.pose,
      axis = ['pitch', 'yaw', 'roll'].indexOf(name)
    const x = axis < 0 ? p[name] : p.headTurn[axis]
    const velocity =
      ((this.velocity[name] || 0) + speed * speed * h * (goal - x)) / (1 + 2 * damping * speed * h)
    this.velocity[name] = velocity
    const next = clamp(x + velocity * h, min, max)
    if (axis < 0) p[name] = next
    else p.headTurn[axis] = next
  }
  _step(h) {
    this.time += h
    // Some browsers expose an API but never start an utterance. In that
    // case release it and let the text clock finish the performance.
    const elapsed = this.audio ? this.time - this.audio.start : 0
    const waiting = this.audioStatus === 'pending'
    if (this.audio && elapsed > (waiting ? 1.5 : Math.max(6, this.until * 2.5 + 2))) {
      this._cancelVoice()
      this.audioStatus = 'failed'
    }
    if (this.clock < this.until && (!waiting || elapsed > 0.5)) {
      const correction = clamp(this.voiceOffset, -h * 0.73, h * 3)
      this.voiceOffset -= correction
      this.clock = Math.min(this.until, this.clock + h + correction)
      if (this.until - this.clock < 1e-9) this.clock = this.until
    }
    this._consume()
    const t = this.time,
      word = this.active
    if (t >= this.nextBlink) {
      this.gesture('blink')
      this.nextBlink = t + 3.25 + Math.sin(t * 1.79) * 1.06
    }
    const pulse = (tag, seconds, cycles = 0.5) => {
      const u = (t - this.gestures[tag]) / seconds
      if (!(u >= 0 && u <= 1)) return 0
      return Math.sin(Math.PI * u) * Math.sin(2 * Math.PI * cycles * u)
    }
    const u = word ? (this.clock - word.at) / word.duration : 2
    const saying = u >= 0 && u < 1 && this.clock < this.until
    const slot = saying ? u * word.seq.length : 0
    const index = Math.floor(slot)
    const [jaw, round, wide, press] = saying ? lips[word.seq[index]] : lips.rest
    // Coarticulation. Let the cheeks start rounding or widening just
    // before the next sound, while preserving a full labial seal on m/b/p.
    const next = saying && word.seq[index + 1]
    const anticipate = next ? 0.66 * clamp((slot - index - 0.62) / 0.38) * (1 - press) : 0
    const rounding = next ? round + (lips[next][1] - round) * anticipate : round
    const width = next ? wide + (lips[next][2] - wide) * anticipate : wide
    const beat = saying ? Math.sin(Math.PI * u) * (word.stress ? 1 : 0.31) : 0
    const mood = moods[this.emotion] ?? moods.neutral
    const rest = (i) => moods.neutral[i] + this.strength * (mood[i] - moods.neutral[i])
    const [x, y] = this.directed ?? this.target
    const scan = pulse('lookaway', 1.1)
    const gx = clamp(x + scan * 0.71 + 0.047 * Math.sin(3.4 * t), -1, 1)
    const gy = clamp(y + 0.23 * scan + 0.04 * Math.cos(2.71 * t), -1, 1)
    const nod = pulse('nod', 0.61, 1)
    this.pose.blink = Math.max(pulse('blink', 0.185), pulse('wink', 0.34))
    this.pose.breath = 0.86 * Math.sin(t * 1.9) + 0.13 * Math.sin(t * 4.14)
    this._spring('lookX', gx, h, 41, 0.89, -1, 1)
    this._spring('lookY', gy, h, 41, 0.89, -1, 1)
    this._spring(
      'pitch',
      -9 * gy + 16 * nod + 6.2 * beat + 1.34 * this.pose.breath - 8 * pulse('bounce', 0.48),
      h,
      19,
      0.81,
      -22,
      22,
    )
    this._spring('yaw', 18 * gx + 18 * pulse('shake', 0.79, 2), h, 17, 0.87, -32, 32)
    this._spring(
      'roll',
      rest(3) + 12 * pulse('tilt', 0.84) + 2.2 * Math.sin(1.63 * t) - 3 * gx,
      h,
      11,
      0.83,
      -21,
      21,
    )
    this._spring('brow', rest(1) + 0.38 * beat + 0.09 * nod, h, 25, 0.76)
    this._spring('smile', rest(0) * (1 - 0.41 * round - 0.42 * press), h, 22, 0.89)
    this._spring('jaw', Math.max(rest(4), jaw * (0.88 + beat * 0.26)) * (1 - press), h, 52, 0.82)
    this._spring('round', rounding, h, 50, 0.86)
    this._spring('wide', width, h, 48, 0.91)
    this._spring('press', press, h, 73, 0.8)
    const flutter = pulse('ears', 0.77, 1.5)
    const ear = rest(2) + 0.0032 * this.velocity.pitch - 0.25 * beat + 0.04 * Math.sin(4 * t)
    this._spring('earLeft', ear + 0.24 * gx + flutter, h, 16, 0.42, -1, 1)
    this._spring('earRight', ear - 0.24 * gx - 0.83 * flutter, h, 13, 0.43, -1, 1)
  }
  update(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Expected elapsed seconds')
    if (this.paused || this.disposed) return this.pose
    const n = Math.min(12000, Math.ceil(dt * 120))
    for (let i = 0; i < n; i++) this._step(dt / n)
    return this.pose
  }
}
