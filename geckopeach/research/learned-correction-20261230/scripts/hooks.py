"""Puts the option `correct` of a person into new-voice.js and new-voice-core.js. Each place must be there exactly one time.   python3 hooks.py <folder of the engine>    (used for this engine and, by page.sh, for the copy of people-live-9)"""
import sys; D = sys.argv[1]
def change(f, pairs):
    s = open(f'{D}/{f}').read(); assert 'correct' not in s, f + ' has it'
    for a, b in pairs: assert s.count(a) == 1, (f, s.count(a), a); s = s.replace(a, b)
    open(f'{D}/{f}', 'w').write(s)
change('new-voice.js', [
 ("const STEP = 0.01 // s\nconst version", "import { CorrectionNet, Corrector } from './correction.js'\n\nconst STEP = 0.01 // s\nconst version"),
 ("    if (this.timerOf(who)) return Promise.resolve()\n    return Promise.all([\n", "    if (this.timerOf(who) && !(who.correct && !this.correction)) return Promise.resolve()\n    return Promise.all([\n      who.correct && !this.correction && this.lesson('correction', (...files) => this.addCorrection(...files)),\n"),
 ("    return !!this.timerOf(personOf(person))\n", "    const who = personOf(person)\n    return !!this.timerOf(who) && !(who.correct && !this.correction)\n"),
 ("  addReadings(json, weights) {\n", "  // The learned correction of the sound (correction.js).\n  addCorrection(json, weights) {\n    this.correction = new CorrectionNet(JSON.parse(json), new Int8Array(weights))\n  }\n  addReadings(json, weights) {\n"),
 ("    this.creaks = [] // for each sentence", "    if (score.person.correct) this.corrector = new Corrector(speaker.correction)\n    this.creaks = [] // for each sentence"),
 ("    const high = this.score.person.high && this.highOf(count)\n", "    const pictures = this.corrector && this.picturesOf(count)\n    const high = this.score.person.high && this.highOf(count)\n"),
 ("    this.sent = { times: closings.length, stops: stops.length }\n    return piece\n  }\n", """    this.sent = { times: closings.length, stops: stops.length }
    if (pictures) this.correct(piece, pictures)
    return piece
  }
  // The picture of the next steps.
  picturesOf(count) {
    const { sentences, steps } = this.score
    let k = this.sentence
    const all = []
    for (let i = this.done; i < Math.min(this.done + count, steps); i++) {
      while (k + 1 < sentences.length && i >= sentences[k + 1].at) k++
      all.push(this.mouths[k].picture.at(Math.min(i - sentences[k].at, this.mouths[k].steps - 1)))
    }
    return all
  }
  // The learned correction of the pulses and the noise. It is ready 0.42 s after the steps: `known` tells the audio thread how far it may go.
  correct(piece, pictures) {
    const { corrector, names, closings } = this
    const { rows, count, from, firstPulse, slack, level, steps } = piece
    const row = Object.fromEntries(names.map((name, j) => [name, j * count]))
    pictures.forEach((picture, c) => corrector.addStep(picture, (name) => rows[row[name] + c]))
    slack.forEach((v, k) => corrector.addPulse(closings[firstPulse + k], v, level[k]))
    const last = from + count >= steps
    piece.correction = corrector.next(last)
    piece.known = last ? from + count : Math.max(0, Math.floor((closings[corrector.done] ?? 0) / STEP) - 9)
  }
"""),
])
change('new-voice-core.js', [
 ("    p.steps = steps\n    super.piece(message)\n", "    p.steps = steps\n    super.piece(message)\n    if (!message.correction) return\n    p.ready = message.known\n    p.corrections = p.corrections || []\n    p.corrections.push(message.correction)\n    this.addCorrections(p)\n"),
 ("  render(p, out) {\n    const voice = (p.voice ||= new Voice(sampleRate, p.score))\n", "  // The numbers of the learned correction (an option, correction.js).\n  addCorrections(p) {\n    if (!p.voice || !p.corrections) return\n    for (const c of p.corrections.splice(0)) p.voice.correction.add(c)\n  }\n  render(p, out) {\n    const voice = (p.voice ||= new Voice(sampleRate, p.score))\n    this.addCorrections(p)\n"),
])
