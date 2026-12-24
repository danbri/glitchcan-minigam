"""Search of voices that copy nobody (README.md section 5): likeness of many mixes to the RECORDINGS of the four training speakers, against the strict limits (median of two different ARCTIC speakers of the same sex). No `ear` here.
  python3 search.py <net.pkl> <out.json> <man|woman> [--texts 12] [--seeds 0] <name=mix> ...      mix as in ../speakers/persons.py, plus ^1.08 at the end: pitch x 1.08.  @file.txt: one name=mix in each line
The page's code with the live timing file; the women without the consonant curves (dips 0), as on the page. margin = limit minus the largest likeness, the smallest over the three recognisers. cam = a fourth recogniser (CAM++) that takes no part in any choice."""
import sys, os, json, itertools, subprocess, glob, shutil, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../speakers'); W4 = '/home/user/wt-diff-dl/g4four/'
import likeness as K
K.X['cam'] = K.sherpa_onnx.SpeakerEmbeddingExtractor(K.sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=W4 + 'spk4/campplus.onnx', num_threads=1))
RULE = ('resnet', 'titanet', 'eres2net'); SPK = ['bdl', 'rms', 'slt', 'clb']; SEX = dict(man='bdl rms aew ahw jmk'.split(), woman='slt clb ljm lnh eey'.split())
def real():
    """vectors of the recordings, kept in this program's own folder"""
    o = {}
    for s in sum(SEX.values(), []):
        d = W4 + 'real/' + s; os.makedirs(d, exist_ok=True); [os.path.exists(d + '/' + os.path.basename(f)) or os.symlink(f, d + '/' + os.path.basename(f)) for f in glob.glob(K.W + f'real/{s}/*.wav')]; o[s] = K.voice(d)
    return o
def limits(R): return {k: {x: float(np.median([K.like(R[a], R[b], k) for a, b in itertools.combinations(g, 2)])) for x, g in SEX.items()} for k in K.X}
def show(n, of, sec, hz, V, R, L, sex):
    a = {k: [K.like(V, R[s], k) for s in SPK] for k in K.X}; m = {k: L[k][sex] - max(a[k]) for k in K.X}; r = dict(of=of, sections=sec, pitch=hz, like=a, margins=m, margin=min(m[k] for k in RULE))
    print('%-7s %-52s %2d %4.0f | ' % (n, of, sec, hz) + ' | '.join(' '.join('%5.2f' % v for v in a[k]) for k in RULE) + ' | margin %+.3f (%s) cam %+.3f' % (r['margin'], ' '.join('%+.3f' % m[k] for k in RULE), m['cam']), flush=True); return r
if __name__ == '__main__':
    A = sys.argv[1:]; opt = lambda k, d: (lambda i: (A.pop(i), A.pop(i))[1] if i is not None else d)(A.index(k) if k in A else None); n = int(opt('--texts', 12)); seeds = opt('--seeds', '0').split(','); ck, out, sex, *M = A
    M = [q.strip() for m in M for q in (open(m[1:]).read().split() if m[0] == '@' else [m])]; R = real(); L = limits(R); print('strict limits:', {k: round(v[sex], 4) for k, v in L.items()}); J = json.load(open(out)) if os.path.exists(out) else {}
    M = [m for m in M if m.split('=')[0] not in J]; D = W4 + 'mix/' + os.path.basename(out)[:-5]; os.makedirs(D, exist_ok=True); T = json.load(open('/home/user/wt-diff-dl/port/val-text.json')); json.dump(dict(list(T.items())[:n]), open(D + '/t.json', 'w'))
    for c in range(0, len(M), 20):
        Q = M[c:c + 20]; subprocess.run(['python3', HERE + '/../speakers/persons.py', ck, D + '/v.json', *Q], check=True, stdout=subprocess.DEVNULL); V = {k: v for k, v in json.load(open(D + '/v.json')).items() if k not in SPK}
        for v in V.values(): sex == 'woman' and v.update(dips=0)
        json.dump(V, open(D + '/v.json', 'w')); subprocess.run(['python3', HERE + '/../../../tools/export-net.py', ck, D + '/net.bin', '--voices', D + '/v.json'], check=True, stdout=subprocess.DEVNULL)
        for k, v in V.items():
            d = f'{D}/{k}'; os.makedirs(d, exist_ok=True)
            for s in seeds: subprocess.run(['node', 'say.mjs', D + '/net.bin', D + '/t.json', f'{d}/s{s}', f'seed={s}', 'voice=' + k], check=True, cwd=HERE + '/../join', stdout=subprocess.DEVNULL); [os.replace(f, f'{d}/s{s}-' + os.path.basename(f)) for f in glob.glob(f'{d}/s{s}/*.wav')]
            J[k] = dict(v, **show(k, v['of'], v['sections'], v['pitch'], K.voice(d), R, L, sex)); shutil.rmtree(d); json.dump(J, open(out, 'w'))
