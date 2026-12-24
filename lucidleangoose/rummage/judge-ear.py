"""The learned ears against the plain clock, only on the kinds of music that were left out of the lessons (the lines "LEFT OUT" of beat3 test), weighted by tracks, and the 80 patterns. judge-ear.py <folder with seed-*/part-* or part-*>"""
import glob, re, sys
from pathlib import Path
parts = sorted(set(glob.glob(sys.argv[1] + '/part-*') + glob.glob(sys.argv[1] + '/seed-*/part-*')), key=lambda p: p[-1])
def read(p):
    out, room = {}, None
    for l in open(p):
        m = re.match(r'(band|songs|grooves), (no room|rooms by chance|hard room)', l)
        if m: room = m.groups()
        if room and (l.startswith('  LEFT OUT') or (m and room[0] == 'grooves')):
            q = lambda x: float(re.search(x, l)[1]); out[room] = [q(r'right +(\d+)'), q(r'beside the beat +(\d+)'), q(r'wrong tempo +(\d+)'), q(r'unsure +(\d+)'), q(r'within 8 s +(\d+)'), 100 * q(r'never (\d+) of') / q(r'never \d+ of (\d+)'), q(r'never \d+ of (\d+)')]
    return out
tests = {n: [read(p + '/' + n + '.txt') for p in parts] for n in ('test-plain', 'test')}
print(f'{"left-out kinds, plain clock / learned ears":44} right      beside     wrong      unsure     in 8 s     never')
for what in ('songs', 'band', 'grooves'):
    for room in ('no room', 'rooms by chance', 'hard room'):
        rows = {n: [t[(what, room)] for t in v if (what, room) in t] for n, v in tests.items()}
        if not rows['test']: continue
        def mean(n, i): return sum(r[i] * r[6] for r in rows[n]) / sum(r[6] for r in rows[n])
        print(f'{what + ", " + room:44} ' + ' '.join(f'{mean("test-plain", i):3.0f} / {mean("test", i):3.0f} ' for i in range(6)))
        if what == 'songs': print(f'{"   beside the beat in each part":44} ' + '   '.join(f'{a[1]:.0f} / {b[1]:.0f}' for a, b in zip(rows['test-plain'], rows['test'])))
for p in parts:
    for n in ('eighty-plain', 'eighty'):
        print(Path(p).name, f'{n:13}', ' | '.join('in 8 s {}, never {}'.format(*re.search(r'mean tempo of 2 s: within 8 s (\d+), never (\d+)', l).groups()) for l in open(f'{p}/{n}.txt')))
