"""The second repair of questions, put into an engine folder of people-live-22.   python3 engine.py <engine folder> [test]      test: class Style can be loaded from outside
Persons womanask2, manask2 = womanask, manask with `ask: 2`. Why, and all numbers: ../README.md"""
import os, sys
E = sys.argv[1]; p = E + '/new-voice.js'; t = open(p).read()
def sub(a, b):
    global t; assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
sub("PEOPLE.woman9light = {", "// The same, but very short questions are not so low: research/questions2-20261231/README.md\nPEOPLE.womanask2 = { ...PEOPLE.womanask, ask: 2 }\nPEOPLE.manask2 = { ...PEOPLE.manask, ask: 2 }\nPEOPLE.woman9light = {")
sub("    if (!ask) return\n", "    if (!ask) return\n    this.again = ask > 1\n")
sub("    const middle = from ? sum(pitch.slice(0, from).map(sum)) / from / 4 : 0\n", "    let middle = from ? sum(pitch.slice(0, from).map(sum)) / from / 4 : 0\n")
sub("    const size = Math.max(this.least,", "    let size = Math.max(this.least,")
sub("    for (let i = from; i <= n; i++) {\n      const part = i === n ?", """    // One to three words ("Yes?", "Are you ready?"): readers start near their middle and stay as loud as before. Our voice gets soft under it.
    if (this.again && words.length < 4) {
      const low = Math.max(0, 3 * middle + end - size)
      size = Math.min(size, Math.max(4, HIGHEST - low))
      middle = (low + size - end) / 3
    }
    for (let i = from; i <= n; i++) {
      const part = i === n ?""")
sub("// The melody and the pauses of real readers (`reading`", """const HIGHEST = 10 // semitones over the middle of the person, for the end of a very short question
// The melody and the pauses of real readers (`reading`""")
if 'test' in sys.argv: sub("\nclass Style {", "\nexport class Style {")
open(p, 'w').write(t)
for r, _, F in os.walk(os.path.dirname(os.path.abspath(E))):
    for f in F:
        if f.endswith(('.js', '.html')): q = os.path.join(r, f); u = open(q).read(); open(q, 'w').write(u.replace('20261231ask1', '20261231ask2'))
