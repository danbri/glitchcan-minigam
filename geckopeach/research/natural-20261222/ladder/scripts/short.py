"""The short table of the README from table.json: python3 -I short.py <table.json>"""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from table import LAB
f = lambda x: '%.3g' % x; q = lambda b: 'in' if abs(b) < .05 else '%+.1f' % b
print('| measure | men, range | live voice +- SE | live | our mouth + source, his timing | only our source | only our mouth | only our timing and pitch |'); print('|' + '---|' * 8)
n = 0
for r in json.load(open(sys.argv[1])):
    b = r['bey']; M = list(r['M'].values())
    if abs(b['live']) < .75: n += 1; continue
    print(f"| {LAB[r['k']]} | {f(min(M))} to {f(max(M))} | {f(r['v']['live'])} +- {f(r['se'])} | {q(b['live'])} | {q(b['eng'])} | {q(b['src'])} | {q(b['env'])} | {q(b['pros'])} |")
print(n, 'other measures are in the range of the men or less than 0.75 SD outside')
