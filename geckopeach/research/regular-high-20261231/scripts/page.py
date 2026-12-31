"""The page with four persons: the man with calmer breath, the present man, the woman with the slow drift, the present woman.   python3 page.py <folder: a copy of people-live-19 after engine.py>"""
import glob, sys
d = sys.argv[1]; p = d + '/index.html'; t = open(p).read()
def cut(a, b, new):
    global t; i = t.index(a); j = t.index(b, i); t = t[:i] + new + t[j:]
def sub(a, b):
    global t; assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
sub('<title>Test build: the best man and the best woman, live</title>', '<title>Test build: a small change of the breath and of the folds, live</title>')
sub('content="A test build: the best man and the best woman of Geckospeach until now. They speak any English text live in your browser."', 'content="A test build of Geckospeach: a man with calmer breath and a woman with less even folds. They speak any English text live in your browser."')
cut('  <h1>', '  <p>Your browser makes the sound now', '''  <h1>Calmer breath, and folds that are less even</h1>
  <p><strong>A test build of 31 December 2026. No person has judged these voices yet. The changes are very small.</strong></p>
  <p><strong>Why:</strong> we compared our voices with recordings of 40 men and 29 women. Over 1 kHz both voices are as regular as real readers. But two other things were at the end of the range of real readers.</p>
  <p><strong>The man:</strong> when his voice is not loud, he has more breath noise in it than nearly all real men. "Man, new" has less of it in vowels and in sounds such as M, L and R.</p>
  <p><strong>The woman:</strong> her vocal folds beat more evenly than those of nearly all real women. In "Woman, new" the time between two beats changes a little, slowly, as in the middle of real women.</p>
  <p><strong>Question 1: is "Man, new" clearer or more natural than "Man, present"? Or do you hear no difference?</strong> Use the same text for both.</p>
  <p><strong>Question 2: is "Woman, new" less like a machine than "Woman, present"? Or do you hear no difference?</strong></p>
''')
cut('      <label><input type="radio" name="person" value="manboth"', '      <p id="persons-note"', '''      <label><input type="radio" name="person" value="mancalm" checked> Man, new</label>
      <label><input type="radio" name="person" value="manboth"> Man, present</label>
      <label><input type="radio" name="person" value="womandrift"> Woman, new</label>
      <label><input type="radio" name="person" value="womanclear"> Woman, present</label>
''')
sub('    <p>The two newest voices also keep their loudness when you set a high pitch. The voices before become softer.</p>\n', '')
sub('https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-best-parts/geckopeach/research/best-parts-20261231/README.md', 'https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-regular/geckopeach/research/regular-high-20261231/README.md')
cut('    <p class="back"><a href="../people-live-17/">', '  </section>', '    <p class="back"><a href="../people-live-19/">The page before: the best man and the best woman</a></p>\n')
open(p, 'w').write(t)
for f in [p, *glob.glob(d + '/engine/*.js')]:
    s = open(f).read()
    if '20261231best1' in s: open(f, 'w').write(s.replace('20261231best1', '20261231calm1'))
