# Prosody and timing measures of a set of utterances with phone times (CMU ARCTIC recordings or engine renders).
#   python3 -I meas.py measure <dir> man|woman      -> <dir>/pros.json  (needs <dir>/ann.json from vowel-render.mjs)
#   python3 -I meas.py compare <real>/pros.json <engine>/pros.json [more engine pros.json ...]
# ann.json: [{id, text, wav, phones: [{p, stress, func, word, wi, phrase, final, prevP, nextP, nextSameWord, t0, t1}]}]
# (vowel-render.mjs --annotate for recordings: PocketSphinx phone times; engine: the planner's segment times).
# Same code on both sides: F0 by Praat autocorrelation (parselmouth), 10 ms; level = RMS dB of the 16 kHz signal.
# Method and results: docs/geckopeach-prosody2-20261216.md.
import sys, os, json
import numpy as np

VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
VLESS_OBS = set('P T K CH F TH S SH HH'.split())
VOICED_OBS = set('B D G JH V DH Z ZH'.split())
SON = set('M N NG L R W Y'.split())
STOPS = set('P T K B D G'.split())
FRIC = set('F TH S SH V DH Z ZH HH'.split())


def load(path):
    import soundfile as sf
    from scipy.signal import resample_poly
    from math import gcd
    x, fs = sf.read(path, dtype='float64')
    if x.ndim > 1: x = x.mean(1)
    if fs != 16000:
        g = gcd(16000, fs); x = resample_poly(x, 16000 // g, fs // g)
    return x


def f0track(x, voice):
    import parselmouth
    lo, hi = (60, 250) if voice in ('man',) else (100, 450)
    s = parselmouth.Sound(x, 16000)
    p = s.to_pitch_ac(time_step=0.01, pitch_floor=lo, pitch_ceiling=hi)
    t = p.xs(); f = p.selected_array['frequency']
    return np.asarray(t), np.asarray(f)


def st(f, ref):
    return 12 * np.log2(f / ref)


def measure(d, voice):
    ann = json.load(open(os.path.join(d, 'ann.json')))
    U = []
    allf = []
    tracks = {}
    for u in ann:
        p = os.path.join(d, u['wav'])
        if not os.path.exists(p):
            p2 = os.path.splitext(p)[0] + '.flac'
            if not os.path.exists(p2): continue
            p = p2
        x = load(p)
        t, f = f0track(x, voice)
        tracks[u['id']] = (x, t, f)
        allf += list(f[f > 0])
    ref = float(np.median(allf))
    R = {'f0med': ref, 'utts': []}
    for u in ann:
        if u['id'] not in tracks: continue
        x, t, f = tracks[u['id']]
        ph = u['phones']
        n = len(ph)
        fst = np.where(f > 0, st(np.maximum(f, 1), ref), np.nan)

        def f0at(a, b):
            m = (t >= a) & (t < b) & ~np.isnan(fst)
            return fst[m] if m.any() else np.array([])

        def lev(a, b):
            i0, i1 = int(a * 16000), int(b * 16000)
            seg = x[i0:i1]
            return 10 * np.log10(np.mean(seg ** 2) + 1e-12) if len(seg) > 16 else np.nan

        segs = []
        for i, q in enumerate(ph):
            isV = q['p'] in VOW
            prv = ph[i - 1] if i > 0 else None
            nxt = ph[i + 1] if i + 1 < n else None
            phrase_end = nxt is None or nxt['phrase'] != q['phrase']
            phrase_start = prv is None or prv['phrase'] != q['phrase']
            dur = q['t1'] - q['t0']
            s = {'p': q['p'], 'v': isV, 'dur': dur, 'stress': q.get('stress'), 'func': q['func'], 'phrase': q['phrase'],
                 'wi': q['wi'], 't0': q['t0'], 't1': q['t1'], 'pend': phrase_end, 'pstart': phrase_start}
            if isV:
                s['final'] = bool(q['final'])
                a = q['t0'] + 0.2 * dur; b = q['t1'] - 0.2 * dur
                s['lev'] = lev(a, b)
                fv = f0at(q['t0'], q['t1'])
                s['f0mean'] = float(np.nanmean(fv)) if len(fv) else None
                s['f0max'] = float(np.nanmax(fv)) if len(fv) else None
                if len(fv):
                    m = (t >= q['t0']) & (t < q['t1']) & ~np.isnan(fst)
                    tt = t[m]; s['tmax'] = float(tt[np.nanargmax(fst[m])] - q['t0'])
                # onset (first 30 ms of voicing in the vowel) vs the vowel midpoint
                on = f0at(q['t0'], q['t0'] + 0.03); mid = f0at(q['t0'] + 0.4 * dur, q['t0'] + 0.6 * dur + 0.01)
                s['f0on'] = float(np.nanmean(on)) if len(on) else None
                s['f0mid'] = float(np.nanmean(mid)) if len(mid) else None
                off = f0at(q['t1'] - 0.03, q['t1'])
                s['f0off'] = float(np.nanmean(off)) if len(off) else None
                s['prevP'] = prv['p'] if prv and prv['phrase'] == q['phrase'] else None
                s['nextP'] = nxt['p'] if nxt and nxt['phrase'] == q['phrase'] else None
                s['nextSameWord'] = bool(nxt and nxt['wi'] == q['wi'] and nxt['phrase'] == q['phrase'])
            else:
                # consonant context: cluster = a consonant neighbour in the same phrase
                s['clusterPrev'] = bool(prv and prv['phrase'] == q['phrase'] and prv['p'] not in VOW)
                s['clusterNext'] = bool(nxt and nxt['phrase'] == q['phrase'] and nxt['p'] not in VOW)
                # onset: followed (after consonants of the same word) by a vowel of the same word, else coda
                k = i + 1
                while k < n and ph[k]['p'] not in VOW and ph[k]['wi'] == q['wi'] and ph[k]['phrase'] == q['phrase']: k += 1
                s['onset'] = bool(k < n and ph[k]['p'] in VOW and ph[k]['wi'] == q['wi'] and ph[k]['phrase'] == q['phrase'])
                # after the last vowel of the phrase
                j = i + 1; last = True
                while j < n and ph[j]['phrase'] == q['phrase']:
                    if ph[j]['p'] in VOW: last = False; break
                    j += 1
                s['postFinal'] = last
            segs.append(s)
        # phrases
        phrases = []
        for pi in sorted(set(q['phrase'] for q in ph)):
            ps = [s for s in segs if s['phrase'] == pi]
            a, b = ps[0]['t0'], ps[-1]['t1']
            m = (t >= a) & (t <= b) & ~np.isnan(fst)
            tt, ff = t[m], fst[m]
            pr = {'t0': a, 't1': b, 'nvow': sum(s['v'] for s in ps)}
            if len(tt) > 10:
                pr['slope'] = float(np.polyfit(tt - a, ff, 1)[0])
                pr['range'] = float(np.percentile(ff, 95) - np.percentile(ff, 5))
                pr['sd'] = float(np.std(ff))
                k = max(3, len(ff) // 10)
                pr['first'] = float(np.median(ff[:k])); pr['last'] = float(np.median(ff[-k:])); pr['med'] = float(np.median(ff))
                # f0 velocity (st/s), frame to frame over voiced neighbours
                dt = np.diff(tt); dv = np.diff(ff); ok = dt < 0.015
                pr['vel'] = float(np.median(np.abs(dv[ok] / dt[ok]))) if ok.any() else None
            vs = [s for s in ps if s['v'] and s.get('f0max') is not None]
            acc = [s for s in vs if s['stress'] == 1 and not s['func']]
            pr['peaks'] = [[s['t0'] - a, s['f0max']] for s in acc]
            levs = [(s['t0'] - a, s['lev']) for s in ps if s['v'] and np.isfinite(s['lev'])]
            if len(levs) >= 3:
                lt = np.array(levs)
                pr['levslope'] = float(np.polyfit(lt[:, 0], lt[:, 1], 1)[0])
            phrases.append(pr)
        pauses = [phrases[i + 1]['t0'] - phrases[i]['t1'] for i in range(len(phrases) - 1)]
        # real-signal pause check: silent stretch (frames 25 dB under the utterance's 95th pct level) between phrases
        R['utts'].append({'id': u['id'], 'text': u['text'], 'segs': segs, 'phrases': phrases, 'pauses': pauses,
                          'dur': segs[-1]['t1'] - segs[0]['t0']})
    json.dump(R, open(os.path.join(d, 'pros.json'), 'w'))
    print(d, len(R['utts']), 'utterances, f0 median', round(ref, 1))


def med(a):
    a = [v for v in a if v is not None and np.isfinite(v)]
    return (float(np.median(a)), len(a)) if a else (float('nan'), 0)


def summary(R):
    S = {}
    segs = [s for u in R['utts'] for s in u['segs']]
    V = [s for s in segs if s['v']]
    C = [s for s in segs if not s['v']]
    # speech rate: vowels per second of phonation time (pauses out), and per second overall
    sp = sum(sum(s['dur'] for s in u['segs']) for u in R['utts'])
    tot = sum(u['dur'] for u in R['utts'])
    S['rate syl/s (no pauses)'] = (len(V) / sp, len(V))
    S['rate syl/s (with pauses)'] = (len(V) / tot, len(V))
    S['pause share %'] = (100 * (tot - sp) / tot, len(R['utts']))
    def cls(s): return 'func' if s['func'] else {1: 'str', 2: 'sec', 0: 'uns'}.get(s['stress'], 'uns')
    for c in ['str', 'uns', 'func']:
        S[f'V dur {c} nonfinal ms'] = tuple(np.array(med([s['dur'] for s in V if cls(s) == c and not s['final']])) * [1000, 1])
        S[f'V dur {c} final ms'] = tuple(np.array(med([s['dur'] for s in V if cls(s) == c and s['final']])) * [1000, 1])
    # phrase-final lengthening: ratio of medians per vowel identity, stressed content
    rat = []
    for v in VOW:
        a = [s['dur'] for s in V if s['p'] == v and s['final'] and cls(s) == 'str']
        b = [s['dur'] for s in V if s['p'] == v and not s['final'] and cls(s) == 'str']
        if len(a) >= 3 and len(b) >= 3: rat.append(np.median(a) / np.median(b))
    S['final/nonfinal V (str, per vowel)'] = med(rat)
    # pre-voiced vs pre-voiceless (next obstruent in the same word, not final)
    rv = []
    for v in VOW:
        a = [s['dur'] for s in V if s['p'] == v and not s['final'] and s['nextSameWord'] and s['nextP'] in VOICED_OBS]
        b = [s['dur'] for s in V if s['p'] == v and not s['final'] and s['nextSameWord'] and s['nextP'] in VLESS_OBS]
        if len(a) >= 2 and len(b) >= 2: rv.append(np.median(a) / np.median(b))
    S['V before voiced/voiceless obs'] = med(rv)
    S['V before voiced obs ms'] = tuple(np.array(med([s['dur'] for s in V if not s['final'] and s['nextSameWord'] and s['nextP'] in VOICED_OBS])) * [1000, 1])
    S['V before voiceless obs ms'] = tuple(np.array(med([s['dur'] for s in V if not s['final'] and s['nextSameWord'] and s['nextP'] in VLESS_OBS])) * [1000, 1])
    # consonants
    def cd(f): return tuple(np.array(med([s['dur'] for s in C if f(s)])) * [1000, 1])
    S['C onset single ms'] = cd(lambda s: s['onset'] and not s['clusterPrev'] and not s['clusterNext'] and not s['postFinal'])
    S['C onset cluster ms'] = cd(lambda s: s['onset'] and (s['clusterPrev'] or s['clusterNext']) and not s['postFinal'])
    S['C coda single nonfinal ms'] = cd(lambda s: not s['onset'] and not s['clusterPrev'] and not s['clusterNext'] and not s['postFinal'])
    S['C coda cluster nonfinal ms'] = cd(lambda s: not s['onset'] and (s['clusterPrev'] or s['clusterNext']) and not s['postFinal'])
    S['C phrase-final (after last V) ms'] = cd(lambda s: s['postFinal'])
    for cl, st_ in [('stop', STOPS), ('fric', FRIC), ('son', SON)]:
        S[f'C {cl} nonfinal ms'] = cd(lambda s, st_=st_: s['p'] in st_ and not s['postFinal'])
        S[f'C {cl} final ms'] = cd(lambda s, st_=st_: s['p'] in st_ and s['postFinal'])
    # consonant in cluster / singleton, per phone identity (median ratio)
    rc = []
    for p in set(s['p'] for s in C):
        a = [s['dur'] for s in C if s['p'] == p and (s['clusterPrev'] or s['clusterNext']) and not s['postFinal']]
        b = [s['dur'] for s in C if s['p'] == p and not (s['clusterPrev'] or s['clusterNext']) and not s['postFinal']]
        if len(a) >= 3 and len(b) >= 3: rc.append(np.median(a) / np.median(b))
    S['C cluster/single (per phone)'] = med(rc)
    rf = []
    for p in set(s['p'] for s in C):
        a = [s['dur'] for s in C if s['p'] == p and s['postFinal']]
        b = [s['dur'] for s in C if s['p'] == p and not s['postFinal'] and not s['onset']]
        if len(a) >= 3 and len(b) >= 3: rf.append(np.median(a) / np.median(b))
    S['C final/coda nonfinal (per phone)'] = med(rf)
    # pauses
    P = [p for u in R['utts'] for p in u['pauses']]
    S['pause between phrases ms'] = tuple(np.array(med(P)) * [1000, 1])
    # f0
    PH = [p for u in R['utts'] for p in u['phrases'] if 'slope' in p]
    S['f0 slope st/s (phrase)'] = med([p['slope'] for p in PH])
    S['f0 slope st/s (phrase >1.5 s)'] = med([p['slope'] for p in PH if p['t1'] - p['t0'] > 1.5])
    S['f0 range st (p5-p95, phrase)'] = med([p['range'] for p in PH])
    S['f0 sd st (phrase)'] = med([p['sd'] for p in PH])
    S['f0 velocity st/s'] = med([p['vel'] for p in PH])
    S['f0 first-last st (phrase)'] = med([p['first'] - p['last'] for p in PH])
    S['f0 phrase first re median st'] = med([p['first'] - p['med'] for p in PH])
    S['f0 phrase last re median st'] = med([p['last'] - p['med'] for p in PH])
    # utterance-level range
    S['f0 utt range st (p5-p95)'] = med([max(p['range'] for p in u['phrases'] if 'range' in p) for u in R['utts'] if any('range' in p for p in u['phrases'])])
    # reset: first peak of phrase n+1 minus last peak of phrase n
    rs = []
    for u in R['utts']:
        for a, b in zip(u['phrases'], u['phrases'][1:]):
            if a['peaks'] and b['peaks']: rs.append(b['peaks'][0][1] - a['peaks'][-1][1])
    S['f0 reset st (next first peak - last peak)'] = med(rs)
    # downstep: successive accent peaks in a phrase
    ds = [b[1] - a[1] for u in R['utts'] for p in u['phrases'] for a, b in zip(p['peaks'], p['peaks'][1:])]
    S['f0 accent step st (peak k+1 - k)'] = med(ds)
    # accent peak height re the phrase's f0 median, and alignment
    A = [s for s in V if cls(s) == 'str' and s.get('f0max') is not None]
    pk = []
    for u in R['utts']:
        for pi, p in enumerate(u['phrases']):
            if 'med' not in p: continue
            for s in u['segs']:
                if s['v'] and s['phrase'] == pi and cls(s) == 'str' and s.get('f0max') is not None: pk.append(s['f0max'] - p['med'])
    S['accent peak re phrase median st'] = med(pk)
    pk2 = []
    for u in R['utts']:
        for pi, p in enumerate(u['phrases']):
            if 'med' not in p: continue
            for s in u['segs']:
                if s['v'] and s['phrase'] == pi and cls(s) != 'str' and s.get('f0mean') is not None: pk2.append(s['f0mean'] - p['med'])
    S['unaccented V mean re phrase median st'] = med(pk2)
    S['accent peak time / V dur (nonfinal)'] = med([s['tmax'] / s['dur'] for s in A if 'tmax' in s and not s['final'] and s['dur'] > 0.04])
    S['accent peak time ms after V onset (nonfinal)'] = tuple(np.array(med([s['tmax'] for s in A if 'tmax' in s and not s['final']])) * [1000, 1])
    # microprosody: onset - mid in the vowel by previous consonant
    for nm, setp in [('vless obs', VLESS_OBS - {'HH'}), ('voiced obs', VOICED_OBS), ('sonorant', SON)]:
        S[f'micro onset-mid st after {nm}'] = med([s['f0on'] - s['f0mid'] for s in V if s['prevP'] in setp and s['f0on'] is not None and s['f0mid'] is not None])
    for nm, setp in [('voiced obs', VOICED_OBS), ('vless obs', VLESS_OBS), ('sonorant', SON)]:
        S[f'micro offset-mid st before {nm}'] = med([s['f0off'] - s['f0mid'] for s in V if s['nextP'] in setp and s['f0off'] is not None and s['f0mid'] is not None and not s['final']])
    # intensity
    S['level slope dB/s (phrase)'] = med([p['levslope'] for u in R['utts'] for p in u['phrases'] if 'levslope' in p])
    fl = []
    for u in R['utts']:
        lv = [s['lev'] for s in u['segs'] if s['v'] and np.isfinite(s['lev'])]
        if len(lv) < 3: continue
        m = np.median(lv)
        fl += [s['lev'] - m for s in u['segs'] if s['v'] and s['final'] and np.isfinite(s['lev'])]
    S['final V level re utt median dB'] = med(fl)
    fi = []
    for u in R['utts']:
        lv = [s['lev'] for s in u['segs'] if s['v'] and np.isfinite(s['lev'])]
        if len(lv) < 3: continue
        m = np.median(lv)
        vs = [s for s in u['segs'] if s['v'] and np.isfinite(s['lev'])]
        fi.append(vs[0]['lev'] - m)
    S['first V level re utt median dB'] = med(fi)
    return S


def compare(paths):
    Ss = [summary(json.load(open(p))) for p in paths]
    names = [os.path.basename(os.path.dirname(os.path.abspath(p))) for p in paths]
    print(f"{'measure':44s} " + ' '.join(f'{n[:14]:>14s}' for n in names))
    out = {}
    for k in Ss[0]:
        row = []
        for S in Ss:
            v, n = S.get(k, (float('nan'), 0)); n = int(n)
            row.append(f'{v:9.2f} ({n:3d})' if n < 1000 else f'{v:9.2f} (1k+)')
        print(f'{k:44s} ' + ' '.join(f'{r:>14s}' for r in row))
        out[k] = [S.get(k, (None, 0)) for S in Ss]
    return out


if __name__ == '__main__':
    if sys.argv[1] == 'measure': measure(sys.argv[2], sys.argv[3])
    else:
        o = compare(sys.argv[2:])
        if os.environ.get('JSON'): json.dump(o, open(os.environ['JSON'], 'w'), indent=0)
