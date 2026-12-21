"""First word right? For the sentences whose first word is in WORDS (default: a), count the transcripts (judges x
clean/tel) whose first word differs from the reference's, run A against run B.
  python3 -I firstword.py <run A> <run B> <voices> [words]      Record: docs/geckopeach-freshset-20261221.md."""
import sys, os, json
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..'))
sys.path.insert(0, os.path.join(R, 'geckopeach'))
from harness.text import normalise
A, B, vs = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
W = (sys.argv[4] if len(sys.argv) > 4 else 'a').split(',')
J = ['whisper-small', 'parakeet-tdt', 'moonshine-base', 'hubert-large']
S = json.load(open(os.path.join(A, 'manifest.json')))['sentences']
idx = [i for i, s in enumerate(S) if normalise(s)[0] in W or (W == ['*'] and normalise(s)[0][0] in 'aeiou')]
def miss(d, v):
    n = t = 0
    for j in J:
        p = os.path.join(d, f'hyp-{j}.json')
        if not os.path.exists(p): continue
        H = json.load(open(p))[v]
        for c in ['clean', 'tel']:
            for i in idx:
                h = normalise(H[c][i]); t += 1; n += (not h or h[0] != normalise(S[i])[0])
    return n, t
for v in vs:
    (a, t), (b, _) = miss(A, v), miss(B, v)
    print(f'{v}: {len(idx)} sentences, first word missed {a} -> {b} of {t}')
