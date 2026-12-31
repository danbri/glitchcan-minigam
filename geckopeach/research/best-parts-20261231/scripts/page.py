"""The page of page.sh: four persons.   python3 page.py <folder made from people-live-17>      The texts with results: ../data/page-texts.json"""
import json, os, sys
f = sys.argv[1] + '/index.html'; t = open(f).read(); X = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/../data/page-texts.json'))
def sub(a, b):
    global t; assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
def between(a, b, new):
    global t; i = t.index(a); j = t.index(b, i); t = t[:i] + new + t[j:]
sub('20261231both1', '20261231best1')
between('<meta name="description"', '\n<link rel="icon"', '<meta name="description" content="A test build: the best man and the best woman of Geckospeach until now. They speak any English text live in your browser.">\n<title>Test build: the best man and the best woman, live</title>')
between('  <h1>', '  <p>Your browser makes the sound now', '  <h1>The best man and the best woman until now</h1>\n' + ''.join(f'  <p>{p}</p>\n' for p in X['head']))
between('      <label><input type="radio" name="person" value="womanboth"', '      <p id="persons-note"', ''.join(f'      <label><input type="radio" name="person" value="{v}"{" checked" if k == 0 else ""}> {n}</label>\n' for k, (v, n) in enumerate(X['persons'])))
between('    <p><strong>Woman, before, with repairs made by hand</strong>', '    <p>The networks learned from', ''.join(f'    <p>{p}</p>\n' for p in X['what']))
between('    <p><a href="https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-text-side', '    <p class="back">', '    <p><a href="https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-best-parts/geckopeach/research/best-parts-20261231/README.md">The record of this work</a></p>\n')
i = t.rindex('    <p class="back">'); j = t.index('\n  </section>', i)
t = t[:i] + '    <p class="back"><a href="../people-live-17/">The page before: the woman</a></p>\n    <p class="back"><a href="../people-live-18/">The page before: the man</a></p>' + t[j:]
sub("chosen('person') === 'woman9' ? 'breath' : 'none'", "'none'")
open(f, 'w').write(t)
