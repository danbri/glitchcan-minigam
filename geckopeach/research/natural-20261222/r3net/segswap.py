"""Which places cost most? The sound itself is exchanged in one class of phones (joins of 4 ms).   python3 segswap.py <folder of our V, recorded times>   ear x 100, paired; last column: share of the time"""
from irrswap import *
from scipy.ndimage import gaussian_filter1d as gf
C = dict(vowels='AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW', nasals='M N NG', LRWY='L R W Y', PTK='P T K', BDG='B D G DX', CHJH='CH JH', FTHSSH='F TH S SH', VDHZZH='V DH Z ZH', HH='HH', silence='_')
if __name__ == '__main__':
    O.clear(); TM = {}
    for f in sorted(glob.glob(sys.argv[1] + '/*.wav'))[:12]:
        i = os.path.basename(f)[:-4]; d = D[i]; x = d['x'].astype(float); y = sf.read(f)[0]; n = min(len(x), len(y)); x, y = x[:n], y[:n]; a = np.convolve(x ** 2, np.ones(400), 'same'); m = a > a.max() * .003; y = y * np.sqrt((x[m] ** 2).sum() / (y[m] ** 2).sum()); T0 = np.array([q[1][0] for q in d['al']]); c = np.array([q[0] for q in d['al']])[np.clip(np.searchsorted(T0, np.arange(n) / 16000, side='right') - 1, 0, None)]
        g, v = d['gci'], d['vo'] > 0; vo = np.zeros(n, bool)
        for k in range(len(g) - 1):
            if v[k] and v[k + 1]: vo[int(g[k] * 16000):int(g[k + 1] * 16000) + 1] = 1
        M = {k: np.isin(c, q.split()) for k, q in C.items()}; M['all with no voice'] = ~vo; M['all with voice'] = vo; M['20 ms round start and end of voice'] = gf(np.abs(np.diff(vo.astype(float), prepend=vo[0])), 1, mode='constant') > 0; e = np.flatnonzero(np.diff(vo.astype(int))); M['20 ms round start and end of voice'] = np.min(np.abs(np.arange(n)[:, None] - e[None]), 1) < 160
        Z = {'recording': x, 'ours': y}
        for k, q in M.items(): w = gf(q.astype(float), 16); Z['recording, OUR ' + k] = x * (1 - w) + y * w; Z['ours, RECORDED ' + k] = y * (1 - w) + x * w; TM.setdefault(k, []).append(q.mean())
        for k, z in Z.items(): O.setdefault(k, []).append(sc(z))
    show(); print('share of the time, %:', ', '.join('%s %.0f' % (k, 100 * np.mean(v)) for k, v in TM.items()))
