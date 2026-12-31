"""The text and the persons of the page of page.sh.   python3 page.py <folder>"""
import re, sys; D = sys.argv[1]; V = '20261231stops1'; OLD = '20261230correct3'
read = lambda f: open(f'{D}/{f}').read()
def write(f, s): open(f'{D}/{f}', 'w').write(s)
def cut(s, a, b, new): i = s.index(a); return s[:i] + new + s[s.index(b, i):]
for f in ('engine/new-voice.js', 'engine/new-voice-core.js', 'engine/geckospeach-core.js'): s = read(f); assert OLD in s; write(f, s.replace(OLD, V))
s = read('engine/new-voice.js'); a = 'PEOPLE.woman9light ='; assert s.count(a) == 1
write('engine/new-voice.js', s.replace(a, "// The woman without the repairs made by hand, and the same with learned stops and the middle of two melodies: research/text-side-20261231/README.md\nPEOPLE.womanplain = { rhythm: 'away', length: 0.972, throat: 0.9, pitch: 1.78, reading: 'woman', lengths: 'woman', chance: 'woman', lastValve: true }\nPEOPLE.womanstops = { ...PEOPLE.womanplain, stops: 'woman', melody: 0.5 }\n" + a))
s = read('index.html').replace(OLD, V)
s = cut(s, '<meta name="description"', '\n', '<meta name="description" content="A test build: the woman of Geckospeach with and without two repairs of melody and consonants. She speaks any English text live in your browser.">'); s = cut(s, '<title>', '\n', '<title>Test build: the woman with new melody and stops, live</title>')
s = cut(s, '  <h1>', '</header>', '''  <h1>The woman with a new melody and new stops</h1>
  <p><strong>A test build of 31 December 2026. No person has judged this voice yet.</strong></p>
  <p><strong>New:</strong> two things. The melody is now the middle of two melodies: one learned from many real readers, one from Kokoro, a synthetic voice. And the moments when the mouth opens for P, T, K, B, D, G, CH and J now come from the sound picture that the voice plans for each sentence. Before, they came from a fixed table.</p>
  <p><strong>Question: does "Woman, new" sound more natural than "Woman, before"?</strong> Use the same text for both. Only the melody and these consonants are different.</p>
  <p><strong>Result of the programs:</strong> on 23 new sentences, four programs that guess the opinion of listeners all give the new woman more points. A program can not tell if a voice is good. The melody is nearer to that of Kokoro, and those programs can prefer that.</p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
''')
s = cut(s, '      <label><input type="radio" name="person"', '      <p id="persons-note"', '''      <label><input type="radio" name="person" value="womanstops" checked> Woman, new</label>
      <label><input type="radio" name="person" value="womanplain"> Woman, before</label>
      <label><input type="radio" name="person" value="woman9"> Woman, before, with repairs made by hand</label>
''')
s = cut(s, '  <section aria-labelledby="what-h">', '</main>', '''  <section aria-labelledby="what-h">
    <h2 id="what-h">What this is</h2>
    <p>Small networks choose the times, the melody and the sound of each word, and set the shape of the mouth in a model of the human throat, mouth and nose. The model then makes the sound.</p>
    <p><strong>Woman, before, with repairs made by hand</strong> has a set strength for each hiss, more breath, less regular vocal folds, and noise over 7,000 Hz. The two other women do not have these repairs.</p>
    <p>The networks learned from the speech of Kokoro (Kokoro-82M, voices am_michael and af_heart, Apache 2.0) and from CMU ARCTIC, free recordings of real readers (copyright 2003 Carnegie Mellon University). The levels come from VCTK (University of Edinburgh, CC BY 4.0), HiFi-TTS (NVIDIA, CC BY 4.0) and LibriTTS (H. Zen and others, 2019, CC BY 4.0; made from LibriVox recordings). The dictionary comes from CMUdict (Carnegie Mellon University). None of them takes part when these voices speak.</p>
    <p><a href="https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-text-side/geckopeach/research/text-side-20261231/README.md">The record of this work</a></p>
    <p class="back"><a href="../people-live-14/">The page of the man with his correction</a></p>
  </section>
''')
s, n = re.subn(r"folds: chosen\('person'\) === '[a-z0-9]+' \? 'breath' : 'none'", "folds: chosen('person') === 'woman9' ? 'breath' : 'none'", s); assert n == 1, n
write('index.html', s)
