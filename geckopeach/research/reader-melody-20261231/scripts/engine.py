"""The engine of people-live-19 with the option `tune`: the melody of one reading, from how many readers differ (reader-melody.js).   python3 engine.py <copy of people-live-19>/engine <folder with new-voice-tune.json and .bin>
tune: true needs `reading` (the pauses and the speed stay). Persons without it: the same samples. Why: ../README.md"""
import re, shutil, sys, os
E, D, H = sys.argv[1], sys.argv[2], os.path.dirname(os.path.abspath(__file__)); V = '20261231tune1'
shutil.copy(H + '/../../../reader-melody.js', E)
for f in ('new-voice.js', 'new-voice-core.js', 'geckospeach-core.js', 'reader-melody.js'):
    t = open(f'{E}/{f}').read(); assert re.search(r'\?v=20261231\w+', t); open(f'{E}/{f}', 'w').write(re.sub(r'\?v=20261231\w+', '?v=' + V, t))
def edit(f, pairs):
    t = open(f'{E}/{f}').read()
    for a, b in pairs: assert t.count(a) == 1, (f, t.count(a), a); t = t.replace(a, b)
    open(f'{E}/{f}', 'w').write(t)
edit('new-voice.js', [
    (f"import {{ Stops }} from './stops.js?v={V}'\n", f"import {{ Stops }} from './stops.js?v={V}'\nimport {{ ReaderMelody }} from './reader-melody.js?v={V}'\n"),
    ("//   back: how near the body", "//   tune: true: the melody of one reading, drawn from how many readers differ; data/new-voice-tune.json and .bin: reader-melody.js,\n//   research/reader-melody-20261231/README.md. It takes the place of the melody of `reading` and of `melody`.\n//   back: how near the body"),
    ("    if (this.timerOf(who) && !(who.correct && !this.correctionOf(who))) return Promise.resolve()\n", "    if (this.knows(who)) return Promise.resolve()\n"),
    ("      who.lengths && !this.manyLengths &&", "      who.tune && !this.tune && this.lesson('tune', (...files) => this.addTune(...files)),\n      who.lengths && !this.manyLengths &&"),
    ("  timerOf({ rhythm = 'own', reading, lengths, melody }) {\n", """  timerOf({ rhythm = 'own', reading, lengths, melody, tune }) {
    if (tune) {
      const timer = this.timerOf({ rhythm, reading, lengths })
      if (!timer || !this.tune) return undefined
      return (this.timers[`${rhythm} ${reading} ${lengths} tune`] ||= Object.assign(Object.create(timer), { tune: this.tune, female: reading === 'woman' ? 1 : 0 }))
    }
"""),
    ("  addLengths(json, weights) {\n", "  addTune(json, weights) {\n    this.tune = new ReaderMelody(withMatrices(json, weights), readBothWays)\n  }\n  addLengths(json, weights) {\n"),
    ("    this.phrases = readText(text, speaker.dictionary)\n", "    this.phrases = readText(text, speaker.dictionary)\n    if (timer.tune) this.paragraphs = paragraphsOf(text, speaker.dictionary)\n"),
    ("chance: this.person.chance })\n    ;[this.before", """chance: this.person.chance, paragraph: this.paragraphs?.[0] })
    if (this.paragraphs?.length > 1 && this.paragraphs[0].index >= this.paragraphs[0].count) this.paragraphs.shift()
    ;[this.before"""),
    ("\n// Only the first sentence is ready at once;", """
// Paragraphs of a text (an empty line is between them): { index: sentences until now, count, said: words until now }
const paragraphsOf = (text, dictionary) => text.split(/\\n\\s*\\n/)
  .map((part) => readText(part, dictionary).filter(({ end }, i, all) => end !== ',' || i === all.length - 1).length)
  .filter((count) => count).map((count) => ({ index: 0, count, said: new Set() }))

// Only the first sentence is ready at once;"""),
    ("    if (style && this.older && !style.rise) {", "    if (this.tune) {\n      const paragraph = place.paragraph ?? { index: 0, count: 1, said: new Set() }\n      const drawn = this.tune.melody(s, inputs, paragraph, randomFrom(`tune ${place.index} ${place.chance ?? ''} ` + s.words.map((w) => w.text).join(' ')), this.female)\n      // In a question for yes or no it goes up too seldom: the melody of `reading` stays there.\n      if (style.rise) this.tune.heard(pitch, paragraph)\n      else pitch = drawn\n    }\n    if (style && this.older && !this.tune && !style.rise) {"),
    ("PEOPLE.woman9light =", "// The melody of one reading, from how many readers differ: research/reader-melody-20261231/README.md\nPEOPLE.mantune = { ...PEOPLE.manboth, tune: true }\nPEOPLE.womantune = { ...PEOPLE.womanclear, tune: true }\nPEOPLE.woman9light ="),
])
for e in ('json', 'bin'): shutil.copy(f'{D}/new-voice-tune.{e}', E + '/data/')
