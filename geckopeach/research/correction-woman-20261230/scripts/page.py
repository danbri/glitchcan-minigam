"""The text and the persons of the page of page.sh.   python3 page.py <folder>"""
import sys; D = sys.argv[1]; V = '20261230correctw1'
def change(f, pairs):
    s = open(f'{D}/{f}').read()
    for a, b in pairs: assert s.count(a) >= 1, (f, a[:80]); s = s.replace(a, b)
    open(f'{D}/{f}', 'w').write(s)
def cut(s, a, b, new): i = s.index(a); return s[:i] + new + s[s.index(b, i):]
for f in ('engine/new-voice.js', 'engine/new-voice-core.js', 'engine/geckospeach-core.js'): change(f, [('20261230correct2', V)])
change('engine/new-voice.js', [("PEOPLE.woman9light =", "// The woman without the repairs made by hand, and the same with the correction that she learned: research/correction-woman-20261230/README.md\nPEOPLE.womanplain = { rhythm: 'away', length: 0.972, throat: 0.9, pitch: 1.78, reading: 'woman', lengths: 'woman', chance: 'woman', lastValve: true, gain: GAIN }\nPEOPLE.womancorrect = { ...PEOPLE.womanplain, correct: 'woman' }\nPEOPLE.woman9light =".replace('GAIN', sys.argv[2] if len(sys.argv) > 2 else '0'))])
s = open(D + '/index.html').read(); s = s.replace('20261230correct2', V)
s = cut(s, '<meta name="description"', '\n', '<meta name="description" content="A test build: the woman of Geckospeach with and without a small learned correction. She speaks any English text live in your browser.">'); s = cut(s, '<title>', '\n', '<title>Test build: the woman with a small learned correction, live</title>')
s = cut(s, '  <h1>', '</header>', '''  <h1>The woman with a small learned correction</h1>
  <p><strong>A test build of 30 December 2026. No person has judged this voice yet.</strong></p>
  <p><strong>New:</strong> our physical engine still makes the sound: vocal folds, throat, mouth and nose. A small network changes each pulse of the vocal folds, and the noise between the pulses, before they go into the throat. This part is not physics. The network learned it from RESULT_MIN minutes of Kokoro, a synthetic voice.</p>
  <p><strong>Question: is "Woman, with the correction" less like a machine than the two other women?</strong> Use the same text for all. The times and the melody of the three women are the same.</p>
  <p>RESULT_TEXT</p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
''')
s = cut(s, '      <label><input type="radio" name="person"', '      <p id="persons-note"', '''      <label><input type="radio" name="person" value="womancorrect" checked> Woman, with the correction</label>
      <label><input type="radio" name="person" value="womanplain"> Woman, the same without the correction</label>
      <label><input type="radio" name="person" value="woman9"> Woman of the page before</label>
      <label><input type="radio" name="person" value="mancorrect"> Man, with his correction</label>
''')
s = cut(s, '  <section aria-labelledby="what-h">', '</main>', '''  <section aria-labelledby="what-h">
    <h2 id="what-h">What this is</h2>
    <p>Small networks choose the times, the melody and the sound of each word, and set the shape of the mouth in a model of the human throat, mouth and nose. The model then makes the sound.</p>
    <p><strong>The correction:</strong> for each pulse of the vocal folds, one more small network (0.15 MB) says how strong and how late each part of its spectrum should be. It says the same for the noise, at four places between two pulses. The woman and the man have different networks.</p>
    <p><strong>Limits:</strong> the correction learned at the normal speed and pitch only, and only up to 7,300 Hz. It learned from one synthetic voice (Kokoro af_heart), so the woman can sound more like that voice.</p>
    <p><strong>Woman of the page before</strong> has repairs that people made by hand: the strength of each hiss, breath, less regular vocal folds, and noise over 7,000 Hz. The two other women do not have them.</p>
    <p>The networks learned from the speech of Kokoro (Kokoro-82M, voices am_michael and af_heart, Apache 2.0) and from CMU ARCTIC, free recordings of real readers (copyright 2003 Carnegie Mellon University). The levels come from VCTK (University of Edinburgh, CC BY 4.0), HiFi-TTS (NVIDIA, CC BY 4.0) and LibriTTS (H. Zen and others, 2019, CC BY 4.0; made from LibriVox recordings). The dictionary comes from CMUdict (Carnegie Mellon University). None of them takes part when these voices speak.</p>
    <p><a href="https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction-woman/geckopeach/research/correction-woman-20261230/README.md">The record of this work</a></p>
    <p class="back"><a href="../people-live-13/">The page before: the man with his correction</a></p>
  </section>
''')
a = "folds: chosen('person') === 'man9' ? 'breath' : 'none'"; assert a in s; s = s.replace(a, "folds: chosen('person') === 'woman9' ? 'breath' : 'none'")
open(D + '/index.html', 'w').write(s)
