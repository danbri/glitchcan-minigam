"""The text and the persons of the page of page.sh.   python3 page.py <folder>"""
import re, sys; D = sys.argv[1]; V = '20261230correct1'
def change(f, pairs):
    s = open(f'{D}/{f}').read()
    for a, b in pairs: assert s.count(a) >= 1, (f, a[:80]); s = s.replace(a, b)
    open(f'{D}/{f}', 'w').write(s)
def cut(s, a, b, new): i = s.index(a); return s[:i] + new + s[s.index(b, i):]
for f in ('engine/new-voice.js', 'engine/new-voice-core.js'): change(f, [('20261230lengths3', V)])
change('engine/geckospeach-core.js', [("'./correction.js'", f"'./correction.js?v={V}'")]); change('engine/new-voice.js', [("'./correction.js'", f"'./correction.js?v={V}'"),
  ("PEOPLE.woman9light =", "// The man without the repairs of his filters, and the same with the learned correction (correction.js).\nPEOPLE.manplain = { reading: 'man', lengths: 'man', chance: 'man', lastValve: true }\nPEOPLE.mancorrect = { ...PEOPLE.manplain, correct: true }\nPEOPLE.woman9light =")])
s = open(D + '/index.html').read(); s = s.replace('20261230lengths3', V)
s = cut(s, '<meta name="description"', '\n', '<meta name="description" content="A test build: the man of Geckospeach with and without a small learned correction. He speaks any English text live in your browser.">'); s = cut(s, '<title>', '\n', '<title>Test build: the man with a small learned correction, live</title>')
s = cut(s, '  <h1>', '</header>', '''  <h1>The man with a small learned correction</h1>
  <p><strong>A test build of 30 December 2026. No person has judged this voice yet.</strong></p>
  <p><strong>New:</strong> our physical engine still makes the sound: vocal folds, throat, mouth and nose. A small network now changes each pulse of the vocal folds, and the noise between the pulses, before they go into the throat. This part is not physics. The network learned it from 56 minutes of Kokoro, a synthetic voice.</p>
  <p><strong>Question: is "Man, with the correction" less like a machine than the two others?</strong> Use the same text for all three. The times and the melody are the same.</p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
''')
s = cut(s, '      <label><input type="radio" name="person"', '      <p id="persons-note"', '''      <label><input type="radio" name="person" value="mancorrect" checked> Man, with the correction</label>
      <label><input type="radio" name="person" value="manplain"> Man, the same without the correction</label>
      <label><input type="radio" name="person" value="man9"> Man of the page before</label>
''')
s = cut(s, '    <fieldset id="folds"', '    <div class="row">', '')
s = cut(s, '  <section aria-labelledby="what-h">', '</main>', '''  <section aria-labelledby="what-h">
    <h2 id="what-h">What this is</h2>
    <p>Small networks choose the times, the melody and the sound of each word, and set the shape of the mouth in a model of the human throat, mouth and nose. The model then makes the sound.</p>
    <p><strong>The correction:</strong> for each pulse of the vocal folds, one more small network (0.15 MB) says how strong and how late each part of its spectrum should be. It says the same for the noise, at four places between two pulses.</p>
    <p><strong>Limits:</strong> the correction learned at the normal speed and pitch only, and only up to 7,300 Hz. It learned from one synthetic voice, so the man can sound more like that voice (Kokoro am_michael).</p>
    <p><strong>Man of the page before</strong> has repairs that people made by hand: filters for the pulses and softer hisses, and breath that follows the vocal folds. The two others do not have them.</p>
    <p>The networks learned from the speech of Kokoro (Kokoro-82M, voices am_michael and af_heart, Apache 2.0) and from CMU ARCTIC, free recordings of real readers (copyright 2003 Carnegie Mellon University). The levels come from VCTK (University of Edinburgh, CC BY 4.0), HiFi-TTS (NVIDIA, CC BY 4.0) and LibriTTS (H. Zen and others, 2019, CC BY 4.0; made from LibriVox recordings). The dictionary comes from CMUdict (Carnegie Mellon University). None of them takes part when these voices speak.</p>
    <p><a href="https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction/geckopeach/research/learned-correction-20261230/README.md">The record of this work</a></p>
    <p class="back"><a href="../people-live-9/">The page before</a></p>
  </section>
''')
s = s.replace("folds: chosen('folds'), person: chosen('person')", "folds: chosen('person') === 'man9' ? 'breath' : 'none', person: chosen('person')").replace("['persons', 'folds', 'text'", "['persons', 'text'")
assert 'folds-note' not in s and "chosen('folds')" not in s; open(D + '/index.html', 'w').write(s)
