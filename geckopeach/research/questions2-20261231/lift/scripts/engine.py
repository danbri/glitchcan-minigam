"""The weaker lift for the woman, put into an engine folder of people-live-23.   python3 engine.py <engine folder> [test] [-2]      test: class Style can be loaded from outside; -2: another lowest place (only for the second try)
Person womanask3 = womanask with `ask: 3`. Why, and all numbers: ../../lift.md"""
import os, sys
E = sys.argv[1]; p = E + '/new-voice.js'; t = open(p).read(); low = '-2' if '-2' in sys.argv else '-1.5'
def sub(a, b):
    global t; assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
sub("PEOPLE.manask2 = {", "PEOPLE.womanask3 = { ...PEOPLE.womanask, ask: 3 } // a weaker lift: research/questions2-20261231/lift.md\nPEOPLE.manask2 = {")
sub("    this.again = ask > 1\n", "    this.lowest = ask > 2 ? LOWEST : ask > 1 ? 0 : null\n")
sub("    if (this.again && words.length < 4) {\n      const low = Math.max(0, ", "    if (this.lowest !== null && words.length < 4) {\n      const low = Math.max(this.lowest, ")
sub("const HIGHEST = 10 ", f"const LOWEST = {low} // semitones over the middle of the person, for the lowest place of a very short question with `ask: 3`. With 0 the woman was too near to one real reader\nconst HIGHEST = 10 ")
if 'test' in sys.argv: sub("\nclass Style {", "\nexport class Style {")
open(p, 'w').write(t)
for r, _, F in os.walk(os.path.dirname(os.path.abspath(E))):
    for f in F:
        if f.endswith(('.js', '.html')): q = os.path.join(r, f); u = open(q).read(); open(q, 'w').write(u.replace('20261231ask2', '20261231ask3'))
