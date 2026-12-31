"""Groups of four words that two lists of sentences share.   python3 overlap.py <new.json> <learn, choice or test.json> ..."""
import json, re, sys
def texts(f): D = json.load(open(f)); return [t for t in ((d.get('text') if isinstance(d, dict) else d) for d in D.values()) if isinstance(t, str)]
def groups(t, n=4): w = re.findall(r"[a-z']+", t.lower()); return {' '.join(w[i:i + n]) for i in range(len(w) - n + 1)}
new = texts(sys.argv[1])
for f in sys.argv[2:]:
    L = texts(f); G = set().union(*map(groups, L)); low = {' '.join(re.findall(r"[a-z']+", t.lower())) for t in L}
    print(f.split('/')[-2] + '/' + f.split('/')[-1], len(L), 'sentences | same sentence:', sum(' '.join(re.findall(r"[a-z']+", t.lower())) in low for t in new), '| groups of four words:', [g for t in new for g in groups(t) if g in G])
