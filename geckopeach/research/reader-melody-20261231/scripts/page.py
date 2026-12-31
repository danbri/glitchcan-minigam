"""The page of page.sh: man and woman, each with the melody until now and the new one; a paragraph is the first text.   python3 page.py <copy of people-live-19 after engine.py>      The texts: ../data/page-texts.json"""
import json, os, sys
f = sys.argv[1] + '/index.html'; t = open(f).read(); X = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/../data/page-texts.json'))
def between(a, b, new):
    global t; assert t.count(a) == 1, (t.count(a), a); i = t.index(a); j = t.index(b, i); t = t[:i] + new + t[j:]
t = t.replace('?v=20261231best1', '?v=20261231tune1')
between('<meta name="description"', '\n<link rel="icon"', f'<meta name="description" content="{X["description"]}">\n<title>{X["title"]}</title>')
between('  <h1>', '  <p>Your browser makes the sound now', f'  <h1>{X["h1"]}</h1>\n' + ''.join(f'  <p>{p}</p>\n' for p in X['head']))
between('aria-describedby="error">', '</textarea>', 'aria-describedby="error">' + X['text'])
between('      <label><input type="radio" name="person" value="manboth"', '      <p id="persons-note"', ''.join(f'      <label><input type="radio" name="person" value="{v}"{" checked" if k == 0 else ""}> {n}</label>\n' for k, (v, n) in enumerate(X['persons'])))
between('        <li><button type="button">I left my keys', '      </ul>', ''.join(f'        <li><button type="button">{e}</button></li>\n' for e in X['examples']))
between('    <p>The two newest voices', '    <p class="back">', ''.join(f'    <p>{p}</p>\n' for p in X['what']))
i = t.rindex('    <p class="back"><a href="../people-live-17/">'); j = t.index('\n  </section>', i); t = t[:i] + '    <p class="back"><a href="../people-live-19/">The page before: the best man and the best woman</a></p>' + t[j:]
open(f, 'w').write(t)
