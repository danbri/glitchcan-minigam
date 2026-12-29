"""Pitch of each syllable and word from the SOUND (Praat, the settings of ../../g4women/data4.py), the same for our voice, for Kokoro and for the recordings."""
import sys, os; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../pros']
import numpy as np, soundfile as sf, parselmouth
from pdata import rime, anchors
def pitch(p, lo=50, hi=260):
    x, fs = sf.read(p); f = parselmouth.Sound(x, fs).to_pitch_ac(time_step=.005, pitch_floor=lo, pitch_ceiling=hi); t = f.xs(); g = f.selected_array['frequency']; g = np.where(g > 0, 12 * np.log2(np.maximum(g, 1) / 100), np.nan); v = np.isfinite(g)
    with np.errstate(all='ignore'): m = np.array([np.nanmedian(g[max(0, k - 40):k + 40]) if v[max(0, k - 40):k + 40].any() else np.nan for k in range(len(g))])
    g[np.abs(g - m) > 9] = np.nan; return t, g
def syllables(syl, ph, t, tt, g):
    """four values for each syllable, nan where no voice is measured within 20 ms"""
    v = np.isfinite(g); Y = []
    for s in syl: z = anchors(*rime(s, ph, t)); y = np.interp(z, tt[v], g[v]); Y.append([a if np.abs(tt[v] - u).min() < .02 else np.nan for a, u in zip(y, z)])
    return np.array(Y)
def look(syl, ph, t, Y, slow=1.):
    """word measures of one sentence. t: phone times [n, 2]; slow: factor for the time (1.3 = as if spoken at rate 1)"""
    t = np.asarray(t, float) * slow; w = np.array([s['w'] for s in syl]); n = w.max() + 1; c = np.array([(t[s['ph'][0], 0] + t[s['ph'][-1], 1]) / 2 for s in syl]); m = np.array([np.nan if np.isnan(y).all() else np.nanmean(y) for y in Y]); g = np.isfinite(m)
    if g.sum() < 4: return None
    m = np.interp(c, c[g], m[g]); b = np.polyfit(c, m, 1); r = m - np.polyval(b, c); hi = np.array([m[w == k].max() for k in range(n)]); over = np.array([r[w == k].max() for k in range(n)]); near = np.array([hi[k] - np.mean([hi[j] for j in (k - 1, k + 1) if 0 <= j < n]) for k in range(n)]) if n > 1 else np.zeros(1)
    func = np.array([max(s['acc'] for s in syl if s['w'] == k) == 0 for k in range(n)]); con = np.where(~func)[0]; con = con if len(con) > 1 else np.arange(n); z = Y[-1][np.isfinite(Y[-1])]; a = np.array([s['acc'] for s in syl], bool); a[-2:] = False
    return dict(line=over, near=near, con=con, func=func, mean=m.mean(), body=m[:-2].mean(), end=np.nanmean(Y[-1]) - m.mean() if len(z) > 2 else np.nan, move=z[-1] - z[0] if len(z) > 2 else np.nan, slope=np.polyfit(c[a], m[a], 1)[0] if a.sum() > 2 else np.nan, sd=m.std(), step=np.sort(over[con])[-1] - np.sort(over[con])[:-1].mean())
def top(q, key, con): return con[np.argmax(q[key][con])]
