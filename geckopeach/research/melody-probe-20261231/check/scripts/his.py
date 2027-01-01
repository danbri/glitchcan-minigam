"""The fits of the record (his files) with my targets, my mix and my SE; readers whose books are in the learning or choice set apart.   python3 his.py <CHAPTERS.TXT> <folder of his fits>"""
import sys; import mine; from mine import *
chap, his = sys.argv[1:3]; B = {}
for l in open(chap, encoding='utf8', errors='replace'):
    v = [x.strip() for x in l.split('|')]
    if not l.startswith(';') and len(v) >= 8: B[v[0]] = v[5] + '/' + v[7].lower()
known = {B.get(q['id'].split('_')[1]) for n in ('tr0', 'tr1', 'tr2', 'tr3', 'dev') for q in json.load(open(AT[n] + '.json'))['sentences']} - {None}
old = Set.get
def get(s, k):
    if k.startswith('h_') and k not in s.p: N = [f for f in os.listdir(his) if f.rsplit('-', 1)[0] == k[2:]]; v = np.mean([np.load(f'{his}/{f}')[s.name][:, :2].astype(float) for f in N], 0); v[:, 0] = centre(v[:, 0], s.i, s.kh); s.p[k] = v
    return old(s, k)
Set.get = get; book = lambda s: np.array([B.get(q['id'].split('_')[1], '?' + q['id'].split('_')[1]) for q in s.Q])
base = 'r+p+h+m+h_a'; A = [base, base + '+h_M-s', base + '+h_S-s', base + '+h_L-s', 'r+p+h+h_a', 'r+p+h+h_M-s']; T = ['test', 'new', 'nr']
print('all; readers drawn again'); compare(T, A, base); print('\nbooks drawn again'); compare(T, A[:2], base, group=lambda s: book(s)[s.i])
print('\nonly chapters of books that are in the learning or choice set'); compare(T, A[:2], base, pick=lambda s: np.isin(book(s), list(known))[s.i])
print('\nonly chapters of other books'); compare(T, A[:2], base, pick=lambda s: ~np.isin(book(s), list(known))[s.i])
