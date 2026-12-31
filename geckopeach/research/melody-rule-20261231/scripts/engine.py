"""The engine of people-live-20 with the option `even`: the fixed slide of each statement taken out by rule (even.js, ../data/even.json).   python3 engine.py <copy of people-live-20>/engine [version of the start, default 20261231tune1; for people-live-22: 20261231ask1]
Persons without `even`: the same samples. Why: ../README.md"""
import json, os, sys
E, H = sys.argv[1], os.path.dirname(os.path.abspath(__file__)); V = '20261231even1'; OLD = sys.argv[2] if len(sys.argv) > 2 else '20261231tune1'
js = lambda v: '{ ' + ', '.join(f"{k if k.isidentifier() else repr(k)}: {js(x) if isinstance(x, dict) else json.dumps(x)}" for k, x in v.items()) + ' }'
N = json.load(open(H + '/../data/even.json')); t = open(H + '/even.js').read(); assert t.count('const EVEN = null') == 1
for f in ('new-voice.js', 'new-voice-core.js', 'geckospeach-core.js', 'reader-melody.js'):
    s = open(f'{E}/{f}').read(); assert '?v=' + OLD in s; open(f'{E}/{f}', 'w').write(s.replace('?v=' + OLD, '?v=' + V))
open(E + '/even.js', 'w').write(t.replace('const EVEN = null', 'const EVEN = {\n' + ''.join(f'  {k}: {js(v)},\n' for k, v in N.items()) + '}'))
def edit(f, pairs):
    t = open(f'{E}/{f}').read()
    for a, b in pairs: assert t.count(a) == 1, (f, t.count(a), a); t = t.replace(a, b)
    open(f'{E}/{f}', 'w').write(t)
edit('new-voice.js', [
    (f"import {{ ReaderMelody }} from './reader-melody.js?v={V}'\n", f"import {{ ReaderMelody }} from './reader-melody.js?v={V}'\nimport {{ evenMelody }} from './even.js?v={V}'\n"),
    ("//   back: how near the body", "//   even: 0.5 or 1: with `reading`: the slide that is the same in each statement is taken out, half or all of it: even.js,\n//   research/melody-rule-20261231/README.md. Questions stay as they are.\n//   mean: true: with `even: 1`: first the middle of this melody and of the mean of 32 readings of `tune`.\n//   back: how near the body"),
    ("PEOPLE.womantune = { ...PEOPLE.womanclear, tune: true }\n", "PEOPLE.womantune = { ...PEOPLE.womanclear, tune: true }\n// Without the slide that is the same in each statement: research/melody-rule-20261231/README.md\n" + ''.join(f"PEOPLE.{w}even{n} = {{ ...PEOPLE.{b}, even: {a} }}\n" for a, n in ((.5, 'half'), (1, '')) for w, b in (('man', 'manboth'), ('woman', 'womanclear'))) + "PEOPLE.manevenmean = { ...PEOPLE.maneven, mean: true }\nPEOPLE.womanevenmean = { ...PEOPLE.womaneven, mean: true }\n"),
    ("  timerOf({ rhythm = 'own', reading, lengths, melody, tune }) {\n", """  timerOf({ rhythm = 'own', reading, lengths, melody, tune, even, mean }) {
    if (even) {
      const timer = this.timerOf({ rhythm, reading, lengths, melody })
      if (!timer || (mean && !this.tune)) return undefined
      return (this.timers[`${rhythm} ${reading} ${lengths} ${melody} ${mean} even ${even}`] ||= Object.assign(Object.create(timer), { even: { reading, amount: even }, mean: mean && this.tune, female: reading === 'woman' ? 1 : 0 }))
    }
"""),
    ("    const points = s.syllables.flatMap((y, k) => {\n", "    if (style && this.even) pitch = evenMelody(s, pitch, this.even, this.mean && this.mean.mean(s, inputs, place, this.female))\n    const points = s.syllables.flatMap((y, k) => {\n"),

    ("      who.tune && !this.tune &&", "      (who.tune || who.mean) && !this.tune &&"),
    ("    if (timer.tune) this.paragraphs", "    if (timer.tune || timer.mean) this.paragraphs"),
])
edit('reader-melody.js', [('import { clip, kindsOfParts, layer, sum }', 'import { clip, kindsOfParts, layer, randomFrom, sum }'),
  ("  // The next sentence of the paragraph hears", """  // The mean of many readings: no chance is left, only what the readings have in common. place: { index, chance, paragraph }.
  mean(s, inputs, place, female, readings = 32) {
    const paragraph = place.paragraph ?? { index: 0, count: 1, said: new Set() }
    const random = randomFrom(`mean ${place.index} ` + s.words.map((w) => w.text).join(' '))
    const seen = this.seen(s, inputs, paragraph, female)
    const all = Array.from({ length: readings }, () => this.draw(seen, random).out)
    const out = seen.map((_, i) => [0, 1, 2, 3].map((j) => sum(all.map((y) => y[i][j])) / readings))
    paragraph.index++
    this.heard(out, paragraph)
    return out
  }
  // The next sentence of the paragraph hears"""),
  ("  melody(s, inputs, paragraph, random, female) {\n", "  seen(s, inputs, paragraph, female) {\n"),
  ("    const seen = this.readBothWays(this.enc, rows)\n", "    return this.readBothWays(this.enc, rows)\n  }\n  melody(s, inputs, paragraph, random, female) {\n    const seen = this.seen(s, inputs, paragraph, female)\n"),
])
