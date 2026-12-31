"""The engine of people-live-23 with the option `even`: the slide that is the same in each statement taken out by rule, and the right share of ends that go up (even.js, ../data/ends.json, ../../melody-rule-20261231/data/even.json).
  python3 engine.py <copy of people-live-23>/engine
Persons without `even`: the same samples. Why: ../README.md. From ../../melody-rule-20261231/scripts/engine.py."""
import json, os, sys
E, H = sys.argv[1], os.path.dirname(os.path.abspath(__file__)); V, OLD = '20261231ends1', '20261231ask2'
js = lambda v: '{ ' + ', '.join(f"{k}: {js(x) if isinstance(x, dict) else json.dumps(x)}" for k, x in v.items()) + ' }'
N, U = [json.load(open(H + f)) for f in ('/../../melody-rule-20261231/data/even.json', '/../data/ends.json')]; t = open(H + '/even.js').read(); assert t.count('const EVEN = null') == 1; O = {}
for w in N:
    of = lambda b, a: dict({k: v for k, v in N[w][b].items() if k not in ('0.5', '1')}, amount=a, **N[w][b]['%g' % a]); O[w] = dict(small=of('p', .5), full=of('mp', 1), ends=[[m, *v] for m, v in zip((8, 15, 9999), U[w]['vote'])])
for f in ('new-voice.js', 'new-voice-core.js', 'geckospeach-core.js', 'reader-melody.js'):
    s = open(f'{E}/{f}').read(); assert '?v=' + OLD in s; open(f'{E}/{f}', 'w').write(s.replace('?v=' + OLD, '?v=' + V))
open(E + '/even.js', 'w').write(t.replace('const EVEN = null', 'const EVEN = {\n' + ''.join(f'  {k}: {{\n' + ''.join(f'    {n}: {js(x) if isinstance(x, dict) else json.dumps(x)},\n' for n, x in v.items()) + '  },\n' for k, v in O.items()) + '}'))
def edit(f, pairs):
    t = open(f'{E}/{f}').read()
    for a, b in pairs: assert t.count(a) == 1, (f, t.count(a), a); t = t.replace(a, b)
    open(f'{E}/{f}', 'w').write(t)
edit('new-voice.js', [
    (f"import {{ ReaderMelody }} from './reader-melody.js?v={V}'\n", f"import {{ ReaderMelody }} from './reader-melody.js?v={V}'\nimport {{ evenMelody }} from './even.js?v={V}'\n"),
    ("//   drift: numbers for class Uneven:", "//   even: true: with `reading`: the slide that is the same in each statement is taken out, and some statements go up at the end: even.js.\n//   Questions stay as they are. research/melody-ends-20261231/README.md\n//   drift: numbers for class Uneven:"),
    ("PEOPLE.manask2 = { ...PEOPLE.manask, ask: 2 }\n", "PEOPLE.manask2 = { ...PEOPLE.manask, ask: 2 }\n// Statements without the same slide, and not all with the same end: research/melody-ends-20261231/README.md\nPEOPLE.womanends = { ...PEOPLE.womanask2, even: true }\nPEOPLE.manends = { ...PEOPLE.manask2, even: true }\n"),
    ("  timerOf({ rhythm = 'own', reading, lengths, melody, tune }) {\n", """  timerOf({ rhythm = 'own', reading, lengths, melody, tune, even }) {
    if (even) {
      const timer = this.timerOf({ rhythm, reading, lengths, melody })
      if (!timer || !this.tune) return undefined
      return (this.timers[`${rhythm} ${reading} ${lengths} ${melody} even`] ||= Object.assign(Object.create(timer), { even: reading, readings: this.tune, female: reading === 'woman' ? 1 : 0 }))
    }
"""),
    ("    if (style?.asks && style.rise) style.goUp(pitch)\n", "    if (style && this.even) pitch = evenMelody(s, pitch, this.even, this.readings.mean(s, inputs, place, this.female))\n    if (style?.asks && style.rise) style.goUp(pitch)\n"),
    ("      who.tune && !this.tune &&", "      (who.tune || who.even) && !this.tune &&"),
    ("    if (timer.tune) this.paragraphs", "    if (timer.tune || timer.even) this.paragraphs"),
])
SEEN = '''    const before = paragraph.before
    const own = [female, before ? 1 : 0, ...(before ?? [0, 0]).map((v) => clip(v, -3, 3))]
    const rows = moreInputs(s, inputs, this.table, paragraph).map((x) => [...x, ...own])
    return this.readBothWays(this.enc, rows)
'''
edit('reader-melody.js', [('import { clip, kindsOfParts, layer, sum }', 'import { clip, kindsOfParts, layer, randomFrom, sum }'),
  ("  // The next sentence of the paragraph hears", """  // The mean of many readings: no chance is left, only what the readings have in common. goesUp: the share of the readings that go up by 2 semitones
  // or more at the end. place: { index, chance, paragraph }.
  mean(s, inputs, place, female, readings = 32) {
    const paragraph = place.paragraph ?? { index: 0, count: 1, said: new Set() }
    const random = randomFrom(`mean ${place.index} ` + s.words.map((w) => w.text).join(' '))
    const seen = this.seen(s, inputs, paragraph, female)
    const all = Array.from({ length: readings }, () => this.draw(seen, random).out)
    const out = seen.map((_, i) => [0, 1, 2, 3].map((j) => sum(all.map((y) => y[i][j])) / readings))
    paragraph.index++
    this.heard(out, paragraph)
    const up = all.filter((y) => y.at(-1)[3] - Math.min(...y.slice(-2).flat()) >= 2 / 3)
    return Object.assign(out, { goesUp: up.length / readings })
  }
  // The next sentence of the paragraph hears"""),
  ("  // -> for each syllable four values, units of 3 semitones", "  // The text, read in both directions.\n  seen(s, inputs, paragraph, female) {\n" + SEEN + "  }\n  // -> for each syllable four values, units of 3 semitones"),
  (SEEN.replace("return ", "const seen = "), "    const seen = this.seen(s, inputs, paragraph, female)\n"),
])
