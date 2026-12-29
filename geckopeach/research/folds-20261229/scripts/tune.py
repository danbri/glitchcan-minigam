"""Compare settings of folds.mjs with the recording at the same times.   python3 tune.py <v|t|all> 'name: key=value ...' ...
Distance in dB of the size inside the period (cells, bands over 1 kHz: 3 x 10, regular and irregular), and the change from pulse to pulse."""
import subprocess, sys
from measure import *
R0 = os.path.dirname(os.path.abspath(__file__)) + '/../../../'; S = dict(v=IDS[:4], t=IDS[4:], all=IDS)[sys.argv[1]]; D = data()
def get(nm, S):
    R, C = [], []
    for i in S:
        d = D[i]; P = good(d); x = sosfiltfilt(HP, d['x'].astype(float)) if nm == 'rec' else wav(f'{W}{nm}/{i}.wav'); g = d['gci'].copy()
        if nm != 'rec': g2 = np.array(json.load(open(f'{W}{nm}/{i}.json'))['gci']); g[len(g) - len(g2):] = g2
        L = 0 if nm == 'rec' else LAG; r = one(x, g, P, L); m = np.mean([v['y'] / np.linalg.norm(v['y']) for v in r.values()], 0); T = np.median([v['T'] for v in r.values()]); L += (np.argmin(m) / 128 - .35) * T * FS; r = one(x, g, P, L); R.append(r); cells.B = [sosfiltfilt(s, x) for s in SOS]; c = cells(x, g, P, L); C.append(c) if len(c) else None
    return table(R), celltab(C)
if __name__ == '__main__':
    T, c = get('rec', S); K = ['shape_middle', 'dL_middle', 'dNAQ_middle', 'dH_middle'] + [f'shape sound {a}-{b}' for a, b in BA]; print('%-34s' % 'rec', ' ' * 34, ' '.join('%6.2f' % T[k] for k in K))
    for a in sys.argv[2:]:
        nm, _, o = a.partition(':'); nm = nm.strip(); src = W + 'rec.json'
        if o.strip(): subprocess.run(['nice', 'node', os.path.dirname(os.path.abspath(__file__)) + '/folds.mjs', 'rec', R0 + 'data/net-man3.bin', src, ','.join(S), W + nm, 'quiet=1', *o.split()], check=True)
        t, q = get(nm, S); e = np.abs(q - c); b = q - c; print('%-34s reg %.1f %.1f %.1f irr %.1f %.1f %.1f | %s | closure reg %+.1f %+.1f irr %+.1f %+.1f' % (nm + o[:28], *e[0, 2:].mean(1), *e[1, 2:].mean(1), ' '.join('%6.2f' % t[k] for k in K), b[0, 3, 0], b[0, 4, 0], b[1, 3, 0], b[1, 4, 0]), flush=True)
