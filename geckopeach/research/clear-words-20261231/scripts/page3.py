"""After page2.py of the other half: the option `clear` (class Hiss of correction.js), its persons and the text of the page.   python3 page3.py <folder>"""
import sys; D = sys.argv[1]; V, W = '20261231sharp1', '20261231clear1'
def change(f, pairs):
    s = open(f'{D}/{f}').read().replace(V, W)
    for a, b in pairs: assert s.count(a) == 1, (f, s.count(a), a[:80]); s = s.replace(a, b)
    open(f'{D}/{f}', 'w').write(s)
def cut(s, a, b, new): i = s.index(a); return s[:i] + new + s[s.index(b, i):]
change('engine/new-voice.js', [("import { CorrectionNet, Corrector } from", "import { CorrectionNet, Corrector, Hiss } from"),
 ("    if (score.person.correct) this.corrector = new Corrector(speaker.correctionOf(score.person))\n", "    if (score.person.correct) {\n      const net = speaker.correctionOf(score.person)\n      this.corrector = new Corrector(net, score.person.clear && net.hiss ? new Hiss(net.hiss, score.segments) : null)\n    }\n"),
 ("correct: 'sharp' } // with sharper pulses\n", "correct: 'sharp' } // with sharper pulses\n// The same two with clear hisses\nPEOPLE.manclear = { ...PEOPLE.mancorrect, clear: true }\nPEOPLE.mansharpclear = { ...PEOPLE.mansharp, clear: true }\n")])
for f in ('engine/new-voice-core.js', 'engine/geckospeach-core.js'): change(f, [])
s = open(D + '/index.html').read().replace(V, W)
s = cut(s, '<meta name="description"', '\n', '<meta name="description" content="A test build: the man of Geckospeach with a learned correction and clear hisses. He speaks any English text live in your browser.">'); s = cut(s, '<title>', '\n', '<title>Test build: the man with clear hisses, live</title>')
s = cut(s, '  <h1>', '</header>', '''  <h1>The man with clear hisses</h1>
  <p><strong>A test build of 31 December 2026. No person has judged this voice yet.</strong></p>
  <p><strong>New:</strong> the first correction makes S, SH and CH too weak. "Clear hisses" makes them as strong as those of its teacher, with a fixed number of decibels for each sound.</p>
  <p><strong>Question: are the ends of words such as "boats", "keys" and "beans" clearer, and is the voice still as natural?</strong> Use the same text for all. The times and the melody are the same.</p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
''')
s = cut(s, '      <label><input type="radio" name="person"', '      <p id="persons-note"', '''      <label><input type="radio" name="person" value="manclear" checked> Man, first correction, clear hisses</label>
      <label><input type="radio" name="person" value="mancorrect"> Man, first correction</label>
      <label><input type="radio" name="person" value="mansharp"> Man, sharper pulses</label>
      <label><input type="radio" name="person" value="manplain"> Man, no correction</label>
''')
a = 'blob/wip/geckospeach-correction-half/geckopeach/research/correction-other-half-20261230/README.md'; assert s.count(a) == 1; s = s.replace(a, 'blob/wip/geckospeach-clear-words/geckopeach/research/clear-words-20261231/README.md')
open(D + '/index.html', 'w').write(s)
