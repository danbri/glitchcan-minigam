"""Puts the learned stops (stops.js) and the older melody into the code of a page folder.   python3 hooks.py <page folder>/engine
person.stops: 'woman' -> data/new-voice-stops-woman.json. person.melody: 1 -> with `reading`: pauses and lengths as before, but the melody of the older network of the person (`timing` of its rhythm); 0.5 = the middle of the two melodies."""
import re, sys; f = sys.argv[1] + '/new-voice.js'; s = open(f).read()
def swap(a, b, n=1):
    global s; assert s.count(a) == n, (s.count(a), a); s = s.replace(a, b)
v = re.search(r"from './correction.js(\?v=[^']*)'", s).group(1)
swap(f"from './correction.js{v}'\n", f"from './correction.js{v}'\nimport {{ Stops }} from './stops.js{v}'\n")
# loading
swap("    this.lessons = {}\n", "    this.lessons = {}\n    this.learnedStops = {}\n")
swap("    return !!this.timerOf(who) && !(who.correct && !this.corrections[correctionOf(who)])\n", "    return !!this.timerOf(who) && !(who.correct && !this.corrections[correctionOf(who)]) && !(who.stops && !this.learnedStops[who.stops])\n")
swap("      this.timers[rhythm] || this.lesson(rhythm,", "      who.stops && !this.learnedStops[who.stops] && this.stopsFile(who.stops),\n      this.timers[rhythm] || this.lesson(rhythm,")
swap("  lesson(name, add) {\n", """  stopsFile(name) {
    this.lessons['stops ' + name] ||= this.fetch(`new-voice-stops-${name}.json`, 'text')
      .then((json) => this.addStops(name, json))
      .catch((e) => {
        delete this.lessons['stops ' + name]
        throw e
      })
    return this.lessons['stops ' + name]
  }
  // The learned times of the stops (stops.js).
  addStops(name, json) {
    this.learnedStops[name] = JSON.parse(json)
  }
  lesson(name, add) {
""")
# the melody
swap("  timerOf({ rhythm = 'own', reading, lengths }) {\n", """  timerOf({ rhythm = 'own', reading, lengths, melody }) {
    if (melody) {
      const timer = this.timerOf({ rhythm, reading, lengths })
      if (!timer) return undefined
      return (this.timers[`${rhythm} ${reading} ${lengths} ${melody}`] ||= Object.assign(Object.create(timer), { older: melody }))
    }
""")
swap("    const pitch = style ? style.melody(inputs) : readBothWays(this.pitch, inputs)\n", """    let pitch = style ? style.melody(inputs) : readBothWays(this.pitch, inputs)
    if (style && this.older) { // a part of the older melody, in the units of the readers
      const older = readBothWays(this.pitch, inputs)
      const up = (this.higher - this.reading.middle) / 3
      pitch = pitch.map((four, k) => Array.from(four, (v, j) => v + this.older * (older[k][j] + up - v)))
    }
""")
# the stops
swap("    return new HearingMouth(this.speaker, sentence)\n", "    return new HearingMouth(this.speaker, sentence, this.speaker.learnedStops[this.score.person.stops])\n")
swap("  constructor(speaker, sentence) {\n    super(speaker, sentence)\n    this.sentence = sentence\n", "  constructor(speaker, sentence, learned) {\n    super(speaker, sentence)\n    this.sentence = sentence\n")
swap("Math.ceil(this.steps / 200) * 200)\n  }\n", """Math.ceil(this.steps / 200) * 200)
    if (!learned) return
    this.stops = []
    this.learned = new Stops(learned, this.sounds, CONSONANT, (i) => this.picture.at(Math.min(i, this.steps - 1)))
  }
  // The stops that start before step i and are new.
  moreStops(i) {
    const more = this.learned ? this.learned.next(i * STEP) : []
    this.stops.push(...more)
    return more
  }
""")
swap("    x.push(...this.input(i).slice(80, 103))\n", "    const known = this.inputs[i]\n    x.push(...this.input(i).slice(80, 103))\n    if (this.learned && !known) this.inputs[i] = undefined // it has the stops too, and they are not known yet\n")
swap("    const pictures = this.corrector && this.picturesOf(count)\n", """    if (this.score.person.stops) this.settleStops(this.done + count + 12)
    const pictures = this.corrector && this.picturesOf(count)
""")
swap("  // The picture of the next steps.\n  picturesOf(count) {\n", """  // The learned stops until a step: the networks and the audio thread must know them before.
  settleStops(until) {
    const { sentences } = this.score
    for (let k = this.sentence; k < sentences.length && sentences[k].at < until; k++) {
      const at = sentences[k].at * STEP
      for (const s of this.mouths[k]?.moreStops(until - sentences[k].at) ?? []) this.stops.push({ ...s, from: at + s.from, open: at + s.open })
    }
  }
  // The picture of the next steps.
  picturesOf(count) {
""")
if not re.search(r"\bCONSONANT\b[^']*from './geckospeach.js|import \{[^}]*\bCONSONANT\b", s): s = s.replace("} from './geckospeach.js" + v, "  CONSONANT,\n} from './geckospeach.js" + v)
open(f, 'w').write(s)
g = sys.argv[1] + '/geckospeach.js'; t = open(g).read()
if 'export const CONSONANT ' not in t: assert t.count('\nconst CONSONANT = ') == 1; open(g, 'w').write(t.replace('\nconst CONSONANT = ', '\nexport const CONSONANT = '))
