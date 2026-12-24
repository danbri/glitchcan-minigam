"""Data and start file for a network that hears the level of the voice (one more input).   python3 levdata.py
-> lev/data.pkl, lev0/data.pkl (the same with 0 in place of the level: the control), lev/usable.json, start.pkl (y574 with one more input that has no effect yet). Then ../ctrl/ctrl.py without a change.
The input: level of the vowel (dB, middle half) minus the mean of this vowel kind and of the sentence, / 4; constant in a vowel, a straight line from vowel to vowel. levmean.json: the means of the vowel kinds."""
import sys, json, os, pickle, shutil, numpy as np
S = '/home/user/wt-diff-dl/vary'; W = '/home/user/wt-diff-dl/'; M = pickle.load(open(S + '/man.pkl', 'rb')); F = json.load(open(S + '/feats.json')); VOW = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()
def vowels(i): return [k for k, p in enumerate(F[i]['ph']) if p['p'] in VOW and np.isfinite(M[i]['lev'][k])]
def means():
    a = {}; tr = [i for i in M if M[i]['split'] == 'train']
    for i in tr:
        k = vowels(i); l = M[i]['lev'][k]
        for j, z in zip(k, l - l.mean()): a.setdefault(F[i]['ph'][j]['p'], []).append(z)
    return {p: round(float(np.mean(v)), 3) for p, v in a.items()}
def levels(i, m):
    """syllable by syllable: (vowel phone numbers, x)"""
    k = vowels(i); x = M[i]['lev'][k] - np.array([m[F[i]['ph'][j]['p']] for j in k]); return k, np.clip((x - x.mean()) / 4, -3, 3)
def curve(t, tv, x): return np.interp(t, np.ravel(tv), np.repeat(x, 2))
if __name__ == '__main__':
    D = pickle.load(open(W + 'r3spk/data/bdl.pkl', 'rb')); m = means(); json.dump(m, open(S + '/levmean.json', 'w')); SD = []
    for z in (0, 1):
        d = S + ('/lev' if z else '/lev0'); os.makedirs(d, exist_ok=True); o = {}
        for i, q in D.items():
            if i not in M: continue  # T20 is not in this file
            k, x = levels(i, m); c = curve(np.arange(len(q['flt'])) * .01, M[i]['t'][k], x) * z; SD.append(c.std()); o[i] = {k_: v for k_, v in q.items() if k_ in 'x dur idx pr gci vo'.split()}; o[i]['flt'] = np.c_[q['flt'], c].astype(np.float32)
        pickle.dump(o, open(d + '/data.pkl', 'wb')); shutil.copy(W + 'ctrl/usable.json', d)
    q = pickle.load(open(W + 'ctrl/run/y574/best.pkl', 'rb')); a = np.asarray(q['SH']['net']['a']); n = a.shape[0] - 22; q['SH']['net']['a'] = np.concatenate([a[:n], np.zeros((1, a.shape[1]), a.dtype), a[n:]]); pickle.dump(q, open(S + '/start.pkl', 'wb')); print(len(o), 'sentences; input', a.shape, '->', q['SH']['net']['a'].shape, 'SD of the level input', np.mean(SD[len(SD) // 2:]).round(2), m)
