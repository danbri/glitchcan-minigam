"""After page2.py of the other half: the option `clear` (`bright` of a correction), its persons and the text of the page.   python3 page3.py <folder>"""
import sys; D = sys.argv[1]; V, W = '20261231sharp1', '20261231clear1'
def change(f, pairs):
    s = open(f'{D}/{f}').read().replace(V, W)
    for a, b in pairs: assert s.count(a) == 1, (f, s.count(a), a[:80]); s = s.replace(a, b)
    open(f'{D}/{f}', 'w').write(s)
def cut(s, a, b, new): i = s.index(a); return s[:i] + new + s[s.index(b, i):]
change('engine/new-voice.js', [("new Corrector(speaker.correctionOf(score.person))", "new Corrector(speaker.correctionOf(score.person), score.person.clear)"),
 ("correct: 'sharp' } // with sharper pulses\n", "correct: 'sharp' } // with sharper pulses\n// The same two, as bright over 1 kHz as their teacher\nPEOPLE.manclear = { ...PEOPLE.mancorrect, clear: true }\nPEOPLE.mansharpclear = { ...PEOPLE.mansharp, clear: true }\n")])
for f in ('engine/new-voice-core.js', 'engine/geckospeach-core.js'): change(f, [])
s = open(D + '/index.html').read().replace(V, W)
s = cut(s, '<meta name="description"', '\n', '<meta name="description" content="A test build: the man of Geckospeach with a learned correction and a brighter colour. He speaks any English text live in your browser.">'); s = cut(s, '<title>', '\n', '<title>Test build: the man with a brighter colour, live</title>')
s = cut(s, '  <h1>', '</header>', '''  <h1>The man with a brighter colour</h1>
  <p><strong>A test build of 31 December 2026. No person has judged this voice yet.</strong></p>
  <p><strong>New:</strong> the first correction makes the voice too dull. "Brighter" gives all sounds 2.2 dB more over 1,000 Hz, so that the voice is as bright as its teacher.</p>
  <p><strong>Question: are the words clearer in a noisy room, and is the voice still as natural?</strong> Use the same text for all. The times and the melody are the same.</p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
''')
s = cut(s, '      <label><input type="radio" name="person"', '      <p id="persons-note"', '''      <label><input type="radio" name="person" value="manclear" checked> Man, first correction, brighter</label>
      <label><input type="radio" name="person" value="mancorrect"> Man, first correction</label>
      <label><input type="radio" name="person" value="mansharp"> Man, sharper pulses</label>
      <label><input type="radio" name="person" value="manplain"> Man, no correction</label>
''')
a = 'blob/wip/geckospeach-correction-half/geckopeach/research/correction-other-half-20261230/README.md'; assert s.count(a) == 1; s = s.replace(a, 'blob/wip/geckospeach-clear-words/geckopeach/research/clear-words-20261231/README.md')
open(D + '/index.html', 'w').write(s)
