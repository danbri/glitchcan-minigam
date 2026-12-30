"""All forms of ../README.md, section 4, as sounds.   python3 make.py <woman|man|bdl|rms|slt|clb> <choice|test> <out folder> [forms, e.g. true,mixoooo] [number of sentences]
-> <out>/<who>-<form>/<id>.flac; first the choice sentences: they give what is one for the whole voice (<out>/<who>-voice.npz)"""
import json, os, pickle, sys, tempfile; os.environ.update(OPENBLAS_NUM_THREADS='1', OMP_NUM_THREADS='1', JAX_PLATFORMS='cpu'); H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../natural-20261222/plansound', H + '/../../natural-20261222/speakers']
import numpy as np, soundfile as sf, librosa, source as S, lack as L
LOST = '/tmp/claude-0/s/771556418488/scratchpad/lost/'; VO = set('AA AE AH AO AW AX AXR AY EH ER EY IH IX IY OW OY UH UW UX M N NG L R W Y EL EM EN'.split())
def ours(f, x):
    """our sound at 16 kHz, moved to the time of the teacher's (L.load knows only 16 and 48 kHz)"""
    y, fs = sf.read(f); T = tempfile.mktemp('.wav'); sf.write(T, librosa.resample(y, orig_sr=fs, target_sr=16000, res_type='soxr_hq') if fs != 16000 else y, 16000, subtype='FLOAT'); y, k = L.load(T, x); os.remove(T); return y, k
def data(who, part):
    """[(id, x, g, v, sounds, file of ours)]"""
    if who in ('woman2', 'man2'): # second run: better closings (closings.py), our sound made with them
        w, W2 = who[:-1], '/tmp/claude-0/s/771556418488/scratchpad/fine/2/'; D = pickle.load(open(W2 + f'in-{w}/person.pkl', 'rb'))['D']; G = pickle.load(open(W2 + f'in2-{w}/closings.pkl', 'rb')); ids = json.load(open(LOST + ('choice' if part == 'choice' else 't24') + '-ids.json')) if part != 'clips' else ['k1', 'k2', 'k4', 'k6']; f = lambda i: W2 + f'in2-{w}/heard/{i}.wav'
        for i in D: D[i]['gci'], D[i]['vo'] = G[i]
    elif who in ('woman', 'man'): D = pickle.load(open(LOST + f'in-{who}/person.pkl', 'rb'))['D']; ids = json.load(open(LOST + ('choice' if part == 'choice' else 't24') + '-ids.json')); f = lambda i: LOST + f's-{who}/heard/{i}.flac'
    else: from mdata import mdata; D, _, va, te = mdata([who]); ids = sorted(va[who] + te[who]); f = lambda i: LOST + f'arctic/{who}-heard/{i}.flac'; ids = [i for i in ids if os.path.exists(f(i))]; ids = [ids[k] for k in np.random.default_rng(1).permutation(len(ids))]; ids = ids[:10] if part == 'choice' else ids[10:20]
    return [(i, D[i]['x'].astype(float), np.asarray(D[i]['gci'], float), np.asarray(D[i]['vo']) > 0, [(a[1][0], a[1][3]) for a in D[i]['al'] if a[0].rstrip('012') in VO], f(i)) for i in ids if i in D]
if __name__ == '__main__':
    who, part, out = sys.argv[1:4]; only = sys.argv[4].split(',') if len(sys.argv) > 4 and sys.argv[4] != 'all' else None; A = data(who, part)[:int(sys.argv[5]) if len(sys.argv) > 5 else None]; f = f'{out}/{who}-voice.npz'; os.makedirs(out, exist_ok=True); X = [S.sosfiltfilt(L.lp, a[1]) for a in A]; T = [S.cut(x, a[2], a[3]) for x, a in zip(X, A)]
    if part == 'choice': V = S.voice([(len(x), t) for x, t in zip(X, T)]); np.savez(f, **V)
    V = np.load(f); err = []
    for q, (a, x, t) in enumerate(zip(A, X, T)):
        y, _ = ours(a[5], x); o = S.cut(y, a[2], a[3], t); F = S.FORMS(x, t, y, o, V, a[4], q, only)
        if 'true' in F: err.append(20 * np.log10(np.std(F['true'] - x) / np.std(x)))
        for n, s in F.items(): d = f'{out}/{who}-{n}'; os.makedirs(d, exist_ok=True); sf.write(f'{d}/{a[0]}.flac', np.clip(s / np.sqrt((s ** 2).mean()) * .05, -.99, .99), 16000)
    print(who, part, len(A), 'sentences; voiced share', round(float(np.mean([t['w0'].mean() for t in T])), 2), 'error of `true`, dB', np.round(np.max(err), 1) if err else '')
