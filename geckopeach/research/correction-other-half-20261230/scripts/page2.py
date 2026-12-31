"""The text and the persons of the page of page2.sh, after page.py of the first correction.   python3 page2.py <folder>"""
import sys; D = sys.argv[1]; V, W = '20261230correct1', '20261231sharp1'
def change(f, pairs):
    s = open(f'{D}/{f}').read().replace(V, W)
    for a, b in pairs: assert s.count(a) == 1, (f, s.count(a), a[:80]); s = s.replace(a, b)
    open(f'{D}/{f}', 'w').write(s)
def cut(s, a, b, new): i = s.index(a); return s[:i] + new + s[s.index(b, i):]
change('engine/new-voice.js', [("PEOPLE.mancorrect = { ...PEOPLE.manplain, correct: true }\n", "PEOPLE.mancorrect = { ...PEOPLE.manplain, correct: true }\nPEOPLE.mansharp = { ...PEOPLE.manplain, correct: 'sharp' } // with sharper pulses\n")])
for f in ('engine/new-voice-core.js', 'engine/geckospeach-core.js'): change(f, [])
s = open(D + '/index.html').read().replace(V, W)
s = cut(s, '<meta name="description"', '\n', '<meta name="description" content="A test build: the man of Geckospeach with sharper pulses and a learned correction. He speaks any English text live in your browser.">'); s = cut(s, '<title>', '\n', '<title>Test build: the man with sharper pulses, live</title>')
s = cut(s, '  <h1>', '</header>', '''  <h1>The man with sharper pulses</h1>
  <p><strong>A test build of 31 December 2026. No person has judged this voice yet.</strong></p>
  <p><strong>New:</strong> the vocal folds now close more sharply. So the voice has clear pulses up to 7,000 Hz, not only up to 2,600 Hz, and less noise between the pulses. A small network changes each pulse and the noise before they go into the throat. The network is not physics. It learned from 56 minutes of Kokoro, a synthetic voice.</p>
  <p><strong>Question 1: is "Man, sharper pulses" less like a machine than "Man, first correction"?</strong> Use the same text for all three. The times and the melody are the same.</p>
  <p><strong>Question 2: do you hear a buzz?</strong> The computer scores do not find a buzz well.</p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
''')
s = cut(s, '      <label><input type="radio" name="person"', '      <p id="persons-note"', '''      <label><input type="radio" name="person" value="mansharp" checked> Man, sharper pulses</label>
      <label><input type="radio" name="person" value="mancorrect"> Man, first correction</label>
      <label><input type="radio" name="person" value="manplain"> Man, no correction</label>
''')
for a, b in [("the correction learned at the normal speed", "both corrections learned at the normal speed"), ('''    <p><strong>Man of the page before</strong> has repairs that people made by hand: filters for the pulses and softer hisses, and breath that follows the vocal folds. The two others do not have them.</p>\n''', ''), ("folds: chosen('person') === 'man9' ? 'breath' : 'none'", "folds: 'none'"), ("blob/wip/geckospeach-correction/geckopeach/research/learned-correction-20261230/README.md", "blob/wip/geckospeach-correction-half/geckopeach/research/correction-other-half-20261230/README.md")]: assert s.count(a) == 1, (s.count(a), a[:70]); s = s.replace(a, b)
open(D + '/index.html', 'w').write(s)
