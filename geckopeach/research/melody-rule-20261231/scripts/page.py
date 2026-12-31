"""The page of page.sh.   python3 page.py <copy of people-live-20 after engine.py>      The texts: ../data/page-texts.json"""
import json, os, sys
f = sys.argv[1] + '/index.html'; t = open(f).read(); X = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/../data/page-texts.json'))
def between(a, b, new):
    global t; assert t.count(a) == 1, (t.count(a), a); i = t.index(a); j = t.index(b, i); t = t[:i] + new + t[j:]
assert '?v=20261231tune1' in t; t = t.replace('?v=20261231tune1', '?v=20261231even1')
between('<meta name="description"', '\n<link rel="icon"', f'<meta name="description" content="{X["description"]}">\n<title>{X["title"]}</title>')
between('  <h1>', '  <p>Your browser makes the sound now', f'  <h1>{X["h1"]}</h1>\n' + ''.join(f'  <p>{p}</p>\n' for p in X['head']))
between('aria-describedby="error">', '</textarea>', 'aria-describedby="error">' + X['examples'][0])
between('      <label><input type="radio" name="person" value="mantune"', '      <p id="persons-note"', ''.join(f'      <label><input type="radio" name="person" value="{v}"{" checked" if k == 0 else ""}> {n}</label>\n' for k, (v, n) in enumerate(X['persons'])))
between('        <li><button type="button">The village shop', '      </ul>', ''.join(f'        <li><button type="button">{e}</button></li>\n' for e in X['examples']))
between('    <p>The new melody learned from LibriTTS', '\n    <p>All four voices', f'    <p>{X["what"]}</p>')
between('    <p><a href="https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-melody', '\n  </section>', f'    <p><a href="{X["record"]}">The record of this work</a></p>\n    <p class="back"><a href="../people-live-20/">The page before: a trial of a new melody</a></p>')
open(f, 'w').write(t)
