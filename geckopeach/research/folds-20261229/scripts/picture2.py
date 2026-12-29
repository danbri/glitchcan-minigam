"""Before and after, man 3 from text at the values of the page: one vowel pulse, the levels of its harmonics, and the size of the sound over the period.   python3 picture2.py <folder with today, N, F> <text.json> <text2.json> <text3.json> <out.png>"""
from measure import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
root, *tj, out = sys.argv[1:]; D = data(); E = {k: v for t in tj for k, v in json.load(open(t)).items()}; NM = dict(person='the man, 80-100 Hz', today='man 3 today', N='curves of the natural period', F='the same + legal LF closure + breath in time (form F)'); COL = dict(person='#222222', today='#d1495b', N='#e0a030', F='#2a78d6'); Y = {}
def go(items):
    r = []
    for x, g, P, L in items: r += [v['y'] / np.linalg.norm(v['y']) for v in one(x, g, P, L).values() if v['p'] in VOWEL and 80 < 1 / v['T'] < 100]
    return np.array(r)
Y['person'] = go((sosfiltfilt(HP, D[i]['x'].astype(float)), D[i]['gci'], good(D[i]), 0) for i in list(D)[::3] if np.percentile(1 / np.diff(D[i]['gci']), 20) < 104)
for n in ('today', 'N', 'F'):
    def it():
        for i in [f't{k}' for k in range(1, 9)] + [f'k{k}' for k in range(1, 7)]:
            q = json.load(open(f'{root}/{n}/{i}.json')); g = np.array(q['gci']); yield wav(f'{root}/{n}/{i}.wav'), g, good(dict(gci=g, vo=(np.array(q['logA']) > -4).astype(float), al=[[p, [a, b]] for p, a, b in q['phones']])), LAG
    Y[n] = go(it())
plt.rcParams.update({'font.size': 9, 'axes.spines.top': False, 'axes.spines.right': False}); fig, ax = plt.subplots(2, 3, figsize=(15, 8)); u = np.arange(128) / 128 - .35; res = {}
for n, y in Y.items():
    m = np.median(y, 0); f = np.cumsum(m - m.mean()); f -= f.min(); ax[0, 0].plot(u, m / np.linalg.norm(m), color=COL[n], label=f'{NM[n]} (n = {len(y)})'); ax[0, 1].plot(u, f / f.max(), color=COL[n]); H = 10 * np.log10(np.median(np.abs(np.fft.rfft(y)[:, 1:25]) ** 2, 0)); H -= 10 * np.log10(np.sum(10 ** (H[1:8] / 10))); ax[0, 2].plot(np.arange(1, 25), H, 'o-', ms=3, color=COL[n]); res[n] = H[:4].round(1).tolist()
ax[0, 0].set_title('derivative of the flow, vowels of 80 to 100 Hz'); ax[0, 1].set_title('flow'); ax[0, 2].set_title('level of the harmonics of the pulse, dB'); ax[0, 2].set_xlabel('number of the harmonic')
for c, (w, b, t) in enumerate((('cells regular dB', 3, 'regular part, 2.5-4.5 kHz'), ('cells irregular dB', 3, 'breath (irregular part), 2.5-4.5 kHz'), ('cells irregular dB', 4, 'breath (irregular part), 4.5-7.5 kHz'))):
    for n in Y: ax[1, c].plot((np.arange(10) + .5) / 10, E[n][w][b], 'o-', ms=3, color=COL[n])
    ax[1, c].set_title(t + ', dB'); ax[1, c].set_xlabel('place in the period (0 = closure of the folds)')
for a in ax[0, :2]: a.axvline(0, color='#bbb', lw=.7); a.set_xlabel('place in the period (0 = closure of the folds)')
fig.legend(*ax[0, 0].get_legend_handles_labels(), loc='upper center', ncol=4, frameon=False); plt.tight_layout(rect=(0, 0, 1, .95)); plt.savefig(out, dpi=80); print(res)
