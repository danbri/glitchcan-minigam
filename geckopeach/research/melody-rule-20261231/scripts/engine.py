"""The engine of people-live-20 with the option `even`: the fixed slide of each statement taken out by rule (even.js, ../data/even.json).   python3 engine.py <copy of people-live-20>/engine
Persons without `even`: the same samples. Why: ../README.md"""
import json, os, re, sys
E, H = sys.argv[1], os.path.dirname(os.path.abspath(__file__)); V = '20261231even1'
js = lambda v: '{ ' + ', '.join(f"{k if k.isidentifier() else repr(k)}: {js(x) if isinstance(x, dict) else json.dumps(x)}" for k, x in v.items()) + ' }'
N = json.load(open(H + '/../data/even.json')); t = open(H + '/even.js').read(); assert t.count('const EVEN = null') == 1
for f in ('new-voice.js', 'new-voice-core.js', 'geckospeach-core.js', 'reader-melody.js'):
    s = open(f'{E}/{f}').read(); assert re.search(r'\?v=20261231tune1', s); open(f'{E}/{f}', 'w').write(s.replace('?v=20261231tune1', '?v=' + V))
open(E + '/even.js', 'w').write(t.replace('const EVEN = null', 'const EVEN = {\n' + ''.join(f'  {k}: {js(v)},\n' for k, v in N.items()) + '}'))
def edit(f, pairs):
    t = open(f'{E}/{f}').read()
    for a, b in pairs: assert t.count(a) == 1, (f, t.count(a), a); t = t.replace(a, b)
    open(f'{E}/{f}', 'w').write(t)
edit('new-voice.js', [
    (f"import {{ ReaderMelody }} from './reader-melody.js?v={V}'\n", f"import {{ ReaderMelody }} from './reader-melody.js?v={V}'\nimport {{ evenMelody }} from './even.js?v={V}'\n"),
    ("//   back: how near the body", "//   even: 0.5 or 1: with `reading`: the slide that is the same in each statement is taken out, half or all of it: even.js,\n//   research/melody-rule-20261231/README.md. Questions stay as they are.\n//   back: how near the body"),
    ("PEOPLE.womantune = { ...PEOPLE.womanclear, tune: true }\n", "PEOPLE.womantune = { ...PEOPLE.womanclear, tune: true }\n// Without the slide that is the same in each statement: research/melody-rule-20261231/README.md\n" + ''.join(f"PEOPLE.{w}even{n} = {{ ...PEOPLE.{b}, even: {a} }}\n" for a, n in ((.5, 'half'), (1, '')) for w, b in (('man', 'manboth'), ('woman', 'womanclear')))),
    ("  timerOf({ rhythm = 'own', reading, lengths, melody, tune }) {\n", """  timerOf({ rhythm = 'own', reading, lengths, melody, tune, even }) {
    if (even) {
      const timer = this.timerOf({ rhythm, reading, lengths, melody, tune })
      if (!timer) return undefined
      return (this.timers[`${rhythm} ${reading} ${lengths} ${melody} ${tune} even ${even}`] ||= Object.assign(Object.create(timer), { even: { reading, amount: even } }))
    }
"""),
    ("    const points = s.syllables.flatMap((y, k) => {\n", "    if (style && this.even) pitch = evenMelody(s, pitch, this.even)\n    const points = s.syllables.flatMap((y, k) => {\n"),
])
