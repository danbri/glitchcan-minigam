"""Is a loss of words in noise a fault, or what real readers have too? Parakeet on the shared VCTK sentences by real readers and by our forms, same noise and loudness as words.py; quiet starts cut.
  python3 noisereal.py <out.json> <texts.json with s00..> <old=folder/pattern %s> ...   """
import json, os, sys, glob, numpy as np, soundfile as sf, words; from multiprocessing import Pool; from lay import quiet, read
C = [('clear', 0), ('speech', 5), ('speech', 0), ('street', 0), ('street', -5)]
def job(a):
    n, i, f, k, s = a; x, fs = read(f); q = np.flatnonzero(~quiet(x)); x = x[max(0, int(q[0] * .005 * 48000) - 2400):int(q[-1] * .005 * 48000) + 4800]; t = f'/dev/shm/nr{os.getpid()}.wav'; sf.write(t, x, 48000); r = words.M(words.sound(t, k, s, i)); os.unlink(t); return n, i, k, s, r
if __name__ == '__main__':
    out, texts, *A = sys.argv[1:]; T = json.load(open(texts)); J = [(n, i, g[0], *c) for a in A for n, p in [a.split('=', 1)] for i in T for g in [glob.glob(p % i)] if g for c in C]; R = {}
    with Pool(int(os.environ.get('JOBS', 2)), words.start, ('parakeet',)) as p:
        for n, i, k, s, h in p.imap_unordered(job, J, chunksize=2): R.setdefault(n, {}).setdefault(f'{k} {s}', {})[i] = h
    json.dump(R, open(out, 'w'), indent=0); from score import words as wd, dist
    for n in R: print('%-14s' % n, ' '.join('%s: %4.1f %%' % (c, 100 * sum(dist(wd(T[i]), wd(h)) for i, h in v.items()) / sum(len(wd(T[i])) for i in v)) for c, v in R[n].items()))
