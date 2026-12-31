"""mean.py of ../../melody-rule-20261231, and with it the vote: the share of the readings of a sentence that go up by 2 semitones or more at the end, and the middle size of their last movement.
  python3 votes.py <net.pkl> <table prefix> <out.npy> <number of readings>      -> <out.npy> (the mean, semitones), <out>-votes.npy (sentences x 3: share up, middle of up, middle of the movement in the last syllable; nan = no melody)"""
import inspect, pickle, sys, numpy as np, draw
V = {}
def keep(Y, on, j): # Y: readings x sentences x syllables x 4, units of 3 semitones
    n = on.sum(1).astype(int); r = np.arange(len(n)); l = 3 * np.concatenate([Y[:, r, np.maximum(n - 2, 0)], Y[:, r, n - 1]], -1); up = l[..., -1] - l.min(-1); mv = l[..., -1] - l[..., 4]
    for k in r: V[int(j[k])] = ((up[:, k] >= 2).mean(), np.median(up[:, k]), np.median(mv[:, k]))
s = inspect.getsource(draw.melodies); a = 'y = Y[o, np.arange(len(x))]'; assert s.count(a) == 1; draw.keep = keep; exec(s.replace(a, 'y = Y.mean(0); keep(Y, on, j)').replace('def melodies', 'def means'), draw.__dict__)
D = draw.Data(sys.argv[2]); y = draw.means(pickle.load(open(sys.argv[1], 'rb')), D, N=int(sys.argv[4])); np.save(sys.argv[3], y.astype(np.float32)); v = np.full((len(D.T.S), 3), np.nan); v[list(V)] = [V[k] for k in V]; np.save(sys.argv[3][:-4] + '-votes.npy', v); print(sys.argv[3], y.shape, 'SD %.2f' % y.std(), 'sentences with a vote', len(V), 'mean vote %.3f' % np.nanmean(v[:, 0]))
