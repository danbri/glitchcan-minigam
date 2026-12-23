"""Movement of the pitch and spread of the lengths against the recordings.   python3 movement.py <ids.txt> <pros.json> ...      (scratch folder)"""
import sys, json, pickle, numpy as np
from pdata import *
VO = set('B D G DX V DH Z ZH JH M N NG L R W Y'.split()); isv = lambda p: p[0] in 'AEIOU'
def mv(f): return [np.median(f), f.std(), np.percentile(f, 95) - np.percentile(f, 5)]
def rec_track(G, i): g, v = G[i + '|g'], G[i + '|v']; d = np.diff(g); k = (v[1:] & v[:-1]) > 0; return 12 * np.log2(1 / d[k] / 100)
def syn_track(r): g = np.array(r['gci']); d = np.diff(g); t = (g[1:] + g[:-1]) / 2; k = np.zeros(len(t), bool); [k.__ior__((t >= p['t0']) & (t < p['t1'])) for p in r['phones'] if isv(p['p']) or p['p'] in VO]; return 12 * np.log2(1 / d[k] / 100)
CL = dict(vowel=isv, stop=lambda p: p in 'P B T D K G DX CH JH'.split(), fric=lambda p: p in 'F V TH DH S Z SH ZH HH'.split(), son=lambda p: p in 'M N NG L R W Y'.split())
def spread(L): return ' '.join('%s %.0f ms SD(ln) %.2f' % (c, 1e3 * np.median(d), np.log(d).std()) for c, f in CL.items() for d in [np.maximum(.01, np.array([d for p, d in L if f(p)]))])
if __name__ == '__main__':
    F = json.load(open('feats.json')); P = pickle.load(open('targets.pkl', 'rb')); G = np.load('../ctrl/al.npz'); te = open('../t20.txt').read().split() + open('v20.txt').read().split(); I = [i for i in F if i not in te]; ids = open(sys.argv[1]).read().split()
    S = np.array([mv(rec_track(G, i)) for i in I]); rng = np.random.default_rng(0); B = np.array([S[rng.choice(len(S), 20, False)].mean(0) for _ in range(5000)]); q = lambda v: np.percentile(v, [10, 90], 0)[:, 1:].round(2).tolist()
    print('recordings, %d training sentences: SD and p5-p95 range of the pitch, semitones: mean %s; strict p10, p90 (groups of 20) %s; single sentences %s' % (len(I), S.mean(0)[1:].round(2), q(B), q(S))); T = P
    r = np.array([mv(rec_track(G, i)) for i in ids]); print('%-28s median %.1f SD %.2f range %.2f | ' % ('recording, these sentences', *r.mean(0)) + spread([(p['p'], b - a) for i in ids for p, (a, b) in zip(F[i]['ph'], P[i]['t'])]) + ' | speech %.1f s, pauses %d' % (sum(P[i]['t'][-1, 1] - P[i]['t'][0, 0] for i in ids), sum((P[i]['pause'] > 0).sum() for i in ids)))
    for f in sys.argv[2:]:
        J = json.load(open(f)); r = np.array([mv(syn_track(J[i])) for i in ids]); print('%-28s median %.1f SD %.2f range %.2f | ' % (f, *r.mean(0)) + spread([(p['p'], p['t1'] - p['t0']) for i in ids for p in J[i]['phones']]) + ' | speech %.1f s, pauses %d' % (sum(J[i]['phones'][-1]['t1'] - J[i]['phones'][0]['t0'] for i in ids), sum(b['t0'] - a['t1'] > .04 for i in ids for a, b in zip(J[i]['phones'], J[i]['phones'][1:]))))
