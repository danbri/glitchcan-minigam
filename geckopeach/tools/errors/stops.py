# Stops: which stop errors the judges make, and the stops measured the same way on recordings and renders.
#   python3 -I geckopeach/tools/errors/stops.py classes <dir>/errors.json   # after classes.py: both-judge errors by
#        stop, position, cluster, stress, voice and condition, confusion type, heard-as, words; writes <dir>/stops.json
#   python3 -I geckopeach/tools/errors/stops.py measure <repo> <dir> [<dir2> ...]   # per stop x onset/coda x stress:
#        segment ms, silent closure ms (full band < vowel - 25 dB), voice bar (60-400 Hz re the vowel's same band),
#        voiced share of the closure, released %, release rise dB, burst level (10 ms) re vowel, cog, peak, bands, VOT
#        (cached in <dir>/stopmeas.json)
#   python3 -I geckopeach/tools/errors/stops.py bars <dir> [<dir2> ...]     # /b d g/ closure spectrum, dB re the vowel
#   python3 -I geckopeach/tools/errors/stops.py bursts <obs.json> [...]     # burst spectra from tools/obstruents.py
#        measure, by stop and context (onset before a front vowel, a back vowel; coda), 500 Hz bins, dB re the vowel
# <dir> for measure and bars: tools/ceiling-ref.py (recordings, PocketSphinx times) or tools/obstruents.mjs (renders).
# Method and numbers: docs/geckopeach-errors-20261215.md, "Stops"; the geckopeach skill, "Stops".
import sys, os, json, collections
import numpy as np
from scipy.signal import butter, sosfilt

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import obstruents as O  # noqa: E402

FS = 16000
STOPS = {'P', 'T', 'K', 'B', 'D', 'G'}
JUDGES = ['whisper-small', 'parakeet-tdt']
FRONT = {'IY', 'IH', 'EY', 'EH', 'AE', 'Y'}


def classes(path):
    rows = json.load(open(path))
    W = collections.defaultdict(list)
    for r in rows:
        W[(r['v'], r['c'], r['s'], r['wi'])].append(r)
    vow = lambda r: r['cls'].startswith('vowel')
    err = lambda r, j: r[j][0] in ('del', 'sub')
    both = lambda r: all(err(r, j) for j in JUDGES)
    st = []
    for ws in W.values():
        ws.sort(key=lambda r: r['k'])
        for i, r in enumerate(ws):
            if r['cls'] != 'stop':
                continue
            pc = i > 0 and not vow(ws[i - 1])
            nc = i + 1 < len(ws) and not vow(ws[i + 1])
            where = ('coda-final' if i == len(ws) - 1 else 'coda-medial') if r['pos'] == 'coda' else ('onset-initial' if i == 0 else 'onset-medial')
            st.append(dict(r, cl='cluster' if (pc or nc) else 'single', where=where))

    def tab(key, title):
        N, B = collections.Counter(), collections.Counter()
        E = {j: collections.Counter() for j in JUDGES}
        for r in st:
            k = key(r)
            N[k] += 1
            B[k] += both(r)
            for j in JUDGES:
                E[j][k] += err(r, j)
        print(f'\n{title} (both {sum(B.values())} of {sum(N.values())})\n| group | n | whisper | parakeet | both | % |\n|---|---|---|---|---|---|')
        for k in sorted(N, key=lambda k: -B[k]):
            print(f'| {k} | {N[k]} | {E[JUDGES[0]][k]} | {E[JUDGES[1]][k]} | {B[k]} | {100 * B[k] / N[k]:.1f} |')

    tab(lambda r: r['p'], 'By stop')
    tab(lambda r: r['pos'] + ' ' + r['cl'], 'By position and cluster')
    tab(lambda r: r['where'], 'By position in the word')
    tab(lambda r: r['p'] + ' ' + r['pos'], 'Stop and position')
    tab(lambda r: r['pos'] + ' ' + r['stress'] + (' function' if r['func'] else ''), 'Position and stress')
    tab(lambda r: r['v'] + ' ' + r['c'], 'Voice and condition')

    def conf(r):
        a, b = r[JUDGES[0]], r[JUDGES[1]]
        if a[0] == 'del' and b[0] == 'del':
            return 'deletion'
        if a[0] == 'sub' and b[0] == 'sub':
            return a[1][1] if a[1][1] == b[1][1] else 'sub (types differ)'
        return 'del/sub mixed'

    C, CP, H, WD = collections.Counter(), collections.Counter(), {j: collections.Counter() for j in JUDGES}, collections.Counter()
    for r in st:
        if not both(r):
            continue
        C[conf(r)] += 1
        CP[(r['p'], r['pos'], conf(r))] += 1
        for j in JUDGES:
            if r[j][0] == 'sub':
                H[j][(r['p'], r[j][1][0].rstrip('012'))] += 1
        WD[(r['w'], r['p'], r['pos'], conf(r))] += 1
    print('\nConfusion type:', ', '.join(f'{k} {n}' for k, n in C.most_common()))
    print('Stop, position, type:', ', '.join(f'{a} {b} {c} {n}' for (a, b, c), n in CP.most_common(20)))
    for j in JUDGES:
        print(f'Heard as ({j}):', ', '.join(f'{a}>{b} {n}' for (a, b), n in H[j].most_common(20)))
    print('Words:', ', '.join(f'{w} /{p}/ {pos} {t} {n}' for (w, p, pos, t), n in WD.most_common(60)))
    json.dump(st, open(path.replace('errors.json', 'stops.json'), 'w'))


def _lexicon(repo):
    lex = {}
    for line in open(os.path.join(repo, 'geckopeach/data/cmudict.txt')):
        p = line.split()
        if p and '(' not in p[0]:
            lex.setdefault(p[0].lower().replace("'", ''), p[1:])
    return lex


def _measure_dir(d, lex):
    vbf = butter(4, [60, 400], 'bandpass', fs=FS, output='sos')
    out = []
    for r in json.load(open(os.path.join(d, 'ref.json'))):
        x = O.load(os.path.join(d, r['wav']))
        xv = sosfilt(vbf, x)
        ph = r['phones']
        runs, widx = [], {}
        for i, p in enumerate(ph):
            if not runs or p.get('word') != ph[i - 1].get('word'):
                runs.append([])
            runs[-1].append(i)
        for run in runs:
            w = ''.join(ch for ch in (ph[run[0]].get('word') or '').lower() if ch.isalpha())
            pr = lex.get(w)
            for k, i in enumerate(run):
                widx[i] = (k, len(run), pr if pr and len(pr) == len(run) else None)
        for i, p in enumerate(ph):
            if p['p'] not in STOPS:
                continue
            k, n, pr = widx[i]
            nxt = ph[i + 1] if i + 1 < len(ph) else None
            same = nxt is not None and nxt.get('word') == p.get('word')
            onset = (nxt is not None and nxt['p'] in O.VOWELS and (same or k == 0)) or (k == 0 and nxt is not None and nxt['p'] in O.SONOR)
            st = None
            if pr:
                for j in (range(k + 1, n) if onset else range(k - 1, -1, -1)):
                    if pr[j][-1].isdigit():
                        st = pr[j][-1] in '12'
                        break
            v = O.neighbour_vowel(ph, i)
            if v is None:
                continue
            vd = v['t1'] - v['t0']
            a0, a1 = v['t0'] + 0.2 * vd, v['t1'] - 0.2 * vd
            vdb = 10 * np.log10(O.power(x, a0, a1))
            vvb = 10 * np.log10(np.mean(xv[int(a0 * FS):int(a1 * FS)] ** 2) + 1e-14)
            dur = p['t1'] - p['t0']
            tt, e = O.env_1ms(x, p['t0'] + 0.25 * dur - 0.015, p['t1'] + 0.05)
            rise = np.array([e[q] - e[max(0, q - 15):q].min() for q in range(15, len(e))])
            if not len(rise):
                continue
            q = int(np.argmax(rise >= max(10, 0.6 * rise.max())))
            rel, rr = float(tt[15 + q]), float(rise[q])
            released = rr >= 10
            if not released:
                rel = p['t1']
            c0, c1 = p['t0'], rel
            if c1 - c0 < 0.01:
                c0 = c1 - 0.01
            _, e2 = O.env_1ms(x, c0, c1)
            m0, m1 = c0 + 0.2 * (c1 - c0), c1 - 0.2 * (c1 - c0)
            vf = O.voiced_frames(x, c0, max(c0 + 0.0026, c1 - 0.02), vdb)
            row = dict(p=p['p'], pos='onset' if onset else 'coda', st=st, dur=dur * 1000, clos=float(np.sum(e2 < vdb - 25)),
                       vbar=float(10 * np.log10(np.mean(xv[int(m0 * FS):int(m1 * FS)] ** 2) + 1e-14) - vvb),
                       vfrac=float(np.mean([f[1] for f in vf])) if vf else float('nan'), rise=rr, released=bool(released))
            if released:
                f, P = O.spec(x, rel, rel + 0.01)
                fe = O.features(f, P, 1)
                row.update(blev=float(10 * np.log10(O.power(x, rel, rel + 0.01)) - vdb), bcog=fe['cog'], bpk=fe['peak'],
                           b12=fe['b12'], b24=fe['b24'], b48=fe['b48'])
                if nxt is not None and nxt['p'] in O.SONOR:
                    vfr = O.voiced_frames(x, rel, rel + 0.15, vdb)
                    for j in range(len(vfr) - 2):
                        if vfr[j][1] and vfr[j + 1][1] and vfr[j + 2][1]:
                            row['vot'] = (vfr[j][0] + 0.01 - rel) * 1000
                            break
            out.append(row)
    return out


MKEYS = ['dur', 'clos', 'vbar', 'vfrac', 'rel%', 'rise', 'blev', 'bcog', 'bpk', 'b12', 'b24', 'b48', 'vot']


def measure(repo, dirs):
    lex = _lexicon(repo)
    R = {}
    for d in dirs:
        cache = os.path.join(d, 'stopmeas.json')
        if os.path.exists(cache) and os.path.getmtime(cache) > os.path.getmtime(os.path.join(d, 'ref.json')):
            R[d] = json.load(open(cache))
        else:
            R[d] = _measure_dir(d, lex)
            json.dump(R[d], open(cache, 'w'))
    print('group             dir    ' + ''.join(f'{k:>7}' for k in ['n'] + MKEYS))
    for p in ['P', 'B', 'T', 'D', 'K', 'G']:
        for pos in ['onset', 'coda']:
            for st in [True, False]:
                for d in dirs:
                    T = [t for t in R[d] if t['p'] == p and t['pos'] == pos and t['st'] == st]
                    if len(T) < 3:
                        continue
                    s = {'n': len(T), 'rel%': 100 * np.mean([t['released'] for t in T])}
                    for k in MKEYS:
                        if k != 'rel%':
                            v = [t[k] for t in T if k in t and t[k] == t[k]]
                            s[k] = float(np.median(v)) if v else float('nan')
                    cells = ''.join(f'{s[k]:7.2f}' if k == 'vfrac' else f'{s[k]:7.0f}' if k in ('n', 'dur', 'clos', 'bcog', 'bpk', 'rel%', 'vot') else f'{s[k]:7.1f}' for k in ['n'] + MKEYS)
                    print(f'{p} {pos:5} {"str" if st else "uns"}  {os.path.basename(d.rstrip("/"))[:12]:12}' + cells)


def bars(dirs):
    bands = [(0, 200), (200, 400), (400, 700), (700, 1000), (1000, 1500), (1500, 2500), (2500, 4000)]
    print('closure 25-60% of the segment; dB re the vowel power; bands ' + ' '.join(f'{a}-{b}' for a, b in bands))
    for d in dirs:
        acc = collections.defaultdict(list)
        for r in json.load(open(os.path.join(d, 'ref.json')))[:120]:
            x = O.load(os.path.join(d, r['wav']))
            ph = r['phones']
            for i, p in enumerate(ph):
                if p['p'] not in ('B', 'D', 'G'):
                    continue
                v = O.neighbour_vowel(ph, i)
                if v is None:
                    continue
                vd = v['t1'] - v['t0']
                vp = O.power(x, v['t0'] + 0.2 * vd, v['t1'] - 0.2 * vd)
                dur = p['t1'] - p['t0']
                a, b = p['t0'] + 0.25 * dur, p['t0'] + 0.6 * dur
                if b - a < 0.015:
                    continue
                s = x[int(a * FS):int(b * FS)]
                P = np.abs(np.fft.rfft(s * np.hanning(len(s)), 4096)) ** 2
                f = np.fft.rfftfreq(4096, 1 / FS)
                seg, tot = np.mean(s ** 2), np.sum(P)
                acc[p['p']].append([10 * np.log10(seg * np.sum(P[(f >= lo) & (f < hi)]) / tot / vp + 1e-12) for lo, hi in bands])
        for k in sorted(acc):
            m = np.median(np.array(acc[k]), 0)
            print(f'{os.path.basename(d.rstrip("/"))[:12]:12} {k} n={len(acc[k]):3} ' + ' '.join(f'{x:6.1f}' for x in m))


def bursts(files):
    T = [json.load(open(f))['tokens'] for f in files]
    ctx = {'onset-front': lambda t: t['pre'] in FRONT, 'onset-back': lambda t: t['pre'] in O.VOWELS and t['pre'] not in FRONT,
           'coda': lambda t: t['pre'] not in O.VOWELS}
    print('0-7.5 kHz in 500 Hz bins, dB re the vowel; lvl = burst level re the vowel')
    for c in ['P', 'T', 'K', 'B', 'D', 'G']:
        for name, sel in ctx.items():
            for f, toks in zip(files, T):
                S = [t for t in toks if t['p'] == c and sel(t)]
                if not S:
                    continue
                a = np.median(10 * np.log10(np.array([t['bins'] for t in S]) + 1e-20), axis=0)
                a2 = 10 * np.log10(np.mean(10 ** (a.reshape(-1, 2) / 10), 1))
                lv = np.median([t['burst']['level'] for t in S])
                print(f'{c} {name:11} {os.path.basename(os.path.dirname(f))[:10]:10} n={len(S):3} lvl {lv:6.1f} |' + ' '.join(f'{x:4.0f}' for x in a2[:15]))


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'classes':
        classes(sys.argv[2])
    elif cmd == 'measure':
        measure(sys.argv[2], sys.argv[3:])
    elif cmd == 'bars':
        bars(sys.argv[2:])
    elif cmd == 'bursts':
        bursts(sys.argv[2:])
