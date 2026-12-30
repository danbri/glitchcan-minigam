"""Borders of the sounds with the acoustic model of the Montreal Forced Aligner (english_us_arpa 3.0.0) and the programs of Kaldi: our sounds are given, a pause between two words is free.
  from align import align; align([dict(spk, id, y (16 kHz), words [[ [sound, stress], ... ], ... ])]) -> { id: [[t0, t1]] of each sound, s }    MFA = folder with env/ (Kaldi) and model/; PHASES = 1, 2 or 4
Passes as in the aligner: all speakers, then one fMLLR transform for each speaker, then again. The model looks each 10 ms. So the same sound goes in PHASES times, each time a part of 10 ms later, and the times are the mean."""
import os, shutil, subprocess, tempfile, numpy as np, soundfile as sf
MFA = os.environ.get('MFA', '/tmp/claude-0/s/771556418488/scratchpad/beat/mfa'); M = MFA + '/model/english_us_arpa'; PH = {a: int(b) for a, b in (l.split() for l in open(M + '/phones.txt'))}; PHASES = int(os.environ.get('PHASES', 4)); VOW = {p[:-1] for p in PH if p[-1] in '012'}
TS, AS, LS = map(float, os.environ.get('SCALES', '1,0.1,0.1').split(','))
name = lambda p, s: (lambda q: q + str(int(s or 0) if s in (0, 1, 2, None) else 0) if q in VOW else q)({'AX': 'AH', 'DX': 'T'}.get(p, p))
def sh(c, d): 
    r = subprocess.run(['bash', '-c', 'set -o pipefail; ' + c], cwd=d, capture_output=True, text=True, env=dict(os.environ, PATH=MFA + '/env/bin:' + os.environ['PATH'], M=M, OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1'))
    if r.returncode: raise RuntimeError(c + '\n' + r.stderr[-1500:])
    return r.stdout
def lexicon(P, d, sil=.18):
    """each word = its sounds; between two words a pause or nothing"""
    W = sorted({w for p in P for w in p}); I = {w: i + 1 for i, w in enumerate(W)}; a, b = -np.log(1 - sil), -np.log(sil); L = [f'0 1 0 0 {a}', f'0 1 {PH["sil"]} 0 {b}']; n = 2 # state 1 = between two words
    for w in W:
        q = [PH[x] for x in w.split()]; s = 1
        for k, x in enumerate(q):
            o = I[w] if k == 0 else 0
            if k < len(q) - 1: L.append(f'{s} {n} {x} {o}'); s = n; n += 1
            else: L += [f'{s} 1 {x} {o} {a}', f'{s} {n} {x} {o} {b}', f'{n} 1 {PH["sil"]} 0']; n += 1
    L.append('1 0'); open(d + '/L.txt', 'w').write('\n'.join(L) + '\n'); sh('fstcompile L.txt | fstarcsort --sort_type=olabel > L.fst', d); return I
def align(U, tmp=None, phases=PHASES, adapt=True, beam=(10, 60)):
    d = tempfile.mkdtemp(dir=tmp or os.environ.get('TMPDIR')); X = {f'{u["spk"]}-{i:05d}'.replace(' ', '_'): u for i, u in enumerate(U)}; K = sorted(X); W = {k: [' '.join(name(*p) for p in w) for w in X[k]['words']] for k in K}
    try:
        I = lexicon(W.values(), d); open(d + '/text', 'w').writelines(f'{k} ' + ' '.join(str(I[w]) for w in W[k]) + '\n' for k in K); by = {}; [by.setdefault(str(X[k]['spk']).replace(' ', '_'), []).append(k) for k in K]; open(d + '/s2u', 'w').writelines(f'{s} {" ".join(v)}\n' for s, v in sorted(by.items())); open(d + '/u2s', 'w').writelines(f'{k} {s}\n' for s, v in sorted(by.items()) for k in v)
        for k in K: y = X[k]['y']; y = np.r_[np.zeros(480), y / max(1e-9, np.abs(y).max()) * .5, np.zeros(960)]; sf.write(f'{d}/{k}.wav', y, 16000, 'PCM_16')
        sh(f'compile-train-graphs $M/tree $M/final.mdl L.fst ark:text ark:g.ark', d); S = []
        for f in range(phases):
            c = round(160 * f / phases); open(d + '/wav.scp', 'w')
            if c:
                for k in K: y, _ = sf.read(f'{d}/{k}.wav', dtype='int16'); sf.write(f'{d}/p{k}.wav', y[c:], 16000, 'PCM_16')
            open(d + '/wav.scp', 'w').writelines(f'{k} {d}/{"p" if c else ""}{k}.wav\n' for k in K)
            sh('compute-mfcc-feats --use-energy=false --frame-shift=10 --frame-length=25 --snip-edges=false --low-freq=20 --high-freq=7800 --dither=1 --energy-floor=0 --num-ceps=13 --num-mel-bins=23 --cepstral-lifter=22 --preemphasis-coefficient=0.97 scp:wav.scp ark:m.ark && compute-cmvn-stats --spk2utt=ark:s2u ark:m.ark ark:c.ark && apply-cmvn --utt2spk=ark:u2s ark:c.ark ark:m.ark ark:- | splice-feats --left-context=3 --right-context=3 ark:- ark:- | transform-feats $M/lda.mat ark:- ark:f.ark', d); o = f'--transition-scale={TS} --acoustic-scale={AS} --self-loop-scale={LS} --beam={beam[0] * AS * 10} --retry-beam={beam[1] * AS * 10}'
            sh(f'gmm-align-compiled {o} $M/{"final.alimdl" if adapt else "final.mdl"} ark:g.ark ark:f.ark ark:a.ark', d); F = 'ark:f.ark'
            if adapt: sh('ali-to-post ark:a.ark ark:- | weight-silence-post 0.0 1 $M/final.alimdl ark:- ark:- | gmm-post-to-gpost $M/final.alimdl ark:f.ark ark:- ark:- | gmm-est-fmllr-gpost --fmllr-update-type=full --spk2utt=ark:s2u $M/final.mdl ark:f.ark ark:- ark:t.ark && transform-feats --utt2spk=ark:u2s ark:t.ark ark:f.ark ark:h.ark && ' + f'gmm-align-compiled {o} $M/final.mdl ark:g.ark ark:h.ark ark:a.ark', d)
            r = {}
            for l in sh('ali-to-phones --write-lengths=true $M/final.mdl ark:a.ark ark,t:-', d).splitlines():
                k, *v = l.split(None, 1); t = 0; q = []
                for x in v[0].split(';'):
                    p, n = map(int, x.split())
                    if p != PH['sil']: q.append((t, t + n))
                    t += n
                if len(q) == sum(len(w) for w in X[k]['words']): r[k] = np.array(q) * .01 + c / 16000 - .03
            S.append(r)
        out = {}
        for k in K:
            v = [s[k] for s in S if k in s]
            if len(v) == len(S): out[X[k]['id']] = np.mean(v, 0)
        return out
    finally: shutil.rmtree(d)
