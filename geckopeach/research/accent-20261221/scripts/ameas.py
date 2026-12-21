"""Accent and pitch measures, the same code on CMU ARCTIC recordings and on engine renders or planned contours.
  python3 -I ameas.py praat <ann.json> <wavdir> man|woman <out.json>   # Praat f0 (parselmouth, 10 ms) + the ann phone times
  python3 -I ameas.py plan <aplan.json> <out.json>                    # the planner's own contour + planner times (aplan.mjs)
  python3 -I ameas.py table <a.json> <b.json> ... [--md]              # medians per measure, one column per file
<ann.json>: phone times with stress/func/word/phrase (duration-20261216 ann.json, align.py output, or aplan.mjs output).
Measures (per accent = a primary-stress vowel of a content word):
  peak: the f0 maximum in [syllable onset, min(vowel end + 120 ms, next accent's syllable onset)]; its time re the vowel
  onset (ms), as a share of the vowel, re the vowel end (ms), and on a syllable clock (vowel onsets = 0, 1, 2 ...;
  linear between); height re the speaker median (st) and re the valley before (st).
  rise: from the valley (minimum since the previous peak or the phrase start) to the peak, ms and syllables.
  fall: from the peak to the valley before the next peak (non-last accents), ms, syllables, st, and the share of the time
  from the peak to the next accent's vowel onset at which the fall ends.
Per phrase: range (p95 - p5 st), slope (st/s, all voiced frames), top line (st/s through the peaks), final fall (last
peak to the last voiced frame of the last phrase: st and ms), final low (st re median).
Microprosody: f0 in the first 30 ms of a vowel minus its 40-60 % part, by the phone before (voiceless obstruent, voiced
obstruent, sonorant), unaccented vowels only (no accent rise in it).
f0 is in semitones re the speaker's median voiced f0 of the set; octave jumps (> 6 st from a 5-frame median) are
dropped, gaps up to 250 ms are bridged by linear interpolation, then a 5-frame Hann smooth.
Record: docs/geckopeach-accent-20261221.md.
"""
import sys, os, json
import numpy as np

VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
VLESS_OBS = set('P T K CH F TH S SH HH'.split())
VOICED_OBS = set('B D G JH V DH Z ZH'.split())


def load(path):
    import soundfile as sf
    from scipy.signal import resample_poly
    from math import gcd
    x, fs = sf.read(path, dtype='float64')
    if x.ndim > 1: x = x.mean(1)
    if fs != 16000:
        g = gcd(16000, fs); x = resample_poly(x, 16000 // g, fs // g)
    return x


def praat(x, voice):
    import parselmouth
    lo, hi = (60, 250) if voice == 'man' else (100, 450)
    p = parselmouth.Sound(x, 16000).to_pitch_ac(time_step=0.01, pitch_floor=lo, pitch_ceiling=hi)
    return np.asarray(p.xs()), np.asarray(p.selected_array['frequency'])


def clean(t, hz, ref):
    """st re ref; raw (nan unvoiced, octave errors out) and smooth (gaps <= 250 ms bridged, Hann 5)."""
    st = np.where(hz > 0, 12 * np.log2(np.maximum(hz, 1) / ref), np.nan)
    from scipy.ndimage import median_filter
    ok = ~np.isnan(st)
    if ok.sum() > 5:
        filled = np.interp(np.arange(len(st)), np.where(ok)[0], st[ok])
        m = median_filter(filled, 5)
        st[ok & (np.abs(st - m) > 6)] = np.nan
    raw = st.copy()
    ok = ~np.isnan(st)
    sm = np.full_like(st, np.nan)
    if ok.sum() < 3: return raw, sm
    idx = np.where(ok)[0]
    filled = np.interp(np.arange(len(st)), idx, st[idx])
    # bridge only short gaps
    gap = np.ones(len(st), bool)
    for a, b in zip(idx[:-1], idx[1:]):
        if (b - a) * 0.01 <= 0.25: gap[a:b + 1] = False
    gap[idx] = False
    filled[gap] = np.nan
    w = np.hanning(7)[1:-1]
    for i in range(len(st)):
        seg = filled[max(0, i - 2):i + 3]; ww = w[2 - (i - max(0, i - 2)):2 - (i - max(0, i - 2)) + len(seg)]
        m = ~np.isnan(seg)
        if m.any() and not np.isnan(filled[i]): sm[i] = np.sum(seg[m] * ww[m]) / np.sum(ww[m])
    return raw, sm


def measure_utt(ph, t, raw, sm):
    n = len(ph)
    isV = [q['p'] in VOW for q in ph]
    R = {'acc': [], 'phr': [], 'micro': []}
    phrases = sorted(set(q['phrase'] for q in ph))
    for pi in phrases:
        idx = [i for i in range(n) if ph[i]['phrase'] == pi]
        vi = [i for i in idx if isV[i]]
        if not vi: continue
        T0, T1 = ph[idx[0]]['t0'], ph[idx[-1]]['t1']
        von = [ph[i]['t0'] for i in vi]

        def sclock(x):  # syllable clock: vowel onsets at 0, 1, 2 ...
            if x <= von[0]: return (x - von[0]) / max(0.05, (von[1] - von[0]) if len(von) > 1 else 0.2)
            for k in range(len(von) - 1):
                if x < von[k + 1]: return k + (x - von[k]) / (von[k + 1] - von[k])
            last = ph[vi[-1]]['t1'] - von[-1]
            return len(von) - 1 + (x - von[-1]) / max(0.05, last)

        m = (t >= T0) & (t <= T1)
        fr = np.where(m)[0]
        vr = fr[~np.isnan(raw[fr])]
        pr = {'nacc': 0}
        if len(vr) > 10:
            ff = raw[vr]
            pr['range'] = float(np.percentile(ff, 95) - np.percentile(ff, 5))
            pr['slope'] = float(np.polyfit(t[vr] - T0, ff, 1)[0])
            pr['dur'] = T1 - T0
        acc = [i for i in vi if ph[i]['stress'] == 1 and not ph[i]['func']]
        pr['nacc'] = len(acc)

        def onset(i):
            o = i
            while o - 1 >= idx[0] and not isV[o - 1] and ph[o - 1]['wi'] == ph[i]['wi']: o -= 1
            return ph[o]['t0']

        peaks = []
        for k, i in enumerate(acc):
            a = onset(i)
            nxt = onset(acc[k + 1]) if k + 1 < len(acc) else T1
            b = min(ph[i]['t1'] + 0.12, nxt, T1)
            w = fr[(t[fr] >= a) & (t[fr] <= b) & ~np.isnan(sm[fr]) & ~np.isnan(raw[fr])]
            if len(w) < 3: peaks.append(None); continue
            j = w[np.argmax(sm[w])]
            peaks.append(j)
        for k, i in enumerate(acc):
            j = peaks[k]
            if j is None: continue
            q = ph[i]; vd = q['t1'] - q['t0']; tp = t[j]
            prev = [p for p in peaks[:k] if p is not None]
            lo = prev[-1] if prev else fr[0]
            w = np.arange(lo, j + 1); w = w[~np.isnan(sm[w])]
            jv = w[np.argmin(sm[w])] if len(w) else j
            e = {'peak_ms': 1000 * (tp - q['t0']), 'peak_share': (tp - q['t0']) / vd, 'peak_end_ms': 1000 * (tp - q['t1']),
                 'peak_syl': sclock(tp) - vi.index(i), 'peak_on_ms': 1000 * (tp - onset(i)), 'height': float(sm[j]),
                 'exc': float(sm[j] - sm[jv]), 'rise_ms': 1000 * (tp - t[jv]), 'rise_syl': sclock(tp) - sclock(t[jv]),
                 'vdur_ms': 1000 * vd, 'last': k == len(acc) - 1, 'first': k == 0, 'final_vowel': i == vi[-1]}
            nj = next((p for p in peaks[k + 1:] if p is not None), None)
            if nj is not None:
                w = np.arange(j, nj + 1); w = w[~np.isnan(sm[w])]
                ja = w[np.argmin(sm[w])]
                tn = ph[acc[k + 1]]['t0']
                e.update({'fall_ms': 1000 * (t[ja] - tp), 'fall_syl': sclock(t[ja]) - sclock(tp), 'fall_st': float(sm[j] - sm[ja]),
                          'fall_share': (t[ja] - tp) / max(0.02, tn - tp), 'iai_ms': 1000 * (tn - q['t0']),
                          'iai_syl': vi.index(acc[k + 1]) - vi.index(i)})
                # half-fall time: first frame after the peak at half way down to the valley
                half = sm[j] - 0.5 * (sm[j] - sm[ja])
                hh = [x for x in w if sm[x] <= half]
                if hh: e['half_ms'] = 1000 * (t[hh[0]] - tp); e['half_syl'] = sclock(t[hh[0]]) - sclock(tp)
            R['acc'].append(e)
        pk = [(t[p], sm[p]) for p in peaks if p is not None]
        if len(pk) >= 2:
            a_ = np.array(pk); pr['topline'] = float(np.polyfit(a_[:, 0], a_[:, 1], 1)[0])
            pr['peak_step'] = float(np.mean(np.diff(a_[:, 1])))
        if pi == phrases[-1] and len(vr) > 3 and pk:
            lastv = vr[-3:]
            fl = float(np.median(raw[lastv]))
            pr['final_low'] = fl
            pr['final_fall_st'] = float(pk[-1][1] - fl)
            pr['final_fall_ms'] = 1000 * (t[vr[-1]] - pk[-1][0])
        R['phr'].append(pr)
    accset = set(i for i in range(n) if isV[i] and ph[i]['stress'] == 1 and not ph[i]['func'])
    for i in range(1, n):
        if not isV[i] or i in accset or ph[i - 1]['phrase'] != ph[i]['phrase']: continue
        pp = ph[i - 1]['p']
        c = 'vless' if pp in VLESS_OBS else 'voiced' if pp in VOICED_OBS else 'son' if pp not in VOW else None
        if c is None: continue
        q = ph[i]; d = q['t1'] - q['t0']
        if d < 0.05: continue
        on = raw[(t >= q['t0']) & (t < q['t0'] + 0.03)]; mid = raw[(t >= q['t0'] + 0.4 * d) & (t < q['t0'] + 0.6 * d + 0.01)]
        on = on[~np.isnan(on)]; mid = mid[~np.isnan(mid)]
        if len(on) and len(mid): R['micro'].append({'c': c, 'd': float(np.mean(on) - np.mean(mid))})
    return R


def run(items, out):
    allhz = np.concatenate([hz[hz > 0] for _, _, hz in items])
    ref = float(np.median(allhz))
    U = []
    for ph, t, hz in items:
        raw, sm = clean(t, hz, ref)
        U.append(measure_utt(ph, t, raw, sm))
    json.dump({'f0med': ref, 'utts': U}, open(out, 'w'))
    print(out, len(U), 'utterances, median f0', round(ref, 1))


def main():
    mode = sys.argv[1]
    if mode == 'praat':
        ann, wd, voice, out = sys.argv[2:6]
        items = []
        for u in json.load(open(ann)):
            p = os.path.join(wd, u['id'] + '.wav')
            if not os.path.exists(p): continue
            t, hz = praat(load(p), voice)
            items.append((u['phones'], t, hz))
        run(items, out)
    elif mode == 'plan':
        ann, out = sys.argv[2:4]
        items = []
        for u in json.load(open(ann)):
            f = np.array(u['f0']); ph = u['phones']
            t = np.arange(0.0, ph[-1]['t1'] + 0.1, 0.01)
            hz = np.interp(t, f[:, 0], f[:, 1], left=0, right=0)
            # unvoiced where the plan has a voiceless segment (as Praat would see it)
            vo = np.zeros(len(t), bool)
            for q in ph:
                if q['p'] in VOW or q['p'] in ('M', 'N', 'NG', 'L', 'R', 'W', 'Y') or q['p'] in VOICED_OBS:
                    vo |= (t >= q['t0']) & (t < q['t1'])
            hz = np.where(vo, hz, 0)
            items.append((ph, t, hz))
        run(items, out)
    elif mode == 'table':
        files = [a for a in sys.argv[2:] if not a.startswith('--')]
        md = '--md' in sys.argv
        table(files, md)


def table(files, md):
    D = [json.load(open(f)) for f in files]
    names = [os.path.basename(f).replace('.json', '') for f in files]
    rows = []

    def medof(d, get):
        v = [x for x in get(d) if x is not None and np.isfinite(x)]
        return (float(np.median(v)), len(v)) if v else (float('nan'), 0)

    A = lambda f, flt=lambda e: True: (lambda d: [e.get(f) for u in d['utts'] for e in u['acc'] if flt(e)])
    P = lambda f, flt=lambda p: True: (lambda d: [p.get(f) for u in d['utts'] for p in u['phr'] if flt(p)])
    nonlast = lambda e: not e['last']
    spec = [
        ('accent peak re vowel onset, ms (all accents)', A('peak_ms')),
        ('accent peak, share of the vowel (non-last)', A('peak_share', nonlast)),
        ('accent peak, share of the vowel (last accent)', A('peak_share', lambda e: e['last'])),
        ('accent peak re vowel end, ms (non-last)', A('peak_end_ms', nonlast)),
        ('accent peak re syllable onset, ms (non-last)', A('peak_on_ms', nonlast)),
        ('accent peak on the syllable clock (non-last)', A('peak_syl', nonlast)),
        ('stressed vowel, ms (accents)', A('vdur_ms')),
        ('rise, ms', A('rise_ms')),
        ('rise, syllables', A('rise_syl')),
        ('rise, st (peak - valley before)', A('exc')),
        ('fall, ms (to the valley before the next peak)', A('fall_ms')),
        ('fall, syllables', A('fall_syl')),
        ('fall half-time, ms', A('half_ms')),
        ('fall half-time, syllables', A('half_syl')),
        ('fall, st', A('fall_st')),
        ('fall end, share of peak-to-next-accent time', A('fall_share')),
        ('inter-accent interval, ms', A('iai_ms')),
        ('inter-accent interval, syllables', A('iai_syl')),
        ('peak height re median, st (first accent)', A('height', lambda e: e['first'])),
        ('peak height re median, st (last accent)', A('height', lambda e: e['last'] and not e['first'])),
        ('phrase f0 range p95-p5, st', P('range')),
        ('phrase slope, st/s', P('slope')),
        ('top line through peaks, st/s', P('topline')),
        ('peak-to-peak step, st', P('peak_step')),
        ('final fall, st (last peak to end of voicing)', P('final_fall_st')),
        ('final fall, ms', P('final_fall_ms')),
        ('final low re median, st', P('final_low')),
    ]
    for c, lab in [('vless', 'voiceless obstruent'), ('voiced', 'voiced obstruent'), ('son', 'sonorant')]:
        spec.append((f'micro: onset - mid, st, after {lab}', lambda d, c=c: [m['d'] for u in d['utts'] for m in u['micro'] if m['c'] == c]))
    spec.append(('share of accents with a rise >= 1 st', lambda d: [float(e['exc'] >= 1) for u in d['utts'] for e in u['acc']]))
    if md:
        print('| measure | ' + ' | '.join(names) + ' |'); print('|---' * (len(names) + 1) + '|')
    else:
        print('%-50s' % 'measure' + ''.join('%16s' % x[:15] for x in names))
    for lab, g in spec:
        vals = [medof(d, g) for d in D]
        if lab.startswith('share'):
            vals = [(float(np.mean([x for x in g(d)])) if g(d) else float('nan'), len(g(d))) for d in D]
        if md:
            print('| ' + lab + ' | ' + ' | '.join('%.2f (%d)' % v if abs(v[0]) < 10 else '%.0f (%d)' % v for v in vals) + ' |')
        else:
            print('%-50s' % lab[:50] + ''.join('%16s' % ('%.2f (%d)' % v if abs(v[0]) < 10 else '%.0f (%d)' % v) for v in vals))


if __name__ == '__main__':
    main()
