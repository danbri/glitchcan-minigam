"""The repair of the ends of questions, put into an engine folder of people-live-21.   python3 engine.py <engine folder>
A person with `ask: true` ends questions for yes or no as readers do. Why, and all numbers: ../README.md"""
import os, re, sys
E = sys.argv[1]; p = E + '/new-voice.js'; t = open(p).read()
def sub(a, b):
    global t; assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
sub("PEOPLE.woman9light = {", "// Questions for yes or no end as readers end them: research/questions-20261231/README.md\nPEOPLE.womanask = { ...PEOPLE.womandrift, ask: true }\nPEOPLE.manask = { ...PEOPLE.mancalm, ask: true }\nPEOPLE.woman9light = {")
sub("chance: this.person.chance, paragraph:", "chance: this.person.chance, ask: this.person.ask, paragraph:")
sub("constructor(reading, s, { index, before, style: old, chance = '' }) {", "constructor(reading, s, { index, before, style: old, chance = '', ask }) {")
sub("    this.rise = question ? (reading.rise ?? 0) : 0\n  }\n", """    this.rise = question ? (reading.rise ?? 0) : 0
    if (!ask) return
    this.asks = chances(randomFrom('ask ' + text))
    // "..., isn't it?": readers go up in 7 of 10.
    const kind = kindsOfParts(s.words).at(-1)
    this.tag = kind === 'tag'
    this.least = kind === 'yn' ? 1.5 : 4 // semitones. "You sold the car?": only the rise says that this is a question.
    if (this.tag && randomFrom('tag ' + text)() < 0.7) this.rise = reading.rise ?? 0
  }
  // The end of a question for yes or no: low in the last strong syllable, then up to the end. Readers do this in 3 of 4 such questions, each
  // time with another height and another size. Changes `pitch` from the last strong syllable on; units of 3 semitones.
  goUp(pitch) {
    const { syllables, words } = this.s
    const n = syllables.length - 1
    let from = n
    while (from > 0 && from > n - 3 && !syllables[from].accent) from--
    if (!syllables[from].accent) from = Math.max(0, n - 1)
    const middle = from ? sum(pitch.slice(0, from).map(sum)) / from / 4 : 0
    const [a, b] = [0, 0].map(() => clip(this.asks(), -1.8, 1.8))
    const after = !this.tag && (words.at(-2)?.end || words.at(-3)?.end) // "..., please?": a smaller rise
    const end = Math.max(1.5, 4 + 3 * a)
    const size = Math.max(this.least, ((from < n ? 7.2 : 5.6) + 3.5 * (0.4 * a + 0.9 * b)) * (after ? 0.75 : 1))
    for (let i = from; i <= n; i++) {
      const part = i === n ? (from === n ? UP.alone : UP.last) : i === from ? UP.strong : UP.weak
      pitch[i] = part.map((v) => middle + (end - size * (1 - v)) / 3)
    }
  }
""")
sub("// The melody and the pauses of real readers (`reading`", "// How far the pitch is on its way up, at four points of a syllable: the last strong one, a weak one after it, the last one, and a last one that is strong.\nconst UP = { strong: [0.08, 0.05, 0.09, 0.12], weak: [0.35, 0.35, 0.35, 0.35], last: [0.55, 0.8, 1, 1], alone: [0, 0.1, 0.7, 1] }\n// The melody and the pauses of real readers (`reading`")
sub("    const points = s.syllables.flatMap((y, k) => {\n", "    if (style?.asks && style.rise) style.goUp(pitch)\n    const points = s.syllables.flatMap((y, k) => {\n")
open(p, 'w').write(t)
for r, _, F in os.walk(os.path.dirname(os.path.abspath(E))):
    for f in F:
        if f.endswith(('.js', '.html')): q = os.path.join(r, f); u = open(q).read(); open(q, 'w').write(u.replace('20261231room1', '20261231ask1'))
