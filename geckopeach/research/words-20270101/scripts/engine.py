"""The better words, put into an engine folder of people-live-23.   python3 engine.py <engine folder>
Persons womanask2 and manask2 get `words: 2`; all others stay as they are. Why, and all numbers: ../README.md"""
import os, shutil, sys
E = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); p = E + '/new-voice.js'; t = open(p).read()
def sub(a, b):
    global t; assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
sub("import { ReaderMelody } from './reader-melody.js?v=20261231ask2'\n", "import { ReaderMelody } from './reader-melody.js?v=20261231ask2'\nimport { Words, readWords } from './words.js?v=20261231ask2'\n")
sub("get('words.txt', 'text')])\n        .then((all) => {\n          const speaker = new NewSpeaker(...all)\n", """get('words.txt', 'text'),
        get('words-more.txt', 'text'), get('words-letters.bin', 'arrayBuffer')])
        .then(([json, weights, dictionary, ...words]) => {
          const speaker = new NewSpeaker(json, weights, dictionary)
          speaker.addWords(...words)
""")
sub("    return !!this.timerOf(who) && ", "    return !!this.timerOf(who) && !(who.words && !this.words) && ")
sub("  stopsFile(name) {\n", "  // More words said right, for persons with `words: 2` (words.js).\n  addWords(more, letters) {\n    this.words = new Words(this.dictionary, more, letters)\n  }\n  stopsFile(name) {\n")
sub("const paragraphsOf = (text, dictionary) => ", "const paragraphsOf = (text, read) => ")
sub("  .map((part) => readText(part, dictionary).filter", "  .map((part) => read(part).filter")
sub("    this.phrases = readText(text, speaker.dictionary)\n    if (timer.tune) this.paragraphs = paragraphsOf(text, speaker.dictionary)\n",
    "    const read = (part) => (who.words ? readWords(part, speaker.words) : readText(part, speaker.dictionary))\n    this.phrases = read(text)\n    if (timer.tune) this.paragraphs = paragraphsOf(text, read)\n")
sub("PEOPLE.womanask2 = { ...PEOPLE.womanask, ask: 2 }\nPEOPLE.manask2 = { ...PEOPLE.manask, ask: 2 }\n",
    "// words: 2: more words with the right sounds: research/words-20270101/README.md\nPEOPLE.womanask2 = { ...PEOPLE.womanask, ask: 2, words: 2 }\nPEOPLE.manask2 = { ...PEOPLE.manask, ask: 2, words: 2 }\n")
open(p, 'w').write(t)
shutil.copy(here + '/../engine/words.js', E)
for f in ('words-more.txt', 'words-letters.bin'): shutil.copy(here + '/../engine/data/' + f, E + '/data')
for r, _, F in os.walk(os.path.dirname(os.path.abspath(E))):
    for f in F:
        if f.endswith(('.js', '.html')): q = os.path.join(r, f); u = open(q).read(); open(q, 'w').write(u.replace('20261231ask2', '20270101words3'))
