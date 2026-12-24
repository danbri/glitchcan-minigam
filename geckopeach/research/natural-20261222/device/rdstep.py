"""README.md section 4b: Rd (form of the pulse) at the pulses of voiced sound: level, change from one pulse to the next, and how the phase step of harmonic 2 follows it.  python3 rdstep.py <rec folder> <name>=<net.pkl> ..."""
import sys; A = sys.argv; REC = A[1]; NETS = [q.split('=') for q in A[2:]]; sys.argv = ['harm.py', REC + '/man']; import io, contextlib
with contextlib.redirect_stdout(io.StringIO()): from harm import *
from net3 import netz; import jax, jax.numpy as jnp
for n, p in NETS:
    w = jax.tree.map(jnp.asarray, pickle.load(open(p, 'rb'))['SH']['net']); S, L, C, V, G = [], [], [], [], []
    for i, (o, _) in man.items():
        d = D[i]; nf = w['a'].shape[0] - 80; r = np.asarray(netz(w, d['idx'][None], d['flt'][None, :, :nf - 22 * (nf > 40)], d['pr'][None])[0]); u = np.interp(d['gci'] * 100, np.arange(len(r)), r[:, 20]); Rd = .3 + 2.4 / (1 + np.exp(-u)); y, _ = an(np.pad(sf.read(f'{REC}/{n}/{i}.wav')[0].astype(float), (0, 800))[:len(d['x'])], d); k = y[:, 0].real.astype(int); c = np.flatnonzero(np.diff(k) == 1); ph = np.angle(low(y)[c + 1, 1] / low(y)[c, 1]) * 57.3; dr = Rd[k[c + 1]] - Rd[k[c]]; S.append(np.abs(dr).mean()); L.append(np.std(Rd[k])); C.append(np.corrcoef(ph, dr)[0, 1]); V.append(np.abs(ph).mean()); G.append(np.abs(ph - np.polyval(np.polyfit(dr, ph, 1), dr)).mean())
    f = lambda v, q='%.3f': (q + ' +- ' + q) % (np.mean(v), np.std(v, ddof=1) / len(v) ** .5); print(f'{n}: step of Rd per period {f(S)}, SD in a sentence {f(L)} | step of phase H2 {f(V, "%.1f")} deg, correlation with the step of Rd {f(C, "%.2f")}, step without that part {f(G, "%.1f")} deg')
