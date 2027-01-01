"""As on a page: the times come from OUR engine, not from the reader (page-times.mjs: q = the melody p of the page for the same text). Arms without the reader's times.   python3 page.py <arm,arm,...> <reference>"""
import sys; import mine; from mine import *
old = Set.__init__
def init(s, n):
    old(s, n); Y = json.load(open(f'{W}/q-{n}.json')); f = np.r_[np.flatnonzero(np.r_[True, np.diff(s.i) > 0]), len(s.i)]; y = np.zeros((len(s.i), 4)); ok = np.zeros(len(s.i), bool)
    for j, v in enumerate(Y):
        if v and len(v) == f[j + 1] - f[j]: y[f[j]:f[j + 1]] = v; ok[f[j]:f[j + 1]] = True
    h, v, _ = shape(y, np.ones_like(y)); s.kh &= ok; s.kv &= ok; s.h = np.where(s.kh, centre(s.h, s.i, s.kh), 0); s.p['q'] = np.c_[centre(h, s.i, s.kh), v] / 3
Set.__init__ = init
if __name__ == '__main__': compare(['fresh'], sys.argv[1].split(','), sys.argv[2])
