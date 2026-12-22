"""Token table of acoustic measures of one voice (recordings or renders; the same code for both).
  python3 -I measure.py <dir> <out.json.gz> [planned]        <dir>/ref.json + 16 kHz WAV, made by prep.py align
"planned": use the planner's phone times (pt0, pt1) of a render, not the aligner's. The output has one row for each vowel, stop, CV and VC
transition, nasal, fricative, consonant duration and sentence; no audio. table.py makes medians, slopes and errors from it."""
import os
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import gzip, importlib.util, json, os, sys
import numpy as np
import parselmouth
import pyworld
import soundfile as sf
from parselmouth.praat import call
from scipy.signal import butter, sosfiltfilt
HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('ob', HERE + '/../../../tools/obstruents.py'); ob = importlib.util.module_from_spec(sp); sp.loader.exec_module(ob)
FS = 16000
LAG = np.arange(int(.0025 * FS), int(.016 * FS))


def voiced_frames(x, t_from, t_to, vowel_db):
    """ob.voiced_frames with the lag loop as one correlation (the same result, about 20 times faster)."""
    a0 = max(0, int(t_from * FS) - 1600); z = x[a0:int(t_to * FS) + 400]  # the filters are causal and short: 0.1 s of run-in is sufficient
    y, yl = ob.sosfilt(ob.LP, z), ob.sosfilt(ob.LOW, z); out = []; n = int(.02 * FS)
    for t in np.arange(t_from, t_to, .0025):
        a = int(t * FS) - a0; s = y[a:a + n]
        if len(s) < n: out.append((t, False)); continue
        s = s - s.mean(); e = np.sum(s * s); q = np.sum(z[a:a + n] ** 2)
        if e < 1e-12 or 10 * np.log10(q / n + 1e-14) < vowel_db - 25 or np.sum(yl[a:a + n] ** 2) < .1 * q: out.append((t, False)); continue
        c = np.correlate(s, s, 'full')[n - 1:][LAG]; E = np.concatenate([[0], np.cumsum(s * s)])
        out.append((t, bool((c / np.sqrt(E[n - LAG] * (E[n] - E[LAG]) + 1e-20)).max() > .6)))
    return out


V12 = 'IY IH EY EH AE AH ER AA AO OW UH UW'.split()
VOW = set(V12) | {'AW', 'AY', 'OY', 'AX'}
SON = VOW | set('L R W Y M N NG'.split())
STOP = set('P T K B D G'.split()); NAS = {'M', 'N', 'NG'}
ORAL = set('B D G V Z DH'.split())
TT = np.array([4, 8, 12, 16, 20, 25, 30, 40, 50, 60]) / 1000
BANDS = [(1000 + 500 * k, 1500 + 500 * k) for k in range(10)]
NB = [(100, 400), (400, 700), (700, 1000), (1000, 1300), (1300, 1700), (1700, 2200), (2200, 3000), (3000, 4000)]
db = lambda v: 10 * np.log10(v + 1e-14)
r1 = lambda v, n=2: None if v is None or not np.isfinite(v) else round(float(v), n)


def frames(x, a, b, n=400, hop=80):
    a, b = int(a * FS), int(b * FS)
    if b - a < n: c = (a + b) // 2; a, b = c - n // 2, c - n // 2 + n
    w = np.hanning(n); P = [np.abs(np.fft.rfft(x[i:i + n] * w, 1024)) ** 2 for i in range(max(0, a), min(b, len(x)) - n + 1, hop)]
    return np.mean(P, 0) if P else None


F = np.fft.rfftfreq(1024, 1 / FS)
bp = lambda P, lo, hi, f=F: P[(f >= lo) & (f < hi)].sum()


def corr(f, Fi, Bi):
    """Gain (dB, 1 at 0 Hz) of one formant at f: Iseli and Alwan (2004)."""
    r = np.exp(-np.pi * Bi / FS); wi = 2 * np.pi * Fi / FS; w = 2 * np.pi * f / FS; n = (1 - 2 * r * np.cos(wi) + r * r) ** 2
    return 10 * np.log10(n / ((1 - 2 * r * np.cos(w + wi) + r * r) * (1 - 2 * r * np.cos(w - wi) + r * r)))


bw = lambda f: 50 * (1 + f * f / 6e6)


def smooth_env(L, w):
    h = np.hanning(w); return np.apply_along_axis(lambda v: np.convolve(np.pad(v, w // 2, mode='edge'), h / h.sum(), 'valid'), 1, L)


def run(d, planned=False):
    rows = []; ref = json.load(open(d + '/ref.json'))
    if planned:
        for r in ref:
            for p in r['phones']: p['t0'], p['t1'] = p['pt0'], p['pt1']
    for si, r in enumerate(ref):
        x, fs = sf.read(f"{d}/{r['wav']}", dtype='float64'); assert fs == FS
        s = parselmouth.Sound(x, FS); ph = r['phones']; add = lambda k, **v: rows.append(dict(s=r['id'], k=k, **v))
        FM = {c: s.to_formant_burg(0.004, 5, c, 0.025, 50) for c in (4700, 5000, 5300)}; fcv = s.to_formant_burg(0.002, 5, 5000, 0.015, 50)
        pit = s.to_pitch_cc(0.005, 60, 15, False, 0.03, 0.45, 0.01, 0.35, 0.14, 300)
        har = s.to_harmonicity_cc(0.01, 60, 0.1, 1.0)
        hb = parselmouth.Sound(sosfiltfilt(butter(4, [2000, 5000], 'bandpass', fs=FS, output='sos'), x), FS).to_harmonicity_cc(0.01, 60, 0.1, 1.0)
        b14 = sosfiltfilt(butter(4, [1000, 4000], 'bandpass', fs=FS, output='sos'), x); blo = sosfiltfilt(butter(4, [60, 400], 'bandpass', fs=FS, output='sos'), x)
        ev = lambda y, w: db(np.convolve(y ** 2, np.ones(w) / w, 'same')); e14, elo, eall = ev(b14, 64), ev(blo, 320), ev(sosfiltfilt(butter(4, 5000, fs=FS, output='sos'), x), 64)
        at = lambda e, t: float(e[min(len(e) - 1, max(0, int(t * FS)))])
        f0w, tw = pyworld.harvest(x, FS, 60, 300, 5.0); env = pyworld.cheaptrick(x, pyworld.stonemask(x, f0w, tw, FS), tw, FS); L = 10 * np.log10(env + 1e-16)
        q = np.arange(L.shape[1]) * FS / 2 / (L.shape[1] - 1); D = L - smooth_env(L, 81)
        gap = lambda i: i + 1 >= len(ph) or ph[i + 1]['t0'] - ph[i]['t1'] >= .1
        # word is the last of its phrase?
        lastw = set(); [lastw.add(p['wi']) for i, p in enumerate(ph) if gap(i)]
        vl = []
        for i, p in enumerate(ph):
            t0, t1 = p['t0'], p['t1']; du = t1 - t0; m = (t0 + t1) / 2; pv = ph[i - 1]['p'] if i and not gap(i - 1) else None; nx = ph[i + 1]['p'] if not gap(i) else None
            add('dur', p=p['p'], st=p['s'], f=p['f'], dur=r1(du, 4), last=p['wi'] in lastw, pv=pv, nx=nx, j=p['j'], nj=p['nj'])
            if p['p'] in VOW:
                P = frames(x, t0 + .2 * du, t1 - .2 * du)
                if P is None: continue
                lev = db(np.mean(x[int((t0 + .2 * du) * FS):int((t1 - .2 * du) * FS) + 1] ** 2)); vl.append((m, lev, p['s'] or 0))
                v = dict(p=p['p'], st=p['s'], f=p['f'], dur=r1(du, 4), pv=pv, nx=nx, lev=r1(lev), pt=r1(db(P.sum())), b=[r1(db(bp(P, *b)) - db(bp(P, 50, 1000))) for b in BANDS])
                for c, fm in FM.items(): v[f'F{c}'] = [r1(np.nanmedian([fm.get_value_at_time(k, m + g) for g in (-.008, -.004, 0, .004, .008)]), 0) if du > .03 else None for k in (1, 2, 3, 4)]
                v['B'] = [r1(np.nanmedian([FM[5000].get_bandwidth_at_time(k, m + g) for g in (-.008, -.004, 0, .004, .008)]), 0) for k in (1, 2, 3)]
                ts = np.arange(t0 + .2 * du, t1 - .2 * du + 1e-6, .005)
                v['hnr'] = r1(np.median([har.get_value(t) or -200 for t in ts])); v['hnrhf'] = r1(np.median([hb.get_value(t) or -200 for t in ts]))
                f0 = np.nanmedian([pit.get_value_at_time(t) or np.nan for t in ts]) if len(ts) else np.nan; v['f0'] = r1(f0)
                kk = np.flatnonzero((tw >= t0 + .2 * du) & (tw <= t1 - .2 * du))
                if len(kk): v['con'] = [r1(np.sqrt((D[kk][:, (q >= a) & (q < b)] ** 2).mean())) for a, b in ((0, 500), (500, 1000), (1000, 2500))]
                ff = v['F5000']; c = int(m * FS); n = 640
                if f0 == f0 and None not in ff[:3] and c - n // 2 >= 0 and c + n // 2 <= len(x):
                    S = 20 * np.log10(np.abs(np.fft.rfft(x[c - n // 2:c + n // 2] * np.hanning(n), 8192)) + 1e-9); fr = np.arange(len(S)) * FS / 8192
                    pk = lambda fc, w: S[(fr > fc - w) & (fr < fc + w)].max()
                    h1, h2, a1, a3 = pk(f0, .15 * f0), pk(2 * f0, .15 * f0), pk(ff[0], max(60, .55 * f0)), pk(ff[2], 150)
                    C = lambda f, k: sum(corr(f, ff[j], bw(ff[j])) for j in range(k))
                    v.update(h12=r1(h1 - h2), h1a3=r1(h1 - a3), h12c=r1(h1 - C(f0, 2) - h2 + C(2 * f0, 2)), h1a3c=r1(h1 - C(f0, 3) - a3 + C(ff[2], 3)), h1a1=r1(h1 - a1))
                    ce = np.fft.irfft(S)[:FS // 60 + 1]; qi = np.arange(len(ce)); lo = FS // 300; g = np.polyfit(qi[lo:], ce[lo:], 1)
                    j = lo + int(np.argmax(ce[lo:])); v['cpp'] = r1(ce[j] - np.polyval(g, j), 3)
                if du >= .11:
                    t = np.arange(t0 + .015, t1 - .015, .004)
                    for nm, k in (('v1', 1), ('v2', 2)):
                        y = np.log(np.array([FM[5000].get_value_at_time(k, u) for u in t])); y = np.array([np.nanmedian(y[max(0, a - 2):a + 3]) for a in range(len(y))])
                        sl = [np.polyfit(t[a:a + 6], y[a:a + 6], 1)[0] for a in range(len(y) - 5)] if np.isfinite(y).all() else []
                        v[nm] = r1(np.percentile(np.abs(sl), 80), 2) if len(sl) > 4 else None  # percent for each 10 ms = this value
                # nasality: peak near F1 and near 250 Hz and 950 Hz (A1, P0, P1) at 15, 35, 55 ms from each edge
                if p['p'] in ('AA', 'AE', 'AH', 'AX', 'EH', 'AO', 'OW', 'ER', 'IH', 'EY') and du >= .06 and (ff[0] or 0) > 200:
                    for side, nb, sg, e0 in (('N>V', pv, 1, t0), ('V>N', nx, -1, t1)):
                        if nb in NAS or nb in ORAL:
                            o = []
                            for g in (.015, .035, .055):
                                if g > du * .8: o.append(None); continue
                                c = int((e0 + sg * g) * FS); w = x[max(0, c - 200):c + 200]
                                if len(w) < 400: o.append(None); continue
                                Q = db(np.abs(np.fft.rfft(w * np.hanning(400), 4096)) ** 2); fq = np.fft.rfftfreq(4096, 1 / FS)
                                A1 = Q[(fq > max(300, ff[0] - 150)) & (fq < ff[0] + 150)].max(); o.append([r1(A1 - Q[(fq > 180) & (fq < 330)].max()), r1(A1 - Q[(fq > 850) & (fq < 1150)].max())])
                            add('nas', side=side, nas=nb in NAS, p=p['p'], o=o)
                add('V', **v)
            if p['p'] in NAS and du >= .04:
                P = frames(x, m - .016, m + .016); add('N', p=p['p'], P=[r1(db(bp(P, *b))) for b in NB], tot=r1(db(P.sum())), dur=r1(du, 4))
            # CV: release in the signal, F2 after it (as research/physics-20261221/cvaudio.py)
            if p['p'] in V12 and pv in STOP | {'M', 'N'} and du >= .07:
                lo = t0 - (.09 if pv in 'PTK' else .045); ts = np.arange(max(.004, lo), t0 + .045, .001)
                rise = [at(e14, t + .003) - at(e14, t - .003) for t in ts]; rel = float(ts[int(np.argmax(rise))]); fv = lambda j, t: fcv.get_value_at_time(j, t)
                fm_ = [np.nanmedian([fv(j, m + g) for g in (-.006, 0, .006)]) for j in (1, 2, 3)]
                vot = None
                if pv in STOP:
                    vf = voiced_frames(x, rel, rel + .15, db(np.mean(x[int((t0 + .2 * du) * FS):int((t1 - .2 * du) * FS)] ** 2)))
                    vot = next((vf[a][0] + .01 - rel for a in range(len(vf) - 2) if vf[a][1] and vf[a + 1][1] and vf[a + 2][1]), None)
                on = rel + max(.008, (vot or 0) + .004)
                add('CV', c=pv, p=p['p'], st=p['s'], ini=ph[i - 1]['j'] == 0, bnd=r1(1000 * (rel - t0), 1), rise=r1(max(rise), 1), vot=r1(vot, 4), F1=[r1(fv(1, rel + t), 0) for t in TT], F2=[r1(fv(2, rel + t), 0) for t in TT],
                    F3=[r1(fv(3, rel + t), 0) for t in TT], mid=[r1(v_, 0) for v_ in fm_], on=[r1(fv(j, on), 0) for j in (1, 2, 3)], lev=[r1(at(eall, rel + t) - at(eall, m), 1) for t in TT])
            if p['p'] in V12 and nx in STOP | NAS and du >= .07:
                ts = np.arange(t1 - .045, t1 + .045, .001); fall = [at(e14, t - .003) - at(e14, t + .003) for t in ts]; cl = float(ts[int(np.argmax(fall))]); fv = lambda j, t: fcv.get_value_at_time(j, t)
                add('VC', c=nx, p=p['p'], st=p['s'], F2=[r1(fv(2, cl - g), 0) for g in (.008, .02, .04)], F1=[r1(fv(1, cl - g), 0) for g in (.008, .02, .04)], mid=[r1(np.nanmedian([fv(j, m + g) for g in (-.006, 0, .006)]), 0) for j in (1, 2, 3)])
        # sentence
        vl = np.array(vl); st = [float(12 * np.log2(f)) for f in pit.selected_array['frequency'] if f > 0]; pt = [(t, 12 * np.log2(f)) for t, f in zip(pit.xs(), pit.selected_array['frequency']) if f > 0]
        pp = call([s, pit], 'To PointProcess (cc)'); third = lambda a, k: np.median(a[int(len(a) * k / 3):int(np.ceil(len(a) * (k + 1) / 3))])
        spd = sum(p['t1'] - p['t0'] for p in ph)
        add('S', f0=r1(2 ** (np.median(st) / 12)), rng=r1(np.percentile(st, 95) - np.percentile(st, 5)), f0fall=r1(third([v for _, v in pt], 0) - third([v for _, v in pt], 2)), jit=r1(100 * call(pp, 'Get jitter (local)', 0, 0, .0033, .0167, 1.3), 3),
            shim=r1(100 * call([s, pp], 'Get shimmer (local)', 0, 0, .0033, .0167, 1.3, 1.6), 3), vsd=r1(np.std(vl[:, 1], ddof=1)), vfall=r1(third(vl[:, 1], 0) - third(vl[:, 1], 2)), rate=r1(len(ph) / spd), pause=r1(sum(max(0, ph[i + 1]['t0'] - ph[i]['t1']) for i in range(len(ph) - 1)), 3))
        if si % 25 == 0: print(d, si, flush=True)
    # fricatives and bursts: tools/obstruents.py, unchanged
    json.dump(ref, open(d + '/ref_used.json', 'w')); os.makedirs(d + '/obs', exist_ok=True); json.dump([dict(r, wav='../' + r['wav']) for r in ref], open(d + '/obs/ref.json', 'w'))
    ob.voiced_frames = voiced_frames
    for t in ob.measure(d + '/obs'):
        z = dict(s=t['id'], k='OB', c=t['p'], dur=r1(t['dur'], 4))
        if 'burst' in t: continue  # stops() below
        z.update(fr=[r1(t[k]) for k in ('level', 'cog', 'peak', 'slope', 'b01', 'b12', 'b24', 'b48')])
        rows.append(z)
    return rows + stops(d, ref) + glide(d, ref)


def stops(d, ref):
    """Closure start: the largest fall of the 1-4 kHz level near the start of the stop, after a sonorant. Release: the first rise of that level (6 ms) that
    is 60 % of the largest one. (The release of tools/obstruents.py uses the level of all frequencies; in the engine's voiced stops the pulses of the
    loud voice bar pass its 10 dB limit, so it finds a "release" in the closure.) Burst, aspiration and voice onset then as in that tool."""
    rows = []
    for r in ref:
        x, _ = sf.read(f"{d}/{r['wav']}", dtype='float64'); ph = r['phones']
        b14 = sosfiltfilt(butter(4, [1000, 4000], 'bandpass', fs=FS, output='sos'), x); blo = sosfiltfilt(butter(4, [60, 400], 'bandpass', fs=FS, output='sos'), x)
        ev = lambda y, w: db(np.convolve(y ** 2, np.ones(w) / w, 'same')); e14, elo = ev(b14, 64), ev(blo, 320); at = lambda e, t: e[np.clip((np.asarray(t) * FS).astype(int), 0, len(e) - 1)]
        for i, p in enumerate(ph):
            v = ob.neighbour_vowel(ph, i) if p['p'] in STOP else None
            if v is None: continue
            t0, t1 = p['t0'], p['t1']; du = t1 - t0; near = lambda k: 0 <= k < len(ph) and abs(ph[k]['t0'] - t1 if k > i else t0 - ph[k]['t1']) < .1
            pv = ph[i - 1]['p'] if near(i - 1) else None; nx = ph[i + 1]['p'] if near(i + 1) else None
            vd = v['t1'] - v['t0']; vm = slice(int((v['t0'] + .2 * vd) * FS), int((v['t1'] - .2 * vd) * FS) + 1); vp = np.mean(x[vm] ** 2) + 1e-14; vdb = db(vp); vlo = db(np.mean(blo[vm] ** 2)); c0 = None
            if pv in SON:
                ts = np.arange(t0 - .045, min(t0 + .045, t1), .001); c0 = float(ts[int(np.argmax(at(e14, ts - .003) - at(e14, ts + .003)))])
            ts = np.arange(max(c0 + .008, t0 + .1 * du) if c0 is not None else t0 + .25 * du, t1 + .05, .001)
            if len(ts) < 5: continue
            rise = at(e14, ts + .003) - at(e14, ts - .003); k = int(np.argmax(rise >= .6 * rise.max())); k += int(np.argmax(rise[k:k + 6])); rel = float(ts[k])
            z = dict(s=r['id'], k='ST', c=p['p'], pos='ini' if p['j'] == 0 and nx in SON else 'fin' if p['j'] == p['nj'] - 1 else 'med', pv=pv, nx=nx, nst=ph[i + 1]['s'] if nx else None, rise=r1(rise[k], 1))
            if c0 is not None and rel - c0 > .012:
                g = slice(int((c0 + .2 * (rel - c0)) * FS), int((c0 + .85 * (rel - c0)) * FS) + 1)
                z.update(clo=r1(rel - c0, 4), bar=r1(db(np.mean(blo[g] ** 2)) - vlo), lev=r1(db(np.mean(x[g] ** 2)) - vdb), vs=r1(np.mean(elo[int(c0 * FS):int(rel * FS)] - vlo > -20)))
            if nx in SON:
                vf = voiced_frames(x, rel, rel + .15, vdb); z['vot'] = r1(next((vf[a][0] + .01 - rel for a in range(len(vf) - 2) if vf[a][1] and vf[a + 1][1] and vf[a + 2][1]), None), 4)
            w = min(.03, max(.01, z.get('vot') or .03)); f, Q = ob.spec(x, rel - .001, rel - .001 + w); q = ob.features(f, Q, vp); z['burst'] = [r1(db(ob.power(x, rel - .001, rel - .001 + w)) - vdb)] + [r1(q[n]) for n in ('cog', 'peak', 'slope', 'b12', 'b24', 'b48')]
            if (z.get('vot') or 0) > .025: f, Q = ob.spec(x, rel + .01, rel + z['vot']); z['asp'] = [r1(db(ob.power(x, rel + .01, rel + z['vot'])) - vdb), r1(ob.features(f, Q, vp)['cog'])]
            rows.append(z)
    return rows


def glide(d, ref):
    """F1 and F2 change (percent) from 20 % to 80 % of a stressed vowel: a movement measure that the noise of the formant tracker does not raise much."""
    rows = []
    for r in ref:
        x, _ = sf.read(f"{d}/{r['wav']}", dtype='float64'); fm = parselmouth.Sound(x, FS).to_formant_burg(0.004, 5, 5000, 0.025, 50)
        for p in r['phones']:
            du = p['t1'] - p['t0']
            if p['p'] in VOW and p['s'] and du >= .07:
                q = [[np.nanmedian([fm.get_value_at_time(k, p['t0'] + c * du + g) for g in (-.008, -.004, 0, .004, .008)]) for k in (1, 2)] for c in (.2, .8)]
                rows.append(dict(s=r['id'], k='G', p=p['p'], dur=r1(du, 4), g=[r1(100 * abs(np.log(q[1][j] / q[0][j]))) for j in (0, 1)]))
    return rows


if __name__ == '__main__':
    if len(sys.argv) > 3 and sys.argv[3] == 'glide':  # add the G rows to a finished table
        R = [r for r in json.load(gzip.open(sys.argv[2], 'rt')) if r['k'] != 'G'] + glide(sys.argv[1], json.load(open(sys.argv[1] + '/ref.json')))
        with gzip.open(sys.argv[2], 'wt') as f: json.dump(R, f, separators=(',', ':'))
        sys.exit(print(sys.argv[2], len(R)))
    if len(sys.argv) > 3 and sys.argv[3].startswith('stops'):  # only the stop rows of a finished table, again
        R = [r for r in json.load(gzip.open(sys.argv[2], 'rt')) if r['k'] != 'ST' and not ('burst' in r)]; R += stops(sys.argv[1], json.load(open(sys.argv[1] + '/ref.json')) if sys.argv[3] == 'stops' else [dict(r, phones=[dict(p, t0=p['pt0'], t1=p['pt1']) for p in r['phones']]) for r in json.load(open(sys.argv[1] + '/ref.json'))])
        with gzip.open(sys.argv[2], 'wt') as f: json.dump(R, f, separators=(',', ':'))
        sys.exit(print(sys.argv[2], len(R)))
    R = run(sys.argv[1], len(sys.argv) > 3 and sys.argv[3] == 'planned')
    with gzip.open(sys.argv[2], 'wt') as f: json.dump(R, f, separators=(',', ':'))
    print(sys.argv[2], len(R))
