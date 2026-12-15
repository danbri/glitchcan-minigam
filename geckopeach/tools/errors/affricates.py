# Affricates (or PH=T,S,... other phones) measured the same way on recordings and renders.
#   PH=CH,JH python3 -I geckopeach/tools/errors/affricates.py <dir> [<dir2> ...]
# <dir>: tools/ceiling-ref.py (recordings, PocketSphinx phone times) or tools/obstruents.mjs (renders, planner
# times). Per token: frication = frames of the 2-8 kHz band within 10 dB of its peak (ms), its level re the
# neighbouring vowel, peak level, centroid, rise (release to peak), closure. Skill: "Affricates".
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
FS = 16000
V = {'AA','AE','AH','AO','AW','AY','EH','ER','EY','IH','IY','OW','OY','UH','UW','AX'}
HP = butter(4, 2000, 'highpass', fs=FS, output='sos')
TARGET = set((os.environ.get('PH') or 'CH,JH').split(','))

def load(p):
    x, fs = sf.read(p, dtype='float64')
    if x.ndim > 1: x = x.mean(1)
    if fs != FS: x = resample_poly(x, FS, fs)
    return x

def env(x, hop=16, win=80):
    n = (len(x) - win) // hop
    return np.array([10*np.log10(np.mean(x[i*hop:i*hop+win]**2) + 1e-12) for i in range(max(n, 0))])

def cog(s):
    P = np.abs(np.fft.rfft(s*np.hanning(len(s))))**2; f = np.fft.rfftfreq(len(s), 1/FS)
    m = (f > 500); return float((P[m]*f[m]).sum()/P[m].sum())

def measure(d):
    out = []
    for e in json.load(open(os.path.join(d, 'ref.json'))):
        x = load(os.path.join(d, e['wav'])); h = sosfilt(HP, x)
        E, Eh = env(x), env(h)
        ph = e['phones']
        for i, p in enumerate(ph):
            if p['p'] not in TARGET: continue
            nxt = ph[i+1] if i+1 < len(ph) else None
            prv = ph[i-1] if i else None
            pos = 'onset' if (nxt and nxt['p'] in V and nxt.get('word') == p.get('word')) else 'coda'
            vw = nxt if (nxt and nxt['p'] in V) else prv if (prv and prv['p'] in V) else None
            if vw is None: continue
            a, b = vw['t0'] + 0.2*(vw['t1']-vw['t0']), vw['t1'] - 0.2*(vw['t1']-vw['t0'])
            vp = 10*np.log10(np.mean(x[int(a*FS):int(b*FS)]**2) + 1e-12)
            t0, t1 = p['t0'], p['t1']
            i0, i1 = int(t0*1000), int(min(t1 + 0.06, len(x)/FS)*1000)
            seg = Eh[i0:i1]
            if len(seg) < 10: continue
            pk = int(np.argmax(seg)); pkdb = seg[pk]
            # release: first frame before the peak where the band level is 15 dB under the peak, going back
            j = pk
            while j > 0 and seg[j] > pkdb - 15: j -= 1
            rel = i0 + j
            k = pk
            while k < len(seg)-1 and seg[k] > pkdb - 10: k += 1
            j10 = pk
            while j10 > 0 and seg[j10] > pkdb - 10: j10 -= 1
            fd = (k - j10)  # ms within 10 dB of the peak
            s = x[(i0 + j10)*16:(i0 + k)*16]
            lvl = 10*np.log10(np.mean(s**2) + 1e-12) - vp if len(s) > 32 else np.nan
            # closure: frames from t0 to release whose full-band level is 25 dB under the vowel
            clos = int(np.sum(E[int(t0*1000):rel] < vp - 25))
            out.append(dict(p=p['p'], pos=pos, fd=fd, lvl=float(lvl), cog=cog(s) if len(s) > 64 else np.nan,
                            rise=pk - j, clos=clos, segms=round((t1-t0)*1000), pkre=float(pkdb - vp)))
    return out

for d in sys.argv[1:]:
    r = measure(d)
    print(d, len(r))
    print('  ph pos   n  fric_ms(10dB)  level_dB  peak_dB  cog_Hz  rise_ms  closure_ms  seg_ms')
    for ph in sorted(TARGET):
        for pos in ('onset', 'coda'):
            t = [z for z in r if z['p'] == ph and z['pos'] == pos]
            if not t: continue
            m = lambda k: np.nanmedian([z[k] for z in t])
            print(f"  {ph:3s} {pos:5s} {len(t):3d} {m('fd'):8.0f} {m('lvl'):10.1f} {m('pkre'):8.1f} {m('cog'):8.0f} {m('rise'):7.0f} {m('clos'):9.0f} {m('segms'):7.0f}")
