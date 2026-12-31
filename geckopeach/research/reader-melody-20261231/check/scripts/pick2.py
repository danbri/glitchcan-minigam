"""60 other clips of test.clean for the fair test: pick.py with another lot, without the clips of the record.   python3 pick2.py <table prefix> <clips.json of the record> <out folder> <counts as pick.py>      then pick.py's own way to bring the recordings"""
import json, os, sys; H = os.path.dirname(os.path.abspath(__file__)) + '/../../scripts'; sys.path.insert(0, H); s = open(H + '/pick.py').read(); a = s.index("if __name__ == '__main__':")
used = {i for v in json.load(open(sys.argv[2])).values() for i in v['ids']}; h = s[:a]
for x, y in (('default_rng(31)', 'default_rng(77)'), ('if r not in good or len(S) != 1: continue', 'if r not in good or len(S) != 1 or i in USED: continue'), ('if 3 <= s <= 6 and', 'if not set(L) & USED and 3 <= s <= 6 and')): assert h.count(x) == 1, x; h = h.replace(x, y)
sys.argv = [sys.argv[0], sys.argv[1], 'test.clean', *sys.argv[3:]]; exec(compile('import sys\n' + h + s[a:], 'pick2', 'exec'), dict(USED=used, __name__='__main__'))
