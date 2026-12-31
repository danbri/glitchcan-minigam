"""Opens the live engine for the measurements (no change of any sound): python3 engine0.py <copy of people-live-19>"""
import sys, re, os, shutil
E = sys.argv[1] + '/engine'; H = os.path.dirname(os.path.abspath(__file__)); t = open(E + '/new-voice.js').read(); V = re.search(r"geckospeach\.js\?v=(\w+)'", t)[1]
t = t.replace('\nclass Style {', '\nexport class Style {'); open(E + '/new-voice.js', 'w').write(t); m = open(H + '/../../../reader-melody.js').read(); open(E + '/reader-melody.js', 'w').write(re.sub(r'\?v=\w+', '?v=' + V, m)); print(V)
